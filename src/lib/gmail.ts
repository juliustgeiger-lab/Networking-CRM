/**
 * Gmail send-only integration via Google Identity Services (OAuth 2.0 implicit token flow).
 *
 * Scope: gmail.send only — most restrictive, can send but not read inbox.
 * Token lives in sessionStorage for the tab, ~1h expiry. Reconnect on expiry.
 */

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const SCOPE = 'https://www.googleapis.com/auth/gmail.send'
const GSI_SRC = 'https://accounts.google.com/gsi/client'

const TOKEN_KEY = 'networking.gmail.token'
const TOKEN_EXP_KEY = 'networking.gmail.exp'
const EMAIL_KEY = 'networking.gmail.email'

// ---------------------------------------------------------------- types

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            prompt?: string
            hint?: string
            callback: (resp: { access_token?: string; error?: string; expires_in?: number }) => void
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void }
          revoke: (token: string, done?: () => void) => void
        }
      }
    }
  }
}

// ---------------------------------------------------------------- state

export const isGmailConfigured = !!CLIENT_ID && CLIENT_ID.length > 10

function getStoredToken(): string | null {
  const t = sessionStorage.getItem(TOKEN_KEY)
  const expStr = sessionStorage.getItem(TOKEN_EXP_KEY)
  if (!t || !expStr) return null
  if (Date.now() > Number(expStr)) return null
  return t
}

function storeToken(token: string, expiresInSec: number) {
  sessionStorage.setItem(TOKEN_KEY, token)
  sessionStorage.setItem(TOKEN_EXP_KEY, String(Date.now() + (expiresInSec - 30) * 1000))
}

export function getGmailEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY)
}

export function isGmailConnected(): boolean {
  return !!getStoredToken()
}

// ---------------------------------------------------------------- GSI loader

let gsiPromise: Promise<void> | null = null
function loadGSI(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (gsiPromise) return gsiPromise
  gsiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')))
      return
    }
    const s = document.createElement('script')
    s.src = GSI_SRC
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Failed to load Google Identity Services'))
    document.head.appendChild(s)
  })
  return gsiPromise
}

// ---------------------------------------------------------------- connect

export async function connectGmail(): Promise<{ email: string }> {
  if (!isGmailConfigured) throw new Error('VITE_GOOGLE_CLIENT_ID not set')
  await loadGSI()
  const google = window.google!

  const token = await new Promise<{ access_token: string; expires_in: number }>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID!,
      scope: SCOPE,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error))
        if (!resp.access_token) return reject(new Error('No access token returned'))
        resolve({ access_token: resp.access_token, expires_in: resp.expires_in ?? 3600 })
      },
    })
    client.requestAccessToken({ prompt: 'consent' })
  })

  storeToken(token.access_token, token.expires_in)

  // Fetch the email address so we know which account is connected.
  const email = await fetchOwnEmail(token.access_token)
  if (email) localStorage.setItem(EMAIL_KEY, email)
  return { email: email ?? 'unknown' }
}

export async function disconnectGmail(): Promise<void> {
  const token = getStoredToken()
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_EXP_KEY)
  localStorage.removeItem(EMAIL_KEY)
  if (token && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(token)
  }
}

async function ensureToken(): Promise<string> {
  const existing = getStoredToken()
  if (existing) return existing

  if (!isGmailConfigured) throw new Error('VITE_GOOGLE_CLIENT_ID not set')
  await loadGSI()
  const google = window.google!

  return new Promise<string>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID!,
      scope: SCOPE,
      hint: getGmailEmail() ?? undefined,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error))
        if (!resp.access_token) return reject(new Error('No access token returned'))
        storeToken(resp.access_token, resp.expires_in ?? 3600)
        resolve(resp.access_token)
      },
    })
    client.requestAccessToken({ prompt: '' })
  })
}

// ---------------------------------------------------------------- API calls

async function fetchOwnEmail(token: string): Promise<string | null> {
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const json = await res.json()
  return json.emailAddress ?? null
}

function encodeMimeMessage(opts: { to: string; from?: string; subject: string; body: string }): string {
  const headers = [
    `To: ${opts.to}`,
    opts.from ? `From: ${opts.from}` : '',
    `Subject: ${encodeSubjectForMime(opts.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
  ].filter(Boolean)
  const message = headers.join('\r\n') + '\r\n\r\n' + opts.body
  // base64url
  return btoa(unescape(encodeURIComponent(message)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// RFC 2047 encoded-word for subjects with non-ASCII chars
function encodeSubjectForMime(subject: string): string {
  if (/^[\x00-\x7F]*$/.test(subject)) return subject
  const b64 = btoa(unescape(encodeURIComponent(subject)))
  return `=?UTF-8?B?${b64}?=`
}

export async function sendGmail(opts: { to: string; subject: string; body: string }): Promise<{ id: string }> {
  const token = await ensureToken()
  const raw = encodeMimeMessage({ to: opts.to, from: getGmailEmail() ?? undefined, subject: opts.subject, body: opts.body })
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Gmail send failed (${res.status}): ${errText}`)
  }
  const json = await res.json()
  return { id: json.id as string }
}
