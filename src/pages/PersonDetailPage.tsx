import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  getPerson, updatePerson, archivePerson, setStage,
  listInteractions, logInteraction, listTemplates, createTask,
} from '../lib/db'
import { STAGES, type Interaction, type Person, type Stage, type Template } from '../lib/types'
import { renderTemplateFull } from '../lib/templating'
import { sendGmail, isGmailConnected, isGmailConfigured } from '../lib/gmail'
import { daysAgo, formatDate } from '../lib/format'
import { PersonAvatar } from '../components/PersonAvatar'
import { StageBadge } from '../components/StageBadge'
import { useAuth } from '../lib/auth'

export function PersonDetailPage() {
  const { id } = useParams<{ id: string }>()
  const nav = useNavigate()
  const { user } = useAuth()
  const [person, setPerson] = useState<Person | null>(null)
  const [inters, setInters] = useState<Interaction[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [editing, setEditing] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)

  const load = async () => {
    if (!id) return
    const [p, i, t] = await Promise.all([getPerson(id), listInteractions(id), listTemplates()])
    setPerson(p); setInters(i); setTemplates(t)
  }
  useEffect(() => { load() }, [id])

  if (!person) return <div className="p-6 text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>

  const stageChange = async (s: Stage) => {
    if (!user) return
    await setStage(person.id, user.id, s)
    load()
  }

  const scheduleFollowUp = async (days: number) => {
    if (!user) return
    const due = new Date(); due.setDate(due.getDate() + days)
    await createTask(user.id, {
      person_id: person.id,
      due_at: due.toISOString(),
      title: `Follow up with ${person.full_name}`,
      reason: `+${days} days after last contact`,
    })
    await updatePerson(person.id, { next_follow_up_at: due.toISOString() })
    load()
  }

  return (
    <div className="px-5 py-6 pb-28 max-w-3xl mx-auto">
      <button onClick={() => nav(-1)} className="text-[13px] mb-4 font-medium"
              style={{ color: 'var(--color-accent)' }}>
        ← Back
      </button>

      <div className="flex items-start gap-4 mb-6">
        <PersonAvatar name={person.full_name} size={68} />
        <div className="flex-1 min-w-0">
          <h1 className="text-[26px] font-bold" style={{ letterSpacing: '-0.028em' }}>{person.full_name}</h1>
          <div className="text-[15px] mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
            {[person.role, person.company].filter(Boolean).join(' · ') || '—'}
          </div>
          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
            <StageBadge stage={person.stage} />
            {person.last_contact_at && (
              <span className="text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                Last contact {daysAgo(person.last_contact_at)}
              </span>
            )}
            {person.next_follow_up_at && (
              <span className="text-[12px]" style={{ color: 'var(--color-orange)' }}>
                Follow up {formatDate(person.next_follow_up_at)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mb-5">
        <div className="text-[11px] mb-2 font-semibold tracking-wider uppercase"
             style={{ color: 'var(--color-text-tertiary)' }}>Move to stage</div>
        <div className="flex gap-1.5 flex-wrap">
          {STAGES.map((s) => {
            const active = person.stage === s.id
            return (
              <button key={s.id} onClick={() => stageChange(s.id)}
                className="px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors"
                style={{
                  background: active ? `${s.color}1C` : 'rgba(255,255,255,0.6)',
                  border: `1px solid ${active ? s.color + '55' : 'rgba(0,0,0,0.06)'}`,
                  color: active ? s.color : 'var(--color-text-secondary)',
                  backdropFilter: 'blur(8px)',
                }}>
                {s.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-6">
        <button onClick={() => setComposeOpen(true)} className="btn btn-primary">
          Send outreach
        </button>
        <button onClick={() => setNoteOpen(true)} className="btn btn-secondary">
          + Note
        </button>
        <select
          onChange={(e) => { if (e.target.value) { scheduleFollowUp(Number(e.target.value)); e.currentTarget.value = '' } }}
          defaultValue=""
          className="btn btn-secondary appearance-none text-center cursor-pointer"
        >
          <option value="" disabled>Follow-up</option>
          <option value="1">in 1 day</option>
          <option value="3">in 3 days</option>
          <option value="7">in 1 week</option>
          <option value="14">in 2 weeks</option>
          <option value="30">in 1 month</option>
        </select>
      </div>

      <div className="glass rounded-2xl p-4 mb-5 space-y-2.5 text-[14px]">
        <MetaRow label="Email" value={person.email} copyable />
        <MetaRow label="LinkedIn" value={person.linkedin_url} link />
        <MetaRow label="Location" value={person.location} />
        <MetaRow label="Source" value={person.source} />
        <div className="flex justify-between items-center pt-2.5 hairline">
          <button onClick={() => setEditing(true)}
            className="text-[13px] font-medium" style={{ color: 'var(--color-accent)' }}>
            Edit details
          </button>
          <button onClick={async () => { if (confirm('Archive?')) { await archivePerson(person.id); nav('/people') } }}
            className="text-[13px] font-medium" style={{ color: 'var(--color-red)' }}>
            Archive
          </button>
        </div>
      </div>

      {person.notes && (
        <div className="glass rounded-2xl p-4 mb-5">
          <div className="text-[11px] mb-2 font-semibold tracking-wider uppercase"
               style={{ color: 'var(--color-text-tertiary)' }}>Notes</div>
          <div className="text-[14px] whitespace-pre-wrap leading-relaxed">{person.notes}</div>
        </div>
      )}

      <div>
        <h2 className="text-[13px] font-semibold mb-3" style={{ color: 'var(--color-text-secondary)' }}>Timeline</h2>
        {inters.length === 0 && (
          <div className="glass rounded-2xl p-4 text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
            Nothing logged yet.
          </div>
        )}
        <div className="space-y-2">
          {inters.map((i) => <TimelineItem key={i.id} i={i} />)}
        </div>
      </div>

      {composeOpen && (
        <ComposeModal
          person={person} templates={templates}
          onClose={() => setComposeOpen(false)}
          onSent={() => { setComposeOpen(false); load() }}
        />
      )}
      {noteOpen && (
        <NoteModal
          personId={person.id}
          onClose={() => setNoteOpen(false)}
          onSaved={() => { setNoteOpen(false); load() }}
        />
      )}
      {editing && (
        <EditModal
          person={person}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); load() }}
        />
      )}
    </div>
  )
}

function MetaRow({ label, value, link, copyable }: { label: string; value: string | null; link?: boolean; copyable?: boolean }) {
  if (!value) return (
    <div className="flex justify-between">
      <span style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>
      <span style={{ color: 'var(--color-text-tertiary)' }}>—</span>
    </div>
  )
  return (
    <div className="flex justify-between items-center gap-2">
      <span style={{ color: 'var(--color-text-tertiary)' }}>{label}</span>
      {link ? (
        <a href={value.startsWith('http') ? value : `https://${value}`} target="_blank" rel="noreferrer"
           className="truncate max-w-[60%] font-medium" style={{ color: 'var(--color-accent)' }}>{value}</a>
      ) : copyable ? (
        <button onClick={() => navigator.clipboard.writeText(value)}
          className="truncate max-w-[60%]" title="Click to copy">{value}</button>
      ) : (
        <span className="truncate max-w-[60%]">{value}</span>
      )}
    </div>
  )
}

function TimelineItem({ i }: { i: Interaction }) {
  const label: Record<string, string> = {
    note: 'Note',
    outreach_sent: 'Outreach sent',
    reply_received: 'Reply',
    call: 'Call',
    meeting: 'Meeting',
    stage_change: 'Stage changed',
  }
  return (
    <div className="glass rounded-2xl p-3.5">
      <div className="flex justify-between text-[12px] mb-1">
        <span className="font-semibold" style={{ color: 'var(--color-accent)' }}>{label[i.kind] ?? i.kind}</span>
        <span style={{ color: 'var(--color-text-tertiary)' }}>{daysAgo(i.occurred_at)}</span>
      </div>
      {i.subject && <div className="text-[14px] font-medium">{i.subject}</div>}
      {i.body && <div className="text-[14px] whitespace-pre-wrap mt-1 leading-relaxed"
                      style={{ color: 'var(--color-text-secondary)' }}>{i.body}</div>}
    </div>
  )
}

function ComposeModal({ person, templates, onClose, onSent }: {
  person: Person; templates: Template[]; onClose: () => void; onSent: () => void
}) {
  const { user } = useAuth()
  const [tplId, setTplId] = useState<string>(templates[0]?.id ?? '')
  const tpl = templates.find((t) => t.id === tplId)
  const rendered = tpl ? renderTemplateFull(tpl, person) : { subject: '', body: '' }
  const [subject, setSubject] = useState(rendered.subject)
  const [body, setBody] = useState(rendered.body)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (tpl) {
      const r = renderTemplateFull(tpl, person)
      setSubject(r.subject); setBody(r.body)
    }
  }, [tplId])

  const [sending, setSending] = useState(false)
  const [sendErr, setSendErr] = useState<string | null>(null)

  const copy = async () => {
    const text = subject ? `Subject: ${subject}\n\n${body}` : body
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const markSent = async () => {
    if (!user) return
    await logInteraction(user.id, person.id, {
      kind: 'outreach_sent',
      channel: tpl?.channel ?? 'email',
      direction: 'out',
      subject: subject || undefined,
      body,
      template_id: tpl?.id ?? null,
    })
    onSent()
  }

  const isEmailChannel = (tpl?.channel ?? 'email') === 'email'
  const canSendViaGmail = isGmailConfigured && isGmailConnected() && isEmailChannel && !!person.email

  const sendViaGmail = async () => {
    if (!user || !person.email) return
    setSending(true); setSendErr(null)
    try {
      await sendGmail({ to: person.email, subject: subject || '(no subject)', body })
      await logInteraction(user.id, person.id, {
        kind: 'outreach_sent',
        channel: 'email',
        direction: 'out',
        subject: subject || undefined,
        body,
        template_id: tpl?.id ?? null,
      })
      onSent()
    } catch (e: any) {
      setSendErr(e.message ?? 'Gmail send failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
      <div className="glass-strong rounded-3xl p-6 w-full max-w-xl space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Outreach to {person.first_name ?? person.full_name}</h2>
          <button onClick={onClose} className="text-[13px] font-medium"
                  style={{ color: 'var(--color-text-secondary)' }}>Close</button>
        </div>

        {templates.length === 0 ? (
          <div className="text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
            No templates yet. <Link to="/templates" className="font-medium"
              style={{ color: 'var(--color-accent)' }}>Create one →</Link>
          </div>
        ) : (
          <select value={tplId} onChange={(e) => setTplId(e.target.value)} className="field">
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.channel}</option>)}
          </select>
        )}

        {tpl?.subject != null && (
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="field" />
        )}
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="field" />

        {canSendViaGmail ? (
          <>
            <div className="flex gap-2">
              <button onClick={copy} className="btn btn-secondary">
                {copied ? 'Copied ✓' : 'Copy'}
              </button>
              <button onClick={markSent} disabled={!body.trim()} className="btn btn-secondary flex-1">
                Mark as sent
              </button>
              <button onClick={sendViaGmail} disabled={sending || !body.trim()} className="btn btn-primary flex-1">
                {sending ? 'Sending…' : 'Send via Gmail'}
              </button>
            </div>
            {sendErr && <div className="text-[12px]" style={{ color: 'var(--color-red)' }}>{sendErr}</div>}
            <p className="text-[11.5px]" style={{ color: 'var(--color-text-tertiary)' }}>
              Sends via your connected Gmail account and logs the outreach.
            </p>
          </>
        ) : (
          <>
            <div className="flex gap-2">
              <button onClick={copy} className="btn btn-secondary flex-1">
                {copied ? 'Copied ✓' : 'Copy text'}
              </button>
              <button onClick={markSent} disabled={!body.trim()} className="btn btn-primary flex-1">
                Mark as sent
              </button>
            </div>
            <p className="text-[11.5px]" style={{ color: 'var(--color-text-tertiary)' }}>
              {isEmailChannel && !person.email
                ? 'Add an email address to this person to enable direct send.'
                : isEmailChannel && isGmailConfigured && !isGmailConnected()
                ? 'Connect Gmail in Settings to send directly from the app.'
                : 'Copy, paste into Gmail/LinkedIn/WhatsApp, then mark sent here to log it.'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}

function NoteModal({ personId, onClose, onSaved }: { personId: string; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth()
  const [body, setBody] = useState('')
  const save = async () => {
    if (!user || !body.trim()) return
    await logInteraction(user.id, personId, { kind: 'note', body: body.trim() })
    onSaved()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
      <div className="glass-strong rounded-3xl p-6 w-full max-w-md space-y-3">
        <h2 className="text-lg font-semibold">Add note</h2>
        <textarea autoFocus rows={6} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="What happened?" className="field" />
        <div className="flex gap-2">
          <button onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={!body.trim()} className="btn btn-primary flex-1">Save</button>
        </div>
      </div>
    </div>
  )
}

function EditModal({ person, onClose, onSaved }: { person: Person; onClose: () => void; onSaved: () => void }) {
  const [full, setFull] = useState(person.full_name)
  const [company, setCompany] = useState(person.company ?? '')
  const [role, setRole] = useState(person.role ?? '')
  const [email, setEmail] = useState(person.email ?? '')
  const [linkedin, setLinkedin] = useState(person.linkedin_url ?? '')
  const [location, setLocation] = useState(person.location ?? '')
  const [notes, setNotes] = useState(person.notes ?? '')

  const save = async () => {
    const parts = full.trim().split(/\s+/)
    await updatePerson(person.id, {
      full_name: full.trim(),
      first_name: parts[0] ?? null,
      last_name: parts.slice(1).join(' ') || null,
      company: company || null,
      role: role || null,
      email: email || null,
      linkedin_url: linkedin || null,
      location: location || null,
      notes: notes || null,
    })
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
      <div className="glass-strong rounded-3xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold">Edit person</h2>
        <input value={full} onChange={(e) => setFull(e.target.value)} placeholder="Full name" className="field" />
        <div className="grid grid-cols-2 gap-2">
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" className="field" />
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role" className="field" />
        </div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className="field" />
        <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="LinkedIn URL" className="field" />
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="field" />
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" rows={4} className="field" />
        <div className="flex gap-2">
          <button onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={!full.trim()} className="btn btn-primary flex-1">Save</button>
        </div>
      </div>
    </div>
  )
}
