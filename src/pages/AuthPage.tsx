import { useState } from 'react'
import { useAuth, hasAutoLogin } from '../lib/auth'

type Mode = 'signin' | 'signup' | 'forgot'

export function AuthPage() {
  const { signIn, signUp, requestPasswordReset, autoLoginError } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<string | null>(null)

  const resetState = () => { setErr(null); setInfo(null) }
  const switchMode = (next: Mode) => { setMode(next); resetState() }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    resetState(); setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password)
        if (error) setErr(error.message)
      } else if (mode === 'signup') {
        const { error } = await signUp(email, password)
        if (error) setErr(error.message)
        else setInfo('Account created. You can sign in now.')
      } else {
        const { error } = await requestPasswordReset(email)
        if (error) setErr(error.message)
        else setInfo(`Reset link sent to ${email}. Check your inbox (or spam).`)
      }
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Reset password' : 'Sign in'
  const cta = busy ? '…' : title

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="inline-block w-14 h-14 rounded-2xl mb-4"
               style={{
                 background: 'linear-gradient(135deg, #007AFF 0%, #5856D6 100%)',
                 boxShadow: '0 12px 28px -10px rgba(0, 122, 255, 0.55), 0 1px 0 rgba(255,255,255,0.4) inset',
               }} />
          <h1 className="text-[28px] font-semibold" style={{ letterSpacing: '-0.028em' }}>Networking OS</h1>
          <p className="text-[15px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            Your personal CRM
          </p>
        </div>

        <form onSubmit={submit} className="glass-strong rounded-3xl p-6 space-y-3">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
          {mode !== 'forgot' && (
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          )}
          {hasAutoLogin && autoLoginError && !err && (
            <div className="text-[12.5px] px-3 py-2 rounded-lg"
                 style={{ background: 'rgba(255,149,0,0.10)', color: 'var(--color-orange, #FF9500)' }}>
              Auto-login failed: {autoLoginError}. Check VITE_AUTO_EMAIL / VITE_AUTO_PASSWORD in <code>.env</code>, and make sure the user is confirmed in Supabase.
            </div>
          )}
          {err  && <div className="text-sm" style={{ color: 'var(--color-red)' }}>{err}</div>}
          {info && <div className="text-sm" style={{ color: 'var(--color-green)' }}>{info}</div>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {cta}
          </button>

          {mode === 'signin' && (
            <div className="flex items-center justify-between pt-1 text-[13px]">
              <button type="button" onClick={() => switchMode('forgot')}
                style={{ color: 'var(--color-text-secondary)' }}>
                Forgot password?
              </button>
              <button type="button" onClick={() => switchMode('signup')}
                style={{ color: 'var(--color-text-secondary)' }}>
                Sign up
              </button>
            </div>
          )}
          {mode === 'signup' && (
            <button type="button" onClick={() => switchMode('signin')}
              className="w-full text-[13px] pt-1"
              style={{ color: 'var(--color-text-secondary)' }}>
              Have an account? Sign in
            </button>
          )}
          {mode === 'forgot' && (
            <button type="button" onClick={() => switchMode('signin')}
              className="w-full text-[13px] pt-1"
              style={{ color: 'var(--color-text-secondary)' }}>
              Back to sign in
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
