import type { Person, Template } from './types'

export function renderTemplate(body: string, person: Person, extra: Record<string, string> = {}): string {
  const vars: Record<string, string> = {
    firstName: person.first_name ?? person.full_name.split(' ')[0] ?? '',
    lastName: person.last_name ?? person.full_name.split(' ').slice(1).join(' '),
    fullName: person.full_name,
    company: person.company ?? '',
    role: person.role ?? '',
    location: person.location ?? '',
    email: person.email ?? '',
    ...extra,
  }
  return body.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`)
}

export function renderTemplateFull(
  tpl: Template,
  person: Person,
  extra: Record<string, string> = {},
): { subject: string; body: string } {
  return {
    subject: tpl.subject ? renderTemplate(tpl.subject, person, extra) : '',
    body: renderTemplate(tpl.body, person, extra),
  }
}

export function extractVars(body: string): string[] {
  const set = new Set<string>()
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(body)) !== null) set.add(m[1])
  return Array.from(set)
}
