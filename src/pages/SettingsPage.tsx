import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { seedDemoData, clearDemoData, isDemoHidden, setDemoHidden } from '../lib/demo'
import { connectGmail, disconnectGmail, getGmailEmail, isGmailConnected, isGmailConfigured } from '../lib/gmail'

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const [busy, setBusy] = useState<null | 'seed' | 'clear' | 'gmail'>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [hide, setHide] = useState(isDemoHidden())
  const [gmail, setGmail] = useState({ connected: isGmailConnected(), email: getGmailEmail() })
  const [gmailErr, setGmailErr] = useState<string | null>(null)

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 3500)
    return () => clearTimeout(t)
  }, [msg])

  const seed = async () => {
    if (!user) return
    setBusy('seed'); setMsg(null)
    try {
      const r = await seedDemoData(user.id)
      setMsg(`Seeded ${r.people} people, ${r.templates} templates, ${r.tasks} tasks.`)
    } catch (e: any) {
      setMsg(`Error: ${e.message ?? 'failed'}`)
    } finally { setBusy(null) }
  }

  const clear = async () => {
    if (!confirm('Delete all demo data? This removes demo-tagged people, templates, and their interactions/tasks.')) return
    setBusy('clear'); setMsg(null)
    try {
      const r = await clearDemoData()
      setMsg(`Removed ${r.people} demo people and ${r.templates} demo templates.`)
    } catch (e: any) {
      setMsg(`Error: ${e.message ?? 'failed'}`)
    } finally { setBusy(null) }
  }

  const toggleHide = () => {
    const next = !hide
    setHide(next)
    setDemoHidden(next)
    setMsg(next ? 'Demo data hidden from views.' : 'Demo data visible again.')
  }

  const onConnectGmail = async () => {
    setBusy('gmail'); setGmailErr(null)
    try {
      const r = await connectGmail()
      setGmail({ connected: true, email: r.email })
    } catch (e: any) {
      setGmailErr(e.message ?? 'Gmail connection failed')
    } finally { setBusy(null) }
  }

  const onDisconnectGmail = async () => {
    await disconnectGmail()
    setGmail({ connected: false, email: null })
  }

  return (
    <div className="px-5 py-8 pb-28 max-w-2xl mx-auto">
      <h1 className="text-[28px] font-bold mb-5" style={{ letterSpacing: '-0.028em' }}>Profil</h1>

      <div className="glass rounded-2xl p-4 mb-3">
        <div className="text-[11px] mb-1 font-semibold tracking-wider uppercase"
             style={{ color: 'var(--color-text-tertiary)' }}>Signed in as</div>
        <div className="text-[15px] font-medium">{user?.email ?? '—'}</div>
      </div>

      <Link
        to="/templates"
        className="glass rounded-2xl p-4 mb-3 flex items-center justify-between row-press"
      >
        <div>
          <div className="font-semibold text-[15px]">Templates</div>
          <div className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
            Manage outreach snippets
          </div>
        </div>
        <span className="text-[18px]" style={{ color: 'var(--color-text-tertiary)' }}>›</span>
      </Link>

      <div className="glass rounded-2xl p-4 mb-3 text-[14px] space-y-1.5">
        <Row label="Backend" value={`Supabase ${isSupabaseConfigured ? '✓ configured' : '✗ not configured'}`} />
        <Row label="Phase"   value="1 — manual send / copy-paste" />
      </div>

      <div className="glass rounded-2xl p-4 mb-3">
        <div className="flex items-center justify-between mb-1">
          <div className="font-semibold text-[15px]">Gmail</div>
          {gmail.connected && (
            <span className="chip" style={{ background: 'rgba(52,199,89,0.14)', color: 'var(--color-green)', border: '1px solid rgba(52,199,89,0.3)' }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--color-green)' }} />
              Connected
            </span>
          )}
        </div>
        {!isGmailConfigured ? (
          <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
            Set <code className="chip" style={{ background: 'rgba(0,122,255,0.10)', color: 'var(--color-accent)' }}>VITE_GOOGLE_CLIENT_ID</code> in{' '}
            <code>.env</code>, then restart dev. See <code>.env.example</code> for the Google Cloud steps.
          </p>
        ) : gmail.connected ? (
          <>
            <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              Sending via <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{gmail.email}</span>. In any person's "Send outreach" dialog, the "Send via Gmail" button now delivers directly.
            </p>
            <button onClick={onDisconnectGmail} className="btn btn-secondary w-full">Disconnect Gmail</button>
          </>
        ) : (
          <>
            <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              Connect to send outreach emails directly from the app. Uses the{' '}
              <code className="chip" style={{ background: 'rgba(0,0,0,0.05)', color: 'var(--color-text-primary)' }}>gmail.send</code> scope only — can send, cannot read your inbox.
            </p>
            <button onClick={onConnectGmail} disabled={busy !== null} className="btn btn-primary w-full">
              {busy === 'gmail' ? '…' : 'Connect Gmail'}
            </button>
          </>
        )}
        {gmailErr && (
          <div className="text-[12.5px] mt-2 px-3 py-2 rounded-lg"
               style={{ background: 'rgba(255,59,48,0.08)', color: 'var(--color-red)' }}>
            {gmailErr}
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-4 mb-3">
        <div className="font-semibold text-[15px] mb-1">Demo data</div>
        <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
          Create a handful of realistic test people, templates, interactions, and tasks —
          all tagged with <code className="chip" style={{ background: 'rgba(0,122,255,0.10)', color: 'var(--color-accent)' }}>demo</code>
          {' '}so you can hide or delete them in one click.
        </p>

        <div className="flex items-center justify-between py-2 hairline">
          <span className="text-[13.5px]">Hide demo data</span>
          <button onClick={toggleHide}
            aria-pressed={hide}
            className="relative w-[44px] h-[26px] rounded-full transition-colors"
            style={{
              background: hide ? 'var(--color-green)' : 'rgba(120,120,128,0.24)',
            }}>
            <span
              className="absolute top-[2px] left-[2px] w-[22px] h-[22px] rounded-full bg-white transition-transform"
              style={{
                transform: hide ? 'translateX(18px)' : 'translateX(0)',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
              }}
            />
          </button>
        </div>

        <div className="flex gap-2 pt-3">
          <button onClick={seed} disabled={busy !== null} className="btn btn-secondary flex-1">
            {busy === 'seed' ? '…' : 'Seed demo data'}
          </button>
          <button onClick={clear} disabled={busy !== null} className="btn btn-danger flex-1">
            {busy === 'clear' ? '…' : 'Delete demo data'}
          </button>
        </div>

        {msg && (
          <div className="text-[12.5px] mt-3 px-3 py-2 rounded-lg"
               style={{ background: 'rgba(0,122,255,0.08)', color: 'var(--color-accent)' }}>
            {msg}
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-4 mb-5 text-[14px]">
        <div className="font-semibold mb-2">Roadmap</div>
        <ul className="space-y-1.5" style={{ color: 'var(--color-text-secondary)' }}>
          <li><span style={{ color: 'var(--color-green)' }}>✓</span> Phase 1 — manual CRM + templates</li>
          <li><span style={{ color: 'var(--color-text-tertiary)' }}>○</span> Phase 2 — Apollo.io discovery</li>
          <li><span style={{ color: 'var(--color-text-tertiary)' }}>○</span> Phase 3 — Gmail reply detection</li>
          <li><span style={{ color: 'var(--color-text-tertiary)' }}>○</span> Phase 4 — AI personalization + calendar</li>
        </ul>
      </div>

      <button onClick={signOut} className="btn btn-danger w-full">Sign out</button>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>
      <span style={{ color: 'var(--color-text-primary)' }}>{value}</span>
    </div>
  )
}
