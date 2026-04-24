import { useState } from 'react'
import { useAuth } from '../lib/auth'

export function PasswordRecoveryPage() {
  const { updatePassword, signOut } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (password.length < 6) return setErr('Password must be at least 6 characters.')
    if (password !== confirm) return setErr('Passwords don\'t match.')
    setBusy(true)
    try {
      const { error } = await updatePassword(password)
      if (error) setErr(error.message)
      else setDone(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="inline-block w-14 h-14 rounded-2xl mb-4"
               style={{
                 background: 'linear-gradient(135deg, #007AFF 0%, #5856D6 100%)',
                 boxShadow: '0 12px 28px -10px rgba(0, 122, 255, 0.55), 0 1px 0 rgba(255,255,255,0.4) inset',
               }} />
          <h1 className="text-[28px] font-semibold" style={{ letterSpacing: '-0.028em' }}>
            {done ? 'Password updated' : 'Set a new password'}
          </h1>
          <p className="text-[15px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {done
              ? 'You can use it to sign in from now on.'
              : 'Choose something you&rsquo;ll remember this time.'}
          </p>
        </div>

        {done ? (
          <div className="glass-strong rounded-3xl p-6 space-y-3">
            <p className="text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
              You&rsquo;re already signed in with the new password — feel free to continue, or sign out to test it.
            </p>
            <button onClick={() => window.location.href = '/'} className="btn btn-primary w-full">
              Continue to app
            </button>
            <button onClick={async () => { await signOut(); window.location.href = '/' }}
                    className="btn btn-secondary w-full">
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="glass-strong rounded-3xl p-6 space-y-3">
            <input
              type="password"
              required
              minLength={6}
              autoFocus
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="field"
            />
            {err && <div className="text-sm" style={{ color: 'var(--color-red)' }}>{err}</div>}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? '…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
