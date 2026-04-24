import { supabase } from './supabase'
import type { Stage } from './types'

const HIDE_KEY = 'networking.hideDemoData'

export const isDemoHidden = () => localStorage.getItem(HIDE_KEY) === '1'
export const setDemoHidden = (v: boolean) => {
  if (v) localStorage.setItem(HIDE_KEY, '1')
  else localStorage.removeItem(HIDE_KEY)
}

const DEMO_TAG = 'demo'

interface SeedPerson {
  full_name: string
  company: string
  role: string
  email: string
  linkedin_url: string
  location: string
  stage: Stage
  daysSinceContact: number | null
  daysSinceReply: number | null
  notes: string | null
}

const DEMO_PEOPLE: SeedPerson[] = [
  {
    full_name: 'Sarah Chen', company: 'Stripe', role: 'VP Product',
    email: 'sarah.chen@example.com', linkedin_url: 'linkedin.com/in/sarahchen-demo',
    location: 'San Francisco', stage: 'meeting_booked',
    daysSinceContact: 2, daysSinceReply: 3,
    notes: 'Met at SaaStr. Interested in swapping notes on pricing experiments.',
  },
  {
    full_name: 'Marcus Weber', company: 'Notion', role: 'CTO',
    email: 'marcus@example.com', linkedin_url: 'linkedin.com/in/marcusweber-demo',
    location: 'Berlin', stage: 'outreach_sent',
    daysSinceContact: 5, daysSinceReply: null,
    notes: 'Cold email sent via mutual — referenced his talk on local-first.',
  },
  {
    full_name: 'Priya Patel', company: 'Linear', role: 'Founder',
    email: 'priya@example.com', linkedin_url: 'linkedin.com/in/priyapatel-demo',
    location: 'London', stage: 'replied',
    daysSinceContact: 4, daysSinceReply: 1,
    notes: 'Replied warmly, suggested a 20-min chat next week.',
  },
  {
    full_name: 'Tom Nakamura', company: 'Figma', role: 'Design Lead',
    email: 'tom@example.com', linkedin_url: 'linkedin.com/in/tomnakamura-demo',
    location: 'Tokyo', stage: 'researched',
    daysSinceContact: null, daysSinceReply: null,
    notes: 'Shared interest in design systems. No outreach yet.',
  },
  {
    full_name: 'Elena Rossi', company: 'Index Ventures', role: 'Partner',
    email: 'elena@example.com', linkedin_url: 'linkedin.com/in/elenarossi-demo',
    location: 'London', stage: 'warm',
    daysSinceContact: 14, daysSinceReply: 12,
    notes: 'Talked at YC dinner last month. Open to intros.',
  },
  {
    full_name: 'Daniel Kim', company: 'Anthropic', role: 'Research Engineer',
    email: 'daniel@example.com', linkedin_url: 'linkedin.com/in/danielkim-demo',
    location: 'San Francisco', stage: 'discovered',
    daysSinceContact: null, daysSinceReply: null,
    notes: null,
  },
  {
    full_name: 'Julia Fischer', company: 'Vercel', role: 'Head of Growth',
    email: 'julia@example.com', linkedin_url: 'linkedin.com/in/juliafischer-demo',
    location: 'Remote', stage: 'outreach_sent',
    daysSinceContact: 11, daysSinceReply: null,
    notes: 'Needs a nudge — no reply yet, been 11 days.',
  },
  {
    full_name: 'Alex Morgan', company: 'OpenAI', role: 'Product Manager',
    email: 'alex@example.com', linkedin_url: 'linkedin.com/in/alexmorgan-demo',
    location: 'San Francisco', stage: 'meeting_booked',
    daysSinceContact: 1, daysSinceReply: 2,
    notes: 'Booked for Thursday — prep: evals, deployment questions.',
  },
  {
    full_name: 'Sofia Lindqvist', company: 'DeepMind', role: 'Research Scientist',
    email: 'sofia@example.com', linkedin_url: 'linkedin.com/in/sofialindqvist-demo',
    location: 'Zurich', stage: 'dormant',
    daysSinceContact: 92, daysSinceReply: 90,
    notes: 'Went quiet after initial chat. Re-engage next quarter.',
  },
  {
    full_name: 'Ben Goldberg', company: 'Andreessen Horowitz', role: 'Investor',
    email: 'ben@example.com', linkedin_url: 'linkedin.com/in/bengoldberg-demo',
    location: 'New York', stage: 'discovered',
    daysSinceContact: null, daysSinceReply: null,
    notes: 'Writes about developer tools. Worth a cold intro later.',
  },
]

const DEMO_TEMPLATES = [
  {
    name: '[demo] Cold intro — warm hook',
    channel: 'email' as const,
    subject: 'Quick question about {{company}}',
    body: `Hi {{firstName}},

I came across your work at {{company}} — specifically {{hook}}.

I'm working on something adjacent and wondered if you'd be open to a 15-min swap of notes. Happy to share what we've learned first.

Best,
Julius`,
  },
  {
    name: '[demo] LinkedIn connect',
    channel: 'linkedin' as const,
    subject: null,
    body: `Hi {{firstName}} — saw your post on {{hook}}, really resonated. Would love to connect.`,
  },
  {
    name: '[demo] Follow-up (no reply)',
    channel: 'email' as const,
    subject: 'Following up — {{company}}',
    body: `Hi {{firstName}},

Bumping this up in case it got buried. No worries if not the right time — just wanted to leave the door open.

Best,
Julius`,
  },
]

const ago = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

const inDays = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export async function seedDemoData(userId: string): Promise<{ people: number; templates: number; tasks: number }> {
  if (!supabase) throw new Error('Supabase not configured')

  const peopleRows = DEMO_PEOPLE.map((p) => {
    const parts = p.full_name.split(' ')
    return {
      user_id: userId,
      full_name: p.full_name,
      first_name: parts[0],
      last_name: parts.slice(1).join(' '),
      email: p.email,
      linkedin_url: p.linkedin_url,
      company: p.company,
      role: p.role,
      location: p.location,
      notes: p.notes,
      source: 'demo',
      tags: [DEMO_TAG],
      stage: p.stage,
      last_contact_at: p.daysSinceContact != null ? ago(p.daysSinceContact) : null,
      last_reply_at: p.daysSinceReply != null ? ago(p.daysSinceReply) : null,
    }
  })

  const { data: inserted, error: pErr } = await supabase
    .from('people').insert(peopleRows).select('id, full_name, stage')
  if (pErr) throw pErr

  // Some sample interactions for a subset
  const byName: Record<string, string> = {}
  ;(inserted ?? []).forEach((p: any) => { byName[p.full_name] = p.id })

  const interactions: any[] = []
  if (byName['Sarah Chen'])   interactions.push({ user_id: userId, person_id: byName['Sarah Chen'], kind: 'meeting', channel: 'irl', body: 'SaaStr dinner, 30 min, great fit.', occurred_at: ago(20) })
  if (byName['Marcus Weber']) interactions.push({ user_id: userId, person_id: byName['Marcus Weber'], kind: 'outreach_sent', channel: 'email', direction: 'out', subject: 'Local-first meets networking', body: 'Cold email referencing his local-first talk.', occurred_at: ago(5) })
  if (byName['Priya Patel'])  interactions.push({ user_id: userId, person_id: byName['Priya Patel'], kind: 'reply_received', channel: 'email', direction: 'in', body: 'Happy to chat — send a Cal.com link.', occurred_at: ago(1) })
  if (byName['Elena Rossi'])  interactions.push({ user_id: userId, person_id: byName['Elena Rossi'], kind: 'note', body: 'Mentioned she co-leads portfolio founder events quarterly.', occurred_at: ago(14) })
  if (byName['Julia Fischer'])interactions.push({ user_id: userId, person_id: byName['Julia Fischer'], kind: 'outreach_sent', channel: 'linkedin', direction: 'out', body: 'LinkedIn message about growth tooling.', occurred_at: ago(11) })

  if (interactions.length) await supabase.from('interactions').insert(interactions)

  // Templates
  const templateRows = DEMO_TEMPLATES.map((t) => ({
    user_id: userId,
    name: t.name,
    channel: t.channel,
    subject: t.subject,
    body: t.body,
    tags: [DEMO_TAG],
  }))
  const { data: tpls } = await supabase.from('templates').insert(templateRows).select('id')

  // Tasks — a couple of overdue + upcoming
  const taskRows: any[] = []
  if (byName['Julia Fischer']) taskRows.push({ user_id: userId, person_id: byName['Julia Fischer'], due_at: ago(4), title: `Follow up with Julia Fischer`, reason: 'No reply after 11 days', auto: false })
  if (byName['Marcus Weber'])  taskRows.push({ user_id: userId, person_id: byName['Marcus Weber'],  due_at: inDays(2), title: `Follow up with Marcus Weber`, reason: 'Check in on first reply', auto: false })
  if (byName['Sofia Lindqvist']) taskRows.push({ user_id: userId, person_id: byName['Sofia Lindqvist'], due_at: inDays(10), title: `Re-engage Sofia Lindqvist`, reason: 'Dormant 90+ days', auto: false })
  if (taskRows.length) await supabase.from('tasks').insert(taskRows)

  return {
    people: inserted?.length ?? 0,
    templates: tpls?.length ?? 0,
    tasks: taskRows.length,
  }
}

export async function clearDemoData(): Promise<{ people: number; templates: number }> {
  if (!supabase) throw new Error('Supabase not configured')
  // People deletion cascades to interactions + tasks via FK on delete cascade.
  const { data: p } = await supabase.from('people')
    .delete().contains('tags', [DEMO_TAG]).select('id')
  const { data: t } = await supabase.from('templates')
    .delete().contains('tags', [DEMO_TAG]).select('id')
  return { people: p?.length ?? 0, templates: t?.length ?? 0 }
}

export { DEMO_TAG }
