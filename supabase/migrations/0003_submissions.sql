-- ===========================================================================
-- La Freqüencia — migración 0003: solicitudes públicas (artistas y patrocinios)
--
-- Por qué está diseñada así:
-- - Las solicitudes contienen datos de contacto (email/teléfono/IP), por lo que
--   la tabla queda 100% privada (`RLS` sin políticas para `anon`/`authenticated`).
-- - El público solo crea filas pasando por `POST /api/submissions` (que valida
--   esquema Zod, honeypot y rate limit antes de insertar con `service_role`).
-- - Un job diario (`cleanup-submissions`) elimina solicitudes cerradas con más
--   de 24 meses para cumplir con el aviso de privacidad (`/privacidad`).
--
-- Cuándo ejecutarla:
-- - Después de `0001_init.sql` y `0002_hardening.sql`. Es idempotente.
-- ===========================================================================

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('artist', 'sponsor')),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 160),
  phone text check (phone is null or char_length(phone) <= 40),
  city text check (city is null or char_length(city) <= 80),
  links text check (links is null or char_length(links) <= 300),
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'accepted', 'rejected')),
  source text check (source is null or char_length(source) <= 60),
  ip text
);

create index if not exists submissions_created_idx
  on public.submissions (created_at desc);

create index if not exists submissions_status_idx
  on public.submissions (status, created_at desc);

-- Solo el servidor (service_role) lee y escribe solicitudes.
-- El público las crea a través de POST /api/submissions, nunca directo a la DB.
alter table public.submissions enable row level security;
revoke all on public.submissions from anon, authenticated;
grant select, insert, update, delete on public.submissions to service_role;

-- --------------------------- RETENCIÓN -------------------------------------
-- El aviso de privacidad promete 24 meses desde el último contacto.
-- Borra las solicitudes cerradas (aceptadas/rechazadas) más viejas que eso.
do $$
begin
  perform cron.unschedule('cleanup-submissions');
exception
  when others then null;
end $$;

select cron.schedule(
  'cleanup-submissions',
  '30 4 * * *',
  $job$
    delete from public.submissions
    where created_at < now() - interval '24 months'
      and status in ('accepted', 'rejected');
  $job$
);
