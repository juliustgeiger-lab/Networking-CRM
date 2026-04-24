export type Stage =
  | 'discovered'
  | 'researched'
  | 'outreach_sent'
  | 'replied'
  | 'meeting_booked'
  | 'warm'
  | 'dormant'

/** iOS system colors — tuned for readability on light backgrounds. */
export const STAGES: { id: Stage; label: string; color: string }[] = [
  { id: 'discovered',     label: 'Discovered',     color: '#8E8E93' }, // system gray
  { id: 'researched',     label: 'Researched',     color: '#32ADE6' }, // system teal
  { id: 'outreach_sent',  label: 'Outreach sent',  color: '#5856D6' }, // system indigo
  { id: 'replied',        label: 'Replied',        color: '#AF52DE' }, // system purple
  { id: 'meeting_booked', label: 'Meeting booked', color: '#FF9500' }, // system orange
  { id: 'warm',           label: 'Warm',           color: '#34C759' }, // system green
  { id: 'dormant',        label: 'Dormant',        color: '#FF3B30' }, // system red
]

export const stageLabel = (id: string) =>
  STAGES.find((s) => s.id === id)?.label ?? id

export const stageColor = (id: string) =>
  STAGES.find((s) => s.id === id)?.color ?? '#8E8E93'

export type Channel = 'email' | 'linkedin' | 'whatsapp' | 'irl' | 'phone'

export type InteractionKind =
  | 'note'
  | 'outreach_sent'
  | 'reply_received'
  | 'call'
  | 'meeting'
  | 'stage_change'

export interface Person {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  full_name: string
  first_name: string | null
  last_name: string | null
  email: string | null
  linkedin_url: string | null
  company: string | null
  role: string | null
  location: string | null
  tags: string[]
  notes: string | null
  source: string | null
  source_meta: Record<string, unknown>
  stage: Stage
  priority: number
  score: number
  next_follow_up_at: string | null
  last_contact_at: string | null
  last_reply_at: string | null
  archived_at: string | null
}

export interface Interaction {
  id: string
  user_id: string
  person_id: string
  created_at: string
  occurred_at: string
  kind: InteractionKind
  channel: Channel | null
  direction: 'out' | 'in' | null
  subject: string | null
  body: string | null
  template_id: string | null
  meta: Record<string, unknown>
}

export interface Template {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  name: string
  channel: 'email' | 'linkedin' | 'whatsapp'
  subject: string | null
  body: string
  tags: string[]
  archived: boolean
}

export interface Task {
  id: string
  user_id: string
  person_id: string | null
  created_at: string
  due_at: string
  title: string
  reason: string | null
  auto: boolean
  status: 'open' | 'done' | 'snoozed' | 'dismissed'
  completed_at: string | null
  snoozed_until: string | null
}
