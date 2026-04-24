import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPeople, setStage } from '../lib/db'
import { STAGES, type Person, type Stage } from '../lib/types'
import { daysAgo } from '../lib/format'
import { PersonAvatar } from '../components/PersonAvatar'
import { useAuth } from '../lib/auth'

export function PipelinePage() {
  const { user } = useAuth()
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const d = await listPeople()
    setPeople(d)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const byStage: Record<Stage, Person[]> = {
    discovered: [], researched: [], outreach_sent: [],
    replied: [], meeting_booked: [], warm: [], dormant: [],
  }
  people.forEach((p) => byStage[p.stage]?.push(p))

  return (
    <div className="px-5 py-8 pb-28">
      <div className="flex items-center justify-between mb-5 max-w-5xl">
        <h1 className="text-[28px] font-bold" style={{ letterSpacing: '-0.028em' }}>Pipeline</h1>
        <span className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
          {people.length} total
        </span>
      </div>
      {loading && <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>}

      <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
        {STAGES.map((s) => (
          <div key={s.id} className="shrink-0 w-64">
            <div className="flex items-center gap-2 mb-2.5 px-1">
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              <span className="text-[13px] font-semibold">{s.label}</span>
              <span className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>
                {byStage[s.id].length}
              </span>
            </div>
            <div className="space-y-2 min-h-12">
              {byStage[s.id].length === 0 && (
                <div className="text-[11px] text-center py-6 rounded-2xl"
                     style={{
                       color: 'var(--color-text-tertiary)',
                       background: 'rgba(255,255,255,0.35)',
                       border: '1px dashed rgba(0,0,0,0.08)',
                     }}>empty</div>
              )}
              {byStage[s.id].map((p) => (
                <div key={p.id} className="glass rounded-2xl p-3">
                  <Link to={`/person/${p.id}`} className="flex items-center gap-2 mb-2">
                    <PersonAvatar name={p.full_name} size={30} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-semibold truncate">{p.full_name}</div>
                      <div className="text-[10.5px] truncate" style={{ color: 'var(--color-text-tertiary)' }}>
                        {p.company || '—'}
                      </div>
                    </div>
                  </Link>
                  {p.last_contact_at && (
                    <div className="text-[10.5px] mb-2" style={{ color: 'var(--color-text-tertiary)' }}>
                      {daysAgo(p.last_contact_at)}
                    </div>
                  )}
                  <select value={p.stage}
                    onChange={async (e) => {
                      if (!user) return
                      await setStage(p.id, user.id, e.target.value as Stage)
                      load()
                    }}
                    className="w-full text-[10.5px] px-2 py-1.5 rounded-lg"
                    style={{
                      background: 'rgba(255,255,255,0.7)',
                      border: '1px solid rgba(0,0,0,0.08)',
                    }}>
                    {STAGES.map((st) => <option key={st.id} value={st.id}>→ {st.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
