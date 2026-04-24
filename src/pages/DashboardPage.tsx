import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listOpenTasks, listPeople, completeTask } from '../lib/db'
import type { Person, Task } from '../lib/types'
import { daysAgo } from '../lib/format'
import { PersonAvatar } from '../components/PersonAvatar'
import { StageBadge } from '../components/StageBadge'

export function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [people, setPeople] = useState<Record<string, Person>>({})
  const [recent, setRecent] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [ts, ps] = await Promise.all([listOpenTasks(), listPeople()])
    setTasks(ts)
    const map: Record<string, Person> = {}
    ps.forEach((p) => { map[p.id] = p })
    setPeople(map)
    setRecent(ps.slice(0, 6))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const overdue  = tasks.filter((t) => new Date(t.due_at)  <  new Date())
  const upcoming = tasks.filter((t) => new Date(t.due_at) >= new Date()).slice(0, 10)

  return (
    <div className="px-5 py-8 pb-28 max-w-3xl mx-auto">
      <div className="mb-8">
        <div className="text-[11px] tracking-[0.12em] uppercase mb-1 font-semibold"
             style={{ color: 'var(--color-text-tertiary)' }}>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
        <h1 className="text-[34px] font-bold" style={{ letterSpacing: '-0.03em' }}>Dashboard</h1>
      </div>

      {loading && <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>}

      {!loading && tasks.length === 0 && (
        <div className="glass rounded-3xl p-8 text-center mb-6">
          <div className="text-[15px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>
            No follow-ups queued
          </div>
          <Link to="/people" className="text-[14px] font-medium" style={{ color: 'var(--color-accent)' }}>
            Add people →
          </Link>
        </div>
      )}

      {overdue.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-red)' }}>
            Overdue · {overdue.length}
          </h2>
          <div className="space-y-2">
            {overdue.map((t) => (
              <TaskRow key={t.id} task={t} person={t.person_id ? people[t.person_id] : undefined} onDone={load} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-text-secondary)' }}>
            Upcoming
          </h2>
          <div className="space-y-2">
            {upcoming.map((t) => (
              <TaskRow key={t.id} task={t} person={t.person_id ? people[t.person_id] : undefined} onDone={load} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section>
          <h2 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-text-secondary)' }}>
            Recently updated
          </h2>
          <div className="space-y-2">
            {recent.map((p) => (
              <Link
                key={p.id}
                to={`/person/${p.id}`}
                className="glass rounded-2xl p-3.5 flex items-center gap-3 row-press"
              >
                <PersonAvatar name={p.full_name} size={38} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate text-[15px]">{p.full_name}</div>
                  <div className="text-[12.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
                    {[p.role, p.company].filter(Boolean).join(' · ') || '—'}
                  </div>
                </div>
                <StageBadge stage={p.stage} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function TaskRow({ task, person, onDone }: { task: Task; person?: Person; onDone: () => void }) {
  return (
    <div className="glass rounded-2xl p-3.5 flex items-center gap-3">
      <button
        onClick={async () => { await completeTask(task.id); onDone() }}
        className="w-[22px] h-[22px] rounded-full shrink-0 transition-colors hover:border-[color:var(--color-accent)]"
        style={{ border: '1.5px solid rgba(0,0,0,0.22)' }}
        title="Mark done"
      />
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate text-[15px]">{task.title}</div>
        <div className="text-[12.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
          {person ? `${person.full_name} · ` : ''}
          {daysAgo(task.due_at) || 'due now'}
        </div>
      </div>
      {person && (
        <Link
          to={`/person/${person.id}`}
          className="text-[12px] font-medium px-3 py-1.5 rounded-lg"
          style={{ background: 'rgba(0,0,0,0.04)', color: 'var(--color-text-secondary)' }}
        >
          Open
        </Link>
      )}
    </div>
  )
}
