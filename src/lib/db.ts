import { supabase } from './supabase'
import { isDemoHidden, DEMO_TAG } from './demo'
import type { Person, Interaction, Template, Task, Stage, InteractionKind } from './types'

// ====================== PEOPLE ======================

export async function listPeople(opts: { search?: string; stage?: Stage } = {}): Promise<Person[]> {
  if (!supabase) return []
  let q = supabase.from('people').select('*').is('archived_at', null).order('updated_at', { ascending: false })
  if (opts.stage) q = q.eq('stage', opts.stage)
  if (opts.search) {
    const s = opts.search.trim()
    q = q.or(`full_name.ilike.%${s}%,company.ilike.%${s}%,role.ilike.%${s}%,email.ilike.%${s}%`)
  }
  const { data, error } = await q
  if (error) throw error
  let rows = (data as Person[]) ?? []
  if (isDemoHidden()) rows = rows.filter((p) => !(p.tags ?? []).includes(DEMO_TAG))
  return rows
}

export async function getPerson(id: string): Promise<Person | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('people').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as Person | null
}

export async function createPerson(userId: string, p: Partial<Person>): Promise<Person> {
  if (!supabase) throw new Error('Supabase not configured')
  const row = {
    user_id: userId,
    full_name: p.full_name ?? '',
    first_name: p.first_name ?? null,
    last_name: p.last_name ?? null,
    email: p.email ?? null,
    linkedin_url: p.linkedin_url ?? null,
    company: p.company ?? null,
    role: p.role ?? null,
    location: p.location ?? null,
    tags: p.tags ?? [],
    notes: p.notes ?? null,
    source: p.source ?? 'manual',
    source_meta: p.source_meta ?? {},
    stage: p.stage ?? 'discovered',
    priority: p.priority ?? 0,
  }
  const { data, error } = await supabase.from('people').insert(row).select().single()
  if (error) throw error
  return data as Person
}

export async function updatePerson(id: string, patch: Partial<Person>): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('people').update(patch).eq('id', id)
  if (error) throw error
}

export async function archivePerson(id: string): Promise<void> {
  if (!supabase) return
  await supabase.from('people').update({ archived_at: new Date().toISOString() }).eq('id', id)
}

export async function setStage(id: string, userId: string, stage: Stage): Promise<void> {
  if (!supabase) return
  await supabase.from('people').update({ stage }).eq('id', id)
  await supabase.from('interactions').insert({
    user_id: userId,
    person_id: id,
    kind: 'stage_change',
    body: stage,
  })
}

// ====================== INTERACTIONS ======================

export async function listInteractions(personId: string): Promise<Interaction[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('interactions')
    .select('*')
    .eq('person_id', personId)
    .order('occurred_at', { ascending: false })
  if (error) throw error
  return (data as Interaction[]) ?? []
}

export async function logInteraction(
  userId: string,
  personId: string,
  input: {
    kind: InteractionKind
    channel?: Interaction['channel']
    direction?: Interaction['direction']
    subject?: string
    body?: string
    template_id?: string | null
  },
): Promise<Interaction> {
  if (!supabase) throw new Error('Supabase not configured')
  const { data, error } = await supabase
    .from('interactions')
    .insert({
      user_id: userId,
      person_id: personId,
      kind: input.kind,
      channel: input.channel ?? null,
      direction: input.direction ?? null,
      subject: input.subject ?? null,
      body: input.body ?? null,
      template_id: input.template_id ?? null,
    })
    .select()
    .single()
  if (error) throw error

  // Side-effects: update person's last_contact_at / last_reply_at / stage
  const patch: Partial<Person> = {}
  if (input.kind === 'outreach_sent') {
    patch.last_contact_at = new Date().toISOString()
    patch.stage = 'outreach_sent'
  }
  if (input.kind === 'reply_received') {
    patch.last_reply_at = new Date().toISOString()
    patch.stage = 'replied'
  }
  if (input.kind === 'meeting') {
    patch.last_contact_at = new Date().toISOString()
    patch.stage = 'meeting_booked'
  }
  if (Object.keys(patch).length > 0) {
    await supabase.from('people').update(patch).eq('id', personId)
  }
  return data as Interaction
}

// ====================== TEMPLATES ======================

export async function listTemplates(): Promise<Template[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('archived', false)
    .order('updated_at', { ascending: false })
  if (error) throw error
  let rows = (data as Template[]) ?? []
  if (isDemoHidden()) rows = rows.filter((t) => !(t.tags ?? []).includes(DEMO_TAG))
  return rows
}

export async function createTemplate(userId: string, t: Partial<Template>): Promise<Template> {
  if (!supabase) throw new Error('Supabase not configured')
  const { data, error } = await supabase
    .from('templates')
    .insert({
      user_id: userId,
      name: t.name ?? 'Untitled',
      channel: t.channel ?? 'email',
      subject: t.subject ?? null,
      body: t.body ?? '',
      tags: t.tags ?? [],
    })
    .select()
    .single()
  if (error) throw error
  return data as Template
}

export async function updateTemplate(id: string, patch: Partial<Template>): Promise<void> {
  if (!supabase) return
  await supabase.from('templates').update(patch).eq('id', id)
}

export async function deleteTemplate(id: string): Promise<void> {
  if (!supabase) return
  await supabase.from('templates').update({ archived: true }).eq('id', id)
}

// ====================== TASKS ======================

export async function listOpenTasks(): Promise<Task[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('status', 'open')
    .order('due_at', { ascending: true })
  if (error) throw error
  let rows = (data as Task[]) ?? []
  if (isDemoHidden()) {
    const { data: demoPeople } = await supabase
      .from('people').select('id').contains('tags', [DEMO_TAG])
    const demoIds = new Set((demoPeople ?? []).map((p: any) => p.id))
    rows = rows.filter((t) => !t.person_id || !demoIds.has(t.person_id))
  }
  return rows
}

export async function createTask(userId: string, t: Partial<Task>): Promise<Task> {
  if (!supabase) throw new Error('Supabase not configured')
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      person_id: t.person_id ?? null,
      due_at: t.due_at ?? new Date().toISOString(),
      title: t.title ?? 'Follow up',
      reason: t.reason ?? null,
      auto: t.auto ?? false,
    })
    .select()
    .single()
  if (error) throw error
  return data as Task
}

export async function completeTask(id: string): Promise<void> {
  if (!supabase) return
  await supabase
    .from('tasks')
    .update({ status: 'done', completed_at: new Date().toISOString() })
    .eq('id', id)
}

export async function snoozeTask(id: string, until: Date): Promise<void> {
  if (!supabase) return
  await supabase
    .from('tasks')
    .update({ status: 'snoozed', snoozed_until: until.toISOString(), due_at: until.toISOString() })
    .eq('id', id)
}
