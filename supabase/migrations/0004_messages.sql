-- ===========================================================================
-- FREQUENCIA — dedicatorias y mensajes de oyentes
-- Proyecto Supabase: llhtwmbtpuzjuzijufnl (Bakend de sideprojects)
--
-- Ejecuta este archivo DESPUÉS de 0001_init.sql, 0002_hardening.sql y
-- 0003_submissions.sql. Es idempotente.
-- ===========================================================================

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text check (name is null or char_length(name) <= 60),
  message text not null check (char_length(message) between 5 and 500),
  status text not null default 'pending'
    check (status in ('pending', 'read', 'archived')),
  source text check (source is null or char_length(source) <= 60),
  ip text
);

create index if not exists messages_status_idx
  on public.messages (status, created_at desc);

create index if not exists messages_created_idx
  on public.messages (created_at desc);

-- Solo el servidor (service_role) toca los mensajes. El público los crea
-- mediante POST /api/messages, con rate limit y honeypot.
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, insert, update, delete on public.messages to service_role;
