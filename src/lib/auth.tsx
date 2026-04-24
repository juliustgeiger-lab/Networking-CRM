import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from './supabase'

// Single-user auto-login: if VITE_AUTO_EMAIL/PASSWORD are set, the app
// silently signs in on boot and skips the AuthPage entirely. Intended
// for a personal Networking CRM where there is exactly one user.
const AUTO_EMAIL = import.meta.env.VITE_AUTO_EMAIL as string | undefined
const AUTO_PASSWORD = import.meta.env.VITE_AUTO_PASSWORD as string | undefined
export const hasAutoLogin = !!(AUTO_EMAIL && AUTO_PASSWORD)

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  autoLoginError: string | null
  inPasswordRecovery: boolean
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<{ error: Error | null }>
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [autoLoginError, setAutoLoginError] = useState<string | null>(null)
  // Active during the password-recovery flow: Supabase fires a
  // PASSWORD_RECOVERY event when the user lands from a reset email.
  // While this is true we must NOT auto-login and MUST show the
  // "set new password" screen regardless of whether a session exists.
  const [inPasswordRecovery, setInPasswordRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    let cancelled = false
    // If the URL hash contains `type=recovery` we're landing from a
    // password-reset email. Flip the flag BEFORE calling getSession()
    // so auto-login can't race ahead and drop us into the main app.
    const hash = window.location.hash
    const recovering = hash.includes('type=recovery')
    if (recovering) setInPasswordRecovery(true)

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return
      if (session) {
        setSession(session)
        setUser(session.user)
        setLoading(false)
        return
      }
      // During password recovery Supabase creates a short-lived session
      // from the URL hash — don't try to auto-login on top of it.
      if (recovering) {
        setLoading(false)
        return
      }
      // No existing session — try auto-login if configured.
      if (hasAutoLogin && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: AUTO_EMAIL!,
          password: AUTO_PASSWORD!,
        })
        if (cancelled) return
        if (error) {
          // Common causes: user not confirmed, wrong password, not yet
          // created. Fall through to AuthPage so the user can recover.
          setAutoLoginError(error.message)
          setLoading(false)
          return
        }
        setSession(data.session)
        setUser(data.user)
        setLoading(false)
        return
      }
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setInPasswordRecovery(true)
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })
    return () => { cancelled = true; subscription.unsubscribe() }
  }, [])

  const signUp = async (email: string, password: string) => {
    if (!supabase) return { error: new Error('Supabase not configured') }
    const { error } = await supabase.auth.signUp({ email, password })
    return { error: error ? new Error(error.message) : null }
  }

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { error: new Error('Supabase not configured') }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? new Error(error.message) : null }
  }

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  const requestPasswordReset = async (email: string) => {
    if (!supabase) return { error: new Error('Supabase not configured') }
    // Redirect back to the app with #type=recovery — the app's boot
    // logic picks that up and routes to the "set new password" screen.
    const redirectTo = `${window.location.origin}/`
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
    return { error: error ? new Error(error.message) : null }
  }

  const updatePassword = async (newPassword: string) => {
    if (!supabase) return { error: new Error('Supabase not configured') }
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (!error) {
      setInPasswordRecovery(false)
      // Clean the #access_token=... hash so a refresh doesn't re-enter
      // recovery mode on an already-consumed link.
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
    return { error: error ? new Error(error.message) : null }
  }

  return (
    <AuthContext.Provider value={{
      user, session, loading, autoLoginError, inPasswordRecovery,
      signUp, signIn, signOut, requestPasswordReset, updatePassword,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export { isSupabaseConfigured }
