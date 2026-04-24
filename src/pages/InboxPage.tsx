import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listOpenTasks, listPeople, completeTask, snoozeTask } from '../lib/db'
import type { Person, Task } from '../lib/types'
import { daysAgo } from '../lib/format'

type Filter = 'all' | 'overdue' | 'today' | 'upcoming'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',      label: 'All' },
  { id: 'overdue',  label: 'Overdue' },
  { id: 'today',    label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
]

// "Today" = task due any time before tomorrow 00:00 local.
// "Overdue" = already past. "Upcoming" = anything after today.
function classify(task: Task): Exclude<Filter, 'all'> {
  const now = new Date()
  const due = new Date(task.due_at)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  if (due < now) return 'overdue'
  if (due < endOfToday) return 'today'
  return 'upcoming'
}

export function InboxPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [people, setPeople] = useState<Record<string, Person>>({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')

  const load = async () => {
    setLoading(true)
    const [ts, ps] = await Promise.all([listOpenTasks(), listPeople()])
    setTasks(ts)
    const map: Record<string, Person> = {}
    ps.forEach((p) => { map[p.id] = p })
    setPeople(map)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const counts = useMemo(() => {
    const c = { overdue: 0, today: 0, upcoming: 0 }
    for (const t of tasks) c[classify(t)]++
    return c
  }, [tasks])

  const visible = useMemo(() => {
    if (filter === 'all') return tasks
    return tasks.filter((t) => classify(t) === filter)
  }, [tasks, filter])

  return (
    <div className="px-5 py-8 pb-28 max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="text-[11px] tracking-[0.12em] uppercase mb-1 font-semibold"
             style={{ color: 'var(--color-text-tertiary)' }}>
          Your queue
        </div>
        <h1 className="text-[34px] font-bold" style={{ letterSpacing: '-0.03em' }}>Inbox</h1>
        <div className="text-[13.5px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
          {counts.overdue > 0 && (
            <>
              <span style={{ color: 'var(--color-red)', fontWeight: 600 }}>
                {counts.overdue} overdue
              </span>
              <span style={{ color: 'var(--color-text-tertiary)' }}> · </span>
            </>
          )}
          {counts.today} today
          <span style={{ color: 'var(--color-text-tertiary)' }}> · </span>
          {counts.upcoming} upcoming
        </div>
      </div>

      <div className="flex gap-1.5 mb-5 overflow-x-auto -mx-1 px-1 pb-1">
        {FILTERS.map((f) => {
          const active = f.id === filter
          const badge =
            f.id === 'overdue'  ? counts.overdue :
            f.id === 'today'    ? counts.today :
            f.id === 'upcoming' ? counts.upcoming :
            tasks.length
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="shrink-0 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors"
              style={{
                background: active ? 'rgba(0,122,255,0.10)' : 'rgba(255,255,255,0.6)',
                border: `1px solid ${active ? 'rgba(0,122,255,0.35)' : 'rgba(0,0,0,0.06)'}`,
                color: active ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                backdropFilter: 'blur(8px)',
              }}
            >
              {f.label}
              <span className="ml-1.5" style={{ color: active ? 'var(--color-accent)' : 'var(--color-text-tertiary)' }}>
                {badge}
              </span>
            </button>
          )
        })}
      </div>

      {loading && <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>}

      {!loading && visible.length === 0 && (
        <div className="glass rounded-3xl p-8 text-center">
          <div className="text-[15px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>
            {filter === 'all' ? 'Inbox zero.' : `Nothing ${filter}.`}
          </div>
          <Link to="/people" className="text-[14px] font-medium" style={{ color: 'var(--color-accent)' }}>
            Open contacts →
          </Link>
        </div>
      )}

      <div className="space-y-2">
        {visible.map((t) => (
          <InboxTaskRow
            key={t.id}
            task={t}
            person={t.person_id ? people[t.person_id] : undefined}
            onChange={load}
          />
        ))}
      </div>
    </div>
  )
}

function InboxTaskRow({ task, person, onChange }: {
  task: Task
  person?: Person
  onChange: () => void
}) {
  const cls = classify(task)
  const accent =
    cls === 'overdue' ? 'var(--color-red)' :
    cls === 'today'   ? 'var(--color-orange, #FF9500)' :
    'var(--color-text-tertiary)'

  const snooze = async (days: number) => {
    const until = new Date()
    until.setDate(until.getDate() + days)
    await snoozeTask(task.id, until)
    onChange()
  }

  return (
    <div className="glass rounded-2xl p-3.5 flex items-center gap-3">
      <button
        onClick={async () => { await completeTask(task.id); onChange() }}
        className="w-[22px] h-[22px] rounded-full shrink-0 transition-colors hover:border-[color:var(--color-accent)]"
        style={{ border: '1.5px solid rgba(0,0,0,0.22)' }}
        title="Mark done"
      />
      <div className="flex-1 min-w-0">
        <div className="font-medium truncate text-[15px]">{task.title}</div>
        <div className="text-[12.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
          {person ? `${person.full_name} · ` : ''}
          <span style={{ color: accent }}>{daysAgo(task.due_at) || 'due now'}</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <select
          onChange={(e) => { if (e.target.value) { snooze(Number(e.target.value)); e.currentTarget.value = '' } }}
          defaultValue=""
          className="text-[12px] px-2 py-1.5 rounded-lg appearance-none cursor-pointer"
          style={{ background: 'rgba(0,0,0,0.04)', color: 'var(--color-text-secondary)' }}
          title="Snooze"
        >
          <option value="" disabled>Snooze</option>
          <option value="1">1 day</option>
          <option value="3">3 days</option>
          <option value="7">1 week</option>
          <option value="14">2 weeks</option>
        </select>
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
    </div>
  )
}
