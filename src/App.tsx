import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth, isSupabaseConfigured } from './lib/auth'
import { AuthPage } from './pages/AuthPage'
import { PasswordRecoveryPage } from './pages/PasswordRecoveryPage'
import { DashboardPage } from './pages/DashboardPage'
import { InboxPage } from './pages/InboxPage'
import { PeoplePage } from './pages/PeoplePage'
import { PersonDetailPage } from './pages/PersonDetailPage'
import { PipelinePage } from './pages/PipelinePage'
import { TemplatesPage } from './pages/TemplatesPage'
import { SettingsPage } from './pages/SettingsPage'
import { BottomNav } from './components/BottomNav'

function AppRoutes() {
  const { user, loading, inPasswordRecovery } = useAuth()

  if (!isSupabaseConfigured) {
    return (
      <div className="p-6 max-w-md mx-auto pt-16">
        <div className="glass-strong rounded-3xl p-7">
          <h1 className="text-xl font-semibold mb-3">Supabase not configured</h1>
          <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>
            Create a <code className="glass-subtle px-1.5 py-0.5 rounded">.env</code> file with:
          </p>
          <pre className="text-xs p-3 rounded-xl overflow-x-auto"
               style={{ background: 'rgba(0,0,0,0.04)', color: 'var(--color-text-primary)' }}>
{`VITE_SUPABASE_URL=https://xxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ... or sb_publishable_...`}
          </pre>
          <p className="text-xs mt-4" style={{ color: 'var(--color-text-tertiary)' }}>
            Then run the SQL migration from <code>migrations/0001_initial_schema.sql</code>.
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm animate-pulse" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>
      </div>
    )
  }

  // Landed from a password-reset email → force the user through the
  // "set new password" form before anything else.
  if (inPasswordRecovery) return <PasswordRecoveryPage />

  if (!user) return <AuthPage />

  return (
    <>
      <Routes>
        <Route path="/"            element={<DashboardPage />} />
        <Route path="/inbox"       element={<InboxPage />} />
        <Route path="/people"      element={<PeoplePage />} />
        <Route path="/person/:id"  element={<PersonDetailPage />} />
        <Route path="/pipeline"    element={<PipelinePage />} />
        <Route path="/templates"   element={<TemplatesPage />} />
        <Route path="/settings"    element={<SettingsPage />} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </>
  )
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
