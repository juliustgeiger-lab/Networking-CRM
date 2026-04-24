import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listPeople, createPerson } from '../lib/db'
import { useAuth } from '../lib/auth'
import { STAGES, type Person, type Stage } from '../lib/types'
import { daysAgo } from '../lib/format'
import { PersonAvatar } from '../components/PersonAvatar'
import { StageBadge } from '../components/StageBadge'

export function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([])
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<Stage | 'all'>('all')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)

  const load = async () => {
    setLoading(true)
    const data = await listPeople()
    setPeople(data)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    let r = people
    if (stageFilter !== 'all') r = r.filter((p) => p.stage === stageFilter)
    if (search.trim()) {
      const s = search.trim().toLowerCase()
      r = r.filter((p) =>
        [p.full_name, p.company, p.role, p.email, p.location, ...(p.tags ?? [])]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(s)),
      )
    }
    return r
  }, [people, search, stageFilter])

  return (
    <div className="px-5 py-8 pb-28 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-[28px] font-bold" style={{ letterSpacing: '-0.028em' }}>People</h1>
        <button onClick={() => setAdding(true)} className="btn btn-primary text-sm py-2 px-4">
          + Add
        </button>
      </div>

      <input
        placeholder="Search name, company, role, tag…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="field mb-3"
      />

      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-5 -mx-1 px-1">
        <StageChip label="All" active={stageFilter === 'all'} onClick={() => setStageFilter('all')} />
        {STAGES.map((s) => (
          <StageChip key={s.id} label={s.label} color={s.color}
            active={stageFilter === s.id} onClick={() => setStageFilter(s.id)} />
        ))}
      </div>

      {loading && <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>}

      {!loading && filtered.length === 0 && (
        <div className="glass rounded-3xl p-8 text-center">
          <div className="text-[15px]" style={{ color: 'var(--color-text-secondary)' }}>
            {people.length === 0 ? 'No people yet — add your first contact.' : 'No matches.'}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((p) => (
          <Link
            key={p.id}
            to={`/person/${p.id}`}
            className="glass rounded-2xl p-3.5 flex items-center gap-3 row-press"
          >
            <PersonAvatar name={p.full_name} size={42} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate text-[15px]">{p.full_name}</div>
              <div className="text-[12.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
                {[p.role, p.company].filter(Boolean).join(' · ') || '—'}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StageBadge stage={p.stage} />
              {p.last_contact_at && (
                <div className="text-[10.5px]" style={{ color: 'var(--color-text-tertiary)' }}>
                  {daysAgo(p.last_contact_at)}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>

      {adding && <AddPersonModal onClose={() => setAdding(false)} onCreated={load} />}
    </div>
  )
}

function StageChip({ label, active, color, onClick }: { label: string; active: boolean; color?: string; onClick: () => void }) {
  const c = color ?? '#007AFF'
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded-full text-[12px] whitespace-nowrap font-medium transition-colors"
      style={{
        background: active ? `${c}1C` : 'rgba(255,255,255,0.6)',
        border: `1px solid ${active ? c + '55' : 'rgba(0,0,0,0.06)'}`,
        color: active ? c : 'var(--color-text-secondary)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {label}
    </button>
  )
}

function AddPersonModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { user } = useAuth()
  const nav = useNavigate()
  const [fullName, setFullName] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [linkedin, setLinkedin] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    const parts = fullName.trim().split(/\s+/)
    const p = await createPerson(user.id, {
      full_name: fullName.trim(),
      first_name: parts[0] ?? null,
      last_name: parts.slice(1).join(' ') || null,
      company: company || null,
      role: role || null,
      email: email || null,
      linkedin_url: linkedin || null,
    })
    onCreated()
    onClose()
    nav(`/person/${p.id}`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
      <form onSubmit={submit} className="glass-strong rounded-3xl p-6 w-full max-w-md space-y-3">
        <h2 className="text-lg font-semibold mb-1">New person</h2>
        <input autoFocus required placeholder="Full name" value={fullName}
          onChange={(e) => setFullName(e.target.value)} className="field" />
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} className="field" />
          <input placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} className="field" />
        </div>
        <input type="email" placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} className="field" />
        <input placeholder="LinkedIn URL" value={linkedin}
          onChange={(e) => setLinkedin(e.target.value)} className="field" />
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={busy || !fullName.trim()} className="btn btn-primary flex-1">
            {busy ? '…' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  )
}
