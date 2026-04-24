-- Networking OS — Phase 1 schema
-- Run in Supabase SQL editor

-- ============================================================
-- people
-- ============================================================
create table if not exists public.people (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  full_name     text not null,
  first_name    text,
  last_name     text,
  email         text,
  linkedin_url  text,
  company       text,
  role          text,
  location      text,
  tags          text[] default '{}',
  notes         text,
  source        text,                       -- e.g. 'manual', 'apollo', 'import'
  source_meta   jsonb default '{}'::jsonb,

  stage         text not null default 'discovered',
  priority      int  not null default 0,    -- 0..3, manual prio flag
  score         int  not null default 0,    -- computed later

  next_follow_up_at  timestamptz,           -- null = no follow-up scheduled
  last_contact_at    timestamptz,
  last_reply_at      timestamptz,

  archived_at        timestamptz
);
create index if not exists people_user_stage_idx on public.people(user_id, stage);
create index if not exists people_user_followup_idx on public.people(user_id, next_follow_up_at);
create index if not exists people_user_name_idx on public.people(user_id, full_name);

-- ============================================================
-- interactions  (timeline per person)
-- ============================================================
create table if not exists public.interactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  person_id   uuid not null references public.people(id) on delete cascade,
  created_at  timestamptz not null default now(),
  occurred_at timestamptz not null default now(),

  kind        text not null,                -- 'note' | 'outreach_sent' | 'reply_received' | 'call' | 'meeting' | 'stage_change'
  channel     text,                         -- 'email' | 'linkedin' | 'whatsapp' | 'irl' | 'phone' | null
  direction   text,                         -- 'out' | 'in' | null
  subject     text,
  body        text,
  template_id uuid,
  meta        jsonb default '{}'::jsonb
);
create index if not exists interactions_person_time_idx on public.interactions(person_id, occurred_at desc);
create index if not exists interactions_user_time_idx on public.interactions(user_id, occurred_at desc);

-- ============================================================
-- templates
-- ============================================================
create table if not exists public.templates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  name        text not null,
  channel     text not null default 'email', -- 'email' | 'linkedin' | 'whatsapp'
  subject     text,
  body        text not null,                 -- uses {{firstName}}, {{company}}, {{role}}, {{hook}}, {{customA}}, {{customB}}
  tags        text[] default '{}',
  archived    boolean not null default false
);
create index if not exists templates_user_idx on public.templates(user_id);

-- ============================================================
-- tasks  (follow-up reminders, manual + auto-generated)
-- ============================================================
create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  person_id   uuid references public.people(id) on delete cascade,
  created_at  timestamptz not null default now(),

  due_at      timestamptz not null,
  title       text not null,
  reason      text,                          -- why this task exists
  auto        boolean not null default false,
  status      text not null default 'open',  -- 'open' | 'done' | 'snoozed' | 'dismissed'
  completed_at timestamptz,

  snoozed_until timestamptz
);
create index if not exists tasks_user_due_idx on public.tasks(user_id, status, due_at);
create index if not exists tasks_person_idx on public.tasks(person_id);

-- ============================================================
-- updated_at trigger
-- ============================================================
create or replace function public.set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

drop trigger if exists people_updated on public.people;
create trigger people_updated before update on public.people
  for each row execute function public.set_updated_at();

drop trigger if exists templates_updated on public.templates;
create trigger templates_updated before update on public.templates
  for each row execute function public.set_updated_at();

-- ============================================================
-- Row-Level Security
-- ============================================================
alter table public.people       enable row level security;
alter table public.interactions enable row level security;
alter table public.templates    enable row level security;
alter table public.tasks        enable row level security;

-- people
drop policy if exists "people self"       on public.people;
create policy "people self" on public.people
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- interactions
drop policy if exists "interactions self" on public.interactions;
create policy "interactions self" on public.interactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- templates
drop policy if exists "templates self"    on public.templates;
create policy "templates self" on public.templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- tasks
drop policy if exists "tasks self"        on public.tasks;
create policy "tasks self" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
