import { useEffect, useState } from 'react'
import { listTemplates, createTemplate, updateTemplate, deleteTemplate } from '../lib/db'
import type { Template } from '../lib/types'
import { extractVars } from '../lib/templating'
import { useAuth } from '../lib/auth'

export function TemplatesPage() {
  const { user } = useAuth()
  const [list, setList] = useState<Template[]>([])
  const [editing, setEditing] = useState<Template | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    setList(await listTemplates())
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const createNew = async () => {
    if (!user) return
    const t = await createTemplate(user.id, {
      name: 'New template',
      channel: 'email',
      subject: 'Hi {{firstName}}',
      body: "Hi {{firstName}},\n\nI saw your work at {{company}} — ...\n\n{{hook}}\n\nBest,\nJulius",
    })
    setEditing(t)
    load()
  }

  return (
    <div className="px-5 py-8 pb-28 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-[28px] font-bold" style={{ letterSpacing: '-0.028em' }}>Templates</h1>
        <button onClick={createNew} className="btn btn-primary text-sm py-2 px-4">+ New</button>
      </div>

      {loading && <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Loading…</div>}

      {!loading && list.length === 0 && (
        <div className="glass rounded-3xl p-8 text-center text-[14px]"
             style={{ color: 'var(--color-text-secondary)' }}>
          No templates yet. Variables:
          {' '}<code className="chip" style={{ background: 'rgba(0,122,255,0.08)', color: 'var(--color-accent)', border: 'none' }}>{'{{firstName}}'}</code>
          {' '}<code className="chip" style={{ background: 'rgba(0,122,255,0.08)', color: 'var(--color-accent)', border: 'none' }}>{'{{company}}'}</code>
          {' '}<code className="chip" style={{ background: 'rgba(0,122,255,0.08)', color: 'var(--color-accent)', border: 'none' }}>{'{{role}}'}</code>
          {' '}<code className="chip" style={{ background: 'rgba(0,122,255,0.08)', color: 'var(--color-accent)', border: 'none' }}>{'{{hook}}'}</code>
        </div>
      )}

      <div className="space-y-2">
        {list.map((t) => (
          <button key={t.id} onClick={() => setEditing(t)}
            className="w-full glass rounded-2xl p-4 text-left row-press">
            <div className="flex items-center justify-between mb-1">
              <div className="font-semibold text-[15px]">{t.name}</div>
              <span className="text-[10px] uppercase tracking-wider font-semibold"
                    style={{ color: 'var(--color-text-tertiary)' }}>{t.channel}</span>
            </div>
            {t.subject && (
              <div className="text-[12.5px] mb-1" style={{ color: 'var(--color-text-secondary)' }}>
                {t.subject}
              </div>
            )}
            <div className="text-[12.5px] whitespace-pre-wrap line-clamp-2 leading-relaxed"
                 style={{ color: 'var(--color-text-tertiary)' }}>
              {t.body}
            </div>
          </button>
        ))}
      </div>

      {editing && (
        <TemplateEditor
          tpl={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </div>
  )
}

function TemplateEditor({ tpl, onClose, onSaved }: { tpl: Template; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(tpl.name)
  const [channel, setChannel] = useState(tpl.channel)
  const [subject, setSubject] = useState(tpl.subject ?? '')
  const [body, setBody] = useState(tpl.body)

  const vars = Array.from(new Set([...extractVars(subject), ...extractVars(body)]))

  const save = async () => {
    await updateTemplate(tpl.id, {
      name, channel,
      subject: channel === 'email' ? subject || null : null,
      body,
    })
    onSaved()
  }

  const del = async () => {
    if (!confirm('Delete this template?')) return
    await deleteTemplate(tpl.id)
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop">
      <div className="glass-strong rounded-3xl p-6 w-full max-w-2xl space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit template</h2>
          <button onClick={onClose} className="text-[13px] font-medium"
                  style={{ color: 'var(--color-text-secondary)' }}>Close</button>
        </div>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="field" />
        <select value={channel} onChange={(e) => setChannel(e.target.value as Template['channel'])} className="field">
          <option value="email">Email</option>
          <option value="linkedin">LinkedIn</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
        {channel === 'email' && (
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="field" />
        )}
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} className="field" />
        {vars.length > 0 && (
          <div className="text-[11.5px]" style={{ color: 'var(--color-text-tertiary)' }}>
            Variables used: {vars.map((v) => `{{${v}}}`).join(', ')}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={del} className="btn text-sm" style={{ color: 'var(--color-red)' }}>Delete</button>
          <button onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={!name.trim() || !body.trim()} className="btn btn-primary flex-1">Save</button>
        </div>
      </div>
    </div>
  )
}
