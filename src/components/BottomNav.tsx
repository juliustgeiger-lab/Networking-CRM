import { useLocation, useNavigate } from 'react-router-dom'

const tabs = [
  { path: '/',          label: 'Dashboard' },
  { path: '/inbox',     label: 'Inbox' },
  { path: '/pipeline',  label: 'Pipeline' },
  { path: '/people',    label: 'Kontakte' },
  { path: '/settings',  label: 'Profil' },
]

export function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()

  if (location.pathname.startsWith('/person/')) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 glass-nav safe-bottom" style={{ zIndex: 50 }}>
      <div className="max-w-6xl mx-auto flex relative">
        {tabs.map((tab) => {
          const active = tab.path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(tab.path)
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className="flex-1 py-3.5 relative transition-transform active:scale-95"
            >
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 h-[2.5px] rounded-full"
                  style={{
                    width: 24,
                    background: 'var(--color-accent)',
                  }}
                />
              )}
              <span
                className="text-[11px] tracking-wide"
                style={{
                  color: active ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
