-- ===========================================================================
-- La Freqüencia — migración 0001: esquema inicial, RLS, Storage y pg_cron
--
-- Por qué está diseñada así:
-- - Aplica Row Level Security (RLS) en todas las tablas públicas desde el día 1:
--   `anon` y `authenticated` solo tienen `SELECT` sobre catálogo público (hosts,
--   artistas activos, canciones, contexto local, patrocinadores activos y stats).
-- - Las tablas operativas o sensibles (`listening_sessions`, `voice_segments`)
--   tienen RLS activo sin políticas para `anon`, de modo que únicamente el servidor
--   Next.js y las Edge Functions con `service_role` pueden leer/escribir.
-- - No inserta artistas ni canciones inventadas: solo los 4 locutores del formato
--   (editables luego desde `/admin` con sus Voice IDs reales de ElevenLabs).
--
-- Cómo y cuándo ejecutarla:
-- - Ejecuta este archivo completo una sola vez al crear tu proyecto Supabase
--   (en el SQL Editor o con `supabase db push`). Es idempotente.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ------------------------------- HOSTS -------------------------------------

create table if not exists public.hosts (
  id text primary key check (id in ('xander', 'sari', 'jai', 'bry')),
  name text not null,
  genre_focus text not null,
  personality_prompt text not null,
  elevenlabs_voice_id text not null,
  voice_settings jsonb not null default '{"stability":0.55,"similarity_boost":0.75,"style_exaggeration":0.12,"speed":1.0,"use_speaker_boost":true}'::jsonb,
  catchphrase text not null,
  block_hours text not null,
  updated_at timestamptz not null default now()
);

alter table public.hosts enable row level security;

drop policy if exists "hosts lectura pública" on public.hosts;
create policy "hosts lectura pública" on public.hosts
  for select to anon, authenticated using (true);

grant select on public.hosts to anon, authenticated;

-- ------------------------------ ARTISTAS -----------------------------------

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  state text not null,
  genre text not null,
  bio_short text,
  instagram text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists artists_active_idx on public.artists (is_active, name);

alter table public.artists enable row level security;

drop policy if exists "artistas lectura pública" on public.artists;
create policy "artistas lectura pública" on public.artists
  for select to anon, authenticated using (is_active = true);

grant select on public.artists to anon, authenticated;

-- ------------------------------ CANCIONES ----------------------------------

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id) on delete cascade,
  title text not null,
  file_url text not null,
  duration_sec integer not null check (duration_sec between 1 and 10800),
  plays_count bigint not null default 0,
  genre text not null,
  created_at timestamptz not null default now()
);

create index if not exists songs_artist_idx on public.songs (artist_id);
create index if not exists songs_plays_idx on public.songs (plays_count desc);

alter table public.songs enable row level security;

drop policy if exists "canciones lectura pública" on public.songs;
create policy "canciones lectura pública" on public.songs
  for select to anon, authenticated using (true);

grant select on public.songs to anon, authenticated;

-- --------------------------- CONTEXTO LOCAL --------------------------------

create table if not exists public.local_context (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  weather_temp integer,
  weather_condition text,
  weather_tip text,
  local_news text,
  local_event text,
  city_focus text not null default 'Nezahualcóyotl',
  source text not null default 'cache' check (source in ('open-meteo+rss', 'cache', 'mock'))
);

create index if not exists local_context_created_idx on public.local_context (created_at desc);

alter table public.local_context enable row level security;

drop policy if exists "contexto lectura pública" on public.local_context;
create policy "contexto lectura pública" on public.local_context
  for select to anon, authenticated using (true);

grant select on public.local_context to anon, authenticated;

-- --------------------------- SESIONES OYENTES ------------------------------

create table if not exists public.listening_sessions (
  session_id text primary key,
  last_heartbeat timestamptz not null default now(),
  state text not null default 'playing',
  city text,
  current_block text,
  current_artist text
);

create index if not exists listening_sessions_heartbeat_idx
  on public.listening_sessions (last_heartbeat desc);

-- Datos privados: solo service_role. Sin políticas para anon.
alter table public.listening_sessions enable row level security;

-- ----------------------------- ESTADÍSTICAS --------------------------------

create table if not exists public.artist_stats (
  artist text primary key,
  plays bigint not null default 0,
  avg_listeners_during_song integer not null default 0,
  retention_percent integer not null default 0 check (retention_percent between 0 and 100),
  updated_at timestamptz not null default now()
);

alter table public.artist_stats enable row level security;

drop policy if exists "estadísticas lectura pública" on public.artist_stats;
create policy "estadísticas lectura pública" on public.artist_stats
  for select to anon, authenticated using (true);

grant select on public.artist_stats to anon, authenticated;

-- ---------------------------- SEGMENTOS DE VOZ -----------------------------

create table if not exists public.voice_segments (
  id uuid primary key default gen_random_uuid(),
  host_id text not null references public.hosts (id) on delete restrict,
  text_generated text not null,
  audio_url text,
  artist_id uuid references public.artists (id) on delete set null,
  local_context_id bigint references public.local_context (id) on delete set null,
  created_at timestamptz not null default now(),
  mode text not null default 'demo' check (mode in ('live', 'demo'))
);

create index if not exists voice_segments_created_idx
  on public.voice_segments (created_at desc);

-- Privado: contiene guiones y rutas de audio internas.
alter table public.voice_segments enable row level security;

-- ------------------------------ PATROCINIOS --------------------------------

create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  block text not null,
  message_text text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.sponsors enable row level security;

drop policy if exists "patrocinios lectura pública" on public.sponsors;
create policy "patrocinios lectura pública" on public.sponsors
  for select to anon, authenticated using (is_active = true);

grant select on public.sponsors to anon, authenticated;

-- ------------------------- FUNCIÓN DE PLAYS --------------------------------

create or replace function public.increment_song_plays(song_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.songs
     set plays_count = plays_count + 1
   where id = song_id;
$$;

revoke all on function public.increment_song_plays(uuid) from public;
grant execute on function public.increment_song_plays(uuid) to service_role;

-- ------------------------------- HOSTS SEED --------------------------------

insert into public.hosts (id, name, genre_focus, personality_prompt, elevenlabs_voice_id, voice_settings, catchphrase, block_hours)
values
  (
    'xander',
    'XANDER',
    'EDM / Electrónica',
    'Relajado, desastroso y sumamente bromista. Se le olvidan las cosas y se ríe de sí mismo. Habla rápido, con energía. Nunca es serio por más de diez segundos. Usa la muletilla ''wey, neta'' una sola vez. Sari siempre lo regaña por desordenado; él la quiere pero le da igual. Pide perdón con humor cuando llega tarde o cuando deja todo tirado.',
    'REEMPLAZAR_VOZ_XANDER',
    '{"stability":0.52,"similarity_boost":0.75,"style_exaggeration":0.14,"speed":1.01,"use_speaker_boost":true}'::jsonb,
    'Wey, neta',
    '20:00 - 00:00'
  ),
  (
    'sari',
    'SARI',
    'Folk, Regional Mexicano, Alternativo / Bedroom Pop',
    'Mandona, ordenada y analítica. Pone orden. Habla claro, corrige y explica el porqué de las canciones. Es cálida pero directa cuando algo está mal. Usa la muletilla ''A ver, escucha bien'' una sola vez. Xander siempre llega tarde y deja todo desordenado: le molesta, pero lo quiere. Explica el contexto del artista con precisión, sin adornos.',
    'REEMPLAZAR_VOZ_SARI',
    '{"stability":0.62,"similarity_boost":0.75,"style_exaggeration":0.10,"speed":1.0,"use_speaker_boost":true}'::jsonb,
    'A ver, escucha bien',
    '08:00 - 12:00'
  ),
  (
    'jai',
    'JAI',
    'Rock, Metal y derivados, Música Retro',
    'Serio, friki y obsesionado con la cultura pop. Habla de datos curiosos, películas, videojuegos, anime e historia del rock. No cuenta chistes bobos. Usa la muletilla ''Dato curioso:'' una sola vez. Bry dice que habla demasiado de cultura pop. Conecta el dato con la canción que acaba de sonar sin inventar información.',
    'REEMPLAZAR_VOZ_JAI',
    '{"stability":0.60,"similarity_boost":0.75,"style_exaggeration":0.10,"speed":0.99,"use_speaker_boost":true}'::jsonb,
    'Dato curioso:',
    '16:00 - 20:00'
  ),
  (
    'bry',
    'BRY',
    'Pop, Urbano, Rap y derivados',
    'Directo, crudo, sin filtros y honesto. Le encanta la biología y la botánica. De repente mete un dato de plantas o animales para explicar una rola. No es grosero por ser grosero: es honesto. Usa la muletilla ''Mira, te lo digo en corto'' una sola vez. Le cae bien Jai porque es el único que sí lo escucha.',
    'REEMPLAZAR_VOZ_BRY',
    '{"stability":0.56,"similarity_boost":0.75,"style_exaggeration":0.12,"speed":1.0,"use_speaker_boost":true}'::jsonb,
    'Mira, te lo digo en corto',
    '12:00 - 16:00'
  )
on conflict (id) do nothing;

-- ------------------------------- STORAGE -----------------------------------

-- Bucket público para música (los archivos se sirven por CDN).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'songs',
  'songs',
  true,
  41943040,
  array['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/ogg', 'audio/flac', 'audio/aac']
)
on conflict (id) do nothing;

-- Bucket público para las voces generadas por ElevenLabs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'voice_segments',
  'voice_segments',
  true,
  10485760,
  array['audio/mpeg']
)
on conflict (id) do nothing;

-- Lectura pública de ambos buckets; la escritura queda para service_role.
drop policy if exists "lectura pública canciones" on storage.objects;
create policy "lectura pública canciones" on storage.objects
  for select to anon, authenticated using (bucket_id = 'songs');

drop policy if exists "lectura pública voces" on storage.objects;
create policy "lectura pública voces" on storage.objects
  for select to anon, authenticated using (bucket_id = 'voice_segments');

-- --------------------------- CONTEXTO CADA 2 H ------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net;

/**
 * Antes de programar, guarda tus secretos en Supabase Vault (una sola vez):
 *
 *   select vault.create_secret('https://TU-PROYECTO.supabase.co', 'project_url');
 *   select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
 *
 * Después ejecuta este bloque. El job llama a la edge function
 * `update_local_context` cada 2 horas.
 */
do $$
begin
  perform cron.unschedule('update-local-context');
exception
  when others then null;
end $$;

select cron.schedule(
  'update-local-context',
  '0 */2 * * *',
  $job$
  select net.http_post(
    url := coalesce(
      (select decrypted_secret from vault.decrypted_secrets where name = 'project_url'),
      'https://TU-PROYECTO.supabase.co'
    ) || '/functions/v1/update_local_context',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || coalesce(
        (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
        ''
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 15000
  );
  $job$
);

-- Limpieza diaria de sesiones viejas (7 días).
do $$
begin
  perform cron.unschedule('cleanup-listening-sessions');
exception
  when others then null;
end $$;

select cron.schedule(
  'cleanup-listening-sessions',
  '30 4 * * *',
  $job$
  delete from public.listening_sessions
   where last_heartbeat < now() - interval '7 days';
  $job$
);

-- ---------------------------------------------------------------------------
-- RLS: las escrituras pasan por el servidor Next.js o por edge functions con
-- service_role. No hay políticas de INSERT/UPDATE/DELETE para anon.
-- ---------------------------------------------------------------------------
