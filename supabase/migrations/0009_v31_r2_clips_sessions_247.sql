-- =============================================================================
-- Migración 0009 (v3.1.0): Pool de clips reciclables en Cloudflare R2 (TTL 30d / 24h
-- y cuota estricta de 3 GB), programación 24/7 continua y control anti sesiones fantasma.
--
-- Seguridad:
-- - `public.voice_clip_pool` opera con RLS habilitado y política explícita fail-closed
--   (solo `service_role` lee/escribe/depura clips).
-- - Idempotente para ejecutarse de forma segura en despliegues nuevos o existentes.
-- =============================================================================

-- 1. Pool de clips de voz y guiones reciclables (Cloudflare R2 + respaldo)
create table if not exists public.voice_clip_pool (
  id uuid primary key default gen_random_uuid(),
  r2_key text not null unique,
  public_url text not null,
  storage_backend text not null default 'r2' check (storage_backend in ('r2', 'supabase', 'local')),
  clip_kind text not null check (clip_kind in ('reusable', 'news', 'transition', 'curtain')),
  locutor_id text not null,
  secondary_locutor_id text,
  script_text text not null,
  script_hash text not null,
  ambient_effect text,
  duration_sec double precision not null default 0,
  bytes bigint not null default 0 check (bytes >= 0),
  play_count integer not null default 0,
  last_played_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists voice_clip_pool_lookup_idx
  on public.voice_clip_pool (clip_kind, locutor_id, expires_at desc);

create index if not exists voice_clip_pool_expires_idx
  on public.voice_clip_pool (expires_at asc);

create index if not exists voice_clip_pool_eviction_idx
  on public.voice_clip_pool (last_played_at asc nulls first, created_at asc);

alter table public.voice_clip_pool enable row level security;

drop policy if exists voice_clip_pool_deny_public_access on public.voice_clip_pool;
create policy voice_clip_pool_deny_public_access
  on public.voice_clip_pool
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- 2. Índice para verificación ultrarrápida de sesiones activas (anti sesiones fantasma)
create index if not exists listening_sessions_active_heartbeat_idx
  on public.listening_sessions (last_heartbeat desc, state);

-- 3. Bloques exactos 24/7 de 6 horas continuas para los 4 locutores residentes
update public.locutores set block_hours = '06:00 - 12:00' where id = 'sari';
update public.locutores set block_hours = '12:00 - 18:00' where id = 'bry';
update public.locutores set block_hours = '18:00 - 00:00' where id = 'jai';
update public.locutores set block_hours = '00:00 - 06:00' where id = 'xander';

-- 4. Limpieza periódica de sesiones fantasma (> 5 minutos sin latido)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('cleanup-v31-ghost-sessions');
    perform cron.schedule(
      'cleanup-v31-ghost-sessions',
      '*/10 * * * *',
      $cron$
        delete from public.listening_sessions
        where last_heartbeat < now() - interval '5 minutes'
           or state = 'ended';
      $cron$
    );
  end if;
exception when others then
  null;
end $$;
