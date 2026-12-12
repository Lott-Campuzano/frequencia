-- ===========================================================================
-- La Freqüencia — migración 0002: endurecimiento, auditoría y métricas reales
--
-- Por qué existe:
-- - Crea `admin_audit` (trazabilidad sin guardar contraseñas ni tokens) privada
--   para `service_role` con retención automática de 90 días vía `pg_cron`.
-- - Mueve el recálculo de `artist_stats` a Postgres (`refresh_artist_stats()`)
--   con `SECURITY DEFINER` + `set search_path = public` para evitar consultas N+1
--   desde Next.js y revocar ejecución a `anon`/`authenticated`.
-- - Alinea límites de tamaño y MIME permitidos en los buckets de Storage.
--
-- Cuándo ejecutarla:
-- - Después de `0001_init.sql`. Es 100% idempotente.
-- ===========================================================================

-- --------------------------- AUDITORÍA ADMIN -------------------------------

-- Registro de acciones del panel. Nunca guarda contraseñas ni tokens.
create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  action text not null check (char_length(action) between 1 and 40),
  entity text not null check (char_length(entity) between 1 and 40),
  entity_id text,
  detail text,
  ip text
);

create index if not exists admin_audit_created_idx
  on public.admin_audit (created_at desc);

-- Solo el servidor (service_role) escribe o lee la auditoría.
alter table public.admin_audit enable row level security;
revoke all on public.admin_audit from anon, authenticated;
grant select, insert on public.admin_audit to service_role;

-- ---------------------- AGREGACIÓN DE MÉTRICAS -----------------------------

/**
 * Recalcula artist_stats sin N+1 desde Next.js.
 *
 * - plays: suma real de plays_count de todas las canciones del artista.
 * - avg_listeners_during_song: oyentes distintos vistos con ese artista en
 *   las últimas 24 h (aproximación honesta, no un número inventado).
 * - retention_percent: porcentaje de corazones/snapshots en estado "playing"
 *   durante las últimas 24 h, acotado a 0–100.
 */
create or replace function public.refresh_artist_stats()
returns void
language sql
security definer
set search_path = public
as $$
  with song_plays as (
    select artist_id, coalesce(sum(plays_count), 0)::bigint as plays
    from public.songs
    group by artist_id
  ),
  listener_counts as (
    select
      current_artist as artist_name,
      count(*)::bigint as snapshots,
      count(*) filter (where state = 'playing')::bigint as playing,
      count(distinct session_id)::bigint as listeners
    from public.listening_sessions
    where last_heartbeat > now() - interval '24 hours'
      and current_artist is not null
    group by current_artist
  )
  insert into public.artist_stats
    (artist, plays, avg_listeners_during_song, retention_percent, updated_at)
  select
    a.name,
    coalesce(sp.plays, 0),
    coalesce(lc.listeners, 0)::integer,
    case
      when coalesce(lc.snapshots, 0) = 0 then 0
      else least(100, greatest(0, round(100.0 * lc.playing / lc.snapshots)))::integer
    end,
    now()
  from public.artists a
  left join song_plays sp on sp.artist_id = a.id
  left join listener_counts lc on lc.artist_name = a.name
  on conflict (artist) do update set
    plays = excluded.plays,
    avg_listeners_during_song = excluded.avg_listeners_during_song,
    retention_percent = excluded.retention_percent,
    updated_at = excluded.updated_at;

  -- Limpia filas de artistas renombrados o eliminados.
  delete from public.artist_stats st
  where not exists (
    select 1 from public.artists a where a.name = st.artist
  );
$$;

revoke all on function public.refresh_artist_stats() from public, anon, authenticated;
grant execute on function public.refresh_artist_stats() to service_role;

-- Primera pasada para que /artistas no arranque en cero.
select public.refresh_artist_stats();

-- ------------------------- ENDURECER PLAYS --------------------------------

-- La función ya era security definer; recalca que nadie más la ejecuta.
revoke all on function public.increment_song_plays(uuid) from public, anon, authenticated;
grant execute on function public.increment_song_plays(uuid) to service_role;

-- --------------------------- LIMPIEZAS -------------------------------------

do $$
begin
  perform cron.unschedule('refresh-artist-stats');
exception
  when others then null;
end $$;

select cron.schedule(
  'refresh-artist-stats',
  '*/15 * * * *',
  $job$ select public.refresh_artist_stats(); $job$
);

do $$
begin
  perform cron.unschedule('cleanup-admin-audit');
exception
  when others then null;
end $$;

select cron.schedule(
  'cleanup-admin-audit',
  '15 4 * * *',
  $job$ delete from public.admin_audit where created_at < now() - interval '90 days'; $job$
);

-- --------------------------- LÍMITES DE STORAGE ----------------------------

-- Alinea los buckets con la validación de contenido del servidor.
update storage.buckets
   set file_size_limit = 41943040,
       allowed_mime_types = array[
         'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4',
         'audio/x-m4a', 'audio/ogg', 'audio/flac', 'audio/aac'
       ]
 where id = 'songs';

update storage.buckets
   set file_size_limit = 10485760,
       allowed_mime_types = array['audio/mpeg']
 where id = 'voice_segments';

-- ---------------------------------------------------------------------------
-- RLS: admin_audit es privado. artists/songs/sponsors/hosts/context siguen con
-- lectura pública; toda escritura pasa por el servidor con service_role.
-- ---------------------------------------------------------------------------
