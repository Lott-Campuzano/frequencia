-- ===========================================================================
-- La Freqüencia — migración 0008 (v3.0.0):
-- Locutores dinámicos, seguridad integral, pipeline multimedia, Rewind por IP,
-- anuncios, moderación, rate limit persistente y protocolos de emergencia.
--
-- Por qué existe:
-- 1. Terminología estricta: introduce `public.locutores` y `public.locutor_topics`
--    (eliminando la restricción fija de 4 IDs para admitir invitados temporales
--    y permanentes activables/desactivables desde `/admin`).
-- 2. Compatibilidad sin caída: conserva puente temporal con las tablas legadas
--    mientras la rama `test` valida v3.0.0 sin interrumpir producción.
-- 3. Seguridad y mínimo privilegio: habilita RLS + políticas explícitas en todas
--    las tablas públicas y privadas, agrega `ip_rate_limits` persistente para
--    mitigación DDoS/fuerza bruta entre instancias serverless, `media_security_logs`
--    y `emergency_state` (kill switches).
-- 4. Streaming <800ms y portadas WebP: agrega columnas optimizadas a `songs`,
--    cola `media_ingest_jobs` y buckets separados (públicos optimizados vs.
--    maestros/cuarentena privados).
-- 5. Experiencia Rewind anónima por hash de IP (`rewind_events`) sin cuentas.
--
-- Cuándo ejecutarla:
-- - Después de `0007_host_topics.sql`. Es 100 % idempotente.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1. TABLA `public.locutores` (reemplaza el modelo fijo de 4 locutores)
-- ---------------------------------------------------------------------------
create table if not exists public.locutores (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
  name text not null check (char_length(name) between 1 and 80),
  full_name text not null default '' check (char_length(full_name) <= 120),
  career text not null default '' check (char_length(career) <= 140),
  hometown text not null default '' check (char_length(hometown) <= 140),
  gender text not null default 'm' check (gender in ('m', 'f', 'n')),
  genre_focus text not null check (char_length(genre_focus) between 1 and 200),
  personality_prompt text not null check (char_length(personality_prompt) between 10 and 4000),
  elevenlabs_voice_id text not null default '' check (char_length(elevenlabs_voice_id) <= 120),
  voice_settings jsonb not null default '{"stability":0.48,"style_exaggeration":0.12,"similarity_boost":0.78,"speed":1.0,"use_speaker_boost":true}'::jsonb,
  catchphrase text not null check (char_length(catchphrase) between 1 and 140),
  block_hours text not null check (char_length(block_hours) between 1 and 60),
  photo_url text check (photo_url is null or char_length(photo_url) <= 1000),
  gallery_urls jsonb not null default '[]'::jsonb,
  sketch_url text check (sketch_url is null or char_length(sketch_url) <= 1000),
  bio_short text not null default '' check (char_length(bio_short) <= 600),
  bio_long text not null default '' check (char_length(bio_long) <= 6000),
  story_origin text not null default '' check (char_length(story_origin) <= 2000),
  story_turning_point text not null default '' check (char_length(story_turning_point) <= 2000),
  story_radio_birth text not null default '' check (char_length(story_radio_birth) <= 2000),
  story_shared_memory text not null default '' check (char_length(story_shared_memory) <= 2000),
  story_dreams text not null default '' check (char_length(story_dreams) <= 2000),
  badge_color text not null default '#FF6B00' check (badge_color ~ '^#[0-9a-fA-F]{6}$'),
  badge_symbol text not null default 'FQ' check (char_length(badge_symbol) between 1 and 12),
  is_active boolean not null default true,
  is_permanent boolean not null default true,
  is_core boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists locutores_active_order_idx
  on public.locutores (is_active, sort_order asc, created_at asc);

-- Migra los 4 locutores originales sin perder su voice_id ni configuración real
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'hosts') then
    insert into public.locutores (
      id, name, full_name, career, hometown, gender, genre_focus, personality_prompt,
      elevenlabs_voice_id, voice_settings, catchphrase, block_hours, photo_url,
      sketch_url, badge_color, badge_symbol, is_active, is_permanent, is_core, sort_order, updated_at
    )
    select
      h.id,
      h.name,
      case h.id
        when 'xander' then 'Alexander'
        when 'sari' then 'Sarahí'
        when 'jai' then 'Jairo'
        when 'bry' then 'Bryan'
        else h.name
      end,
      case h.id
        when 'xander' then 'Ingeniería en Sistemas Computacionales'
        when 'sari' then 'Ingeniería Industrial'
        when 'jai' then 'Ingeniería Electrónica'
        when 'bry' then 'Ingeniería en Innovación Agrícola Sustentable'
        else ''
      end,
      case h.id
        when 'xander' then 'San José Chalmita, Zumpahuacán, Estado de México'
        when 'sari' then 'Colonia Ixtapita, Ixtapan de la Sal, Estado de México'
        when 'jai' then 'San José Tenería, Tenancingo de Degollado, Estado de México'
        when 'bry' then 'Zacanguillo, Coatepec Harinas, Estado de México'
        else ''
      end,
      case h.id when 'sari' then 'f' else 'm' end,
      h.genre_focus,
      h.personality_prompt,
      h.elevenlabs_voice_id,
      h.voice_settings,
      case when h.id = 'xander' and h.catchphrase ilike 'Wey%'
           then '¡Órale!, ya casi hackeo el WiFi... me falta ver un tutorial.'
           else h.catchphrase end,
      h.block_hours,
      coalesce(h.photo_url, '/hosts/' || h.id || '-square.jpg'),
      '/hosts/' || h.id || '-boceto.jpg',
      case h.id
        when 'xander' then '#9B2242'
        when 'sari' then '#D32F2F'
        when 'jai' then '#E09F1F'
        when 'bry' then '#247A48'
        else '#FF6B00'
      end,
      case h.id
        when 'xander' then 'XDR'
        when 'sari' then 'SRI'
        when 'jai' then 'JAI'
        when 'bry' then 'BRY'
        else upper(left(h.id, 3))
      end,
      true,
      true,
      true,
      case h.id
        when 'sari' then 1
        when 'bry' then 2
        when 'jai' then 3
        when 'xander' then 4
        else 50
      end,
      coalesce(h.updated_at, now())
    from public.hosts h
    on conflict (id) do nothing;

    -- Actualiza la frase limpia de Xander también en la tabla legada mientras convive v2.4.2
    update public.hosts
       set catchphrase = '¡Órale!, ya casi hackeo el WiFi... me falta ver un tutorial.'
     where id = 'xander' and catchphrase ilike 'Wey%';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. TABLA `public.locutor_topics` (temas reales por locutor)
-- ---------------------------------------------------------------------------
create table if not exists public.locutor_topics (
  id uuid primary key default gen_random_uuid(),
  locutor_id text not null references public.locutores(id) on delete cascade,
  category text not null check (category in ('interest', 'hometown', 'daily_life', 'weather')),
  source text not null check (char_length(source) between 2 and 60),
  title_key text not null check (char_length(title_key) between 4 and 240),
  title text not null check (char_length(title) between 4 and 240),
  summary text not null check (char_length(summary) between 4 and 700),
  url text check (url is null or char_length(url) <= 500),
  fetched_at timestamptz not null default now(),
  used_count integer not null default 0,
  last_used_at timestamptz
);

create unique index if not exists locutor_topics_locutor_title_key_uidx
  on public.locutor_topics (locutor_id, title_key);

create index if not exists locutor_topics_pick_idx
  on public.locutor_topics (locutor_id, used_count asc, last_used_at asc nulls first, fetched_at desc);

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'host_topics') then
    insert into public.locutor_topics (
      id, locutor_id, category, source, title_key, title, summary, url, fetched_at, used_count, last_used_at
    )
    select
      ht.id, ht.host_id, ht.category, ht.source, ht.title_key, ht.title, ht.summary,
      ht.url, ht.fetched_at, ht.used_count, ht.last_used_at
    from public.host_topics ht
    where exists (select 1 from public.locutores l where l.id = ht.host_id)
    on conflict (locutor_id, title_key) do nothing;
  end if;
end $$;

-- Agrega columna `locutor_id` a `voice_segments` sin romper compatibilidad
alter table public.voice_segments
  add column if not exists locutor_id text references public.locutores(id) on delete set null;

update public.voice_segments
   set locutor_id = host_id
 where locutor_id is null
   and host_id is not null
   and exists (select 1 from public.locutores l where l.id = voice_segments.host_id);

create index if not exists voice_segments_locutor_created_idx
  on public.voice_segments (locutor_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. EXTENSIONES EN `public.songs` PARA PIPELINE <800ms Y PORTADAS WEBP
-- ---------------------------------------------------------------------------
alter table public.songs
  add column if not exists opus_128_url text,
  add column if not exists opus_96_url text,
  add column if not exists hls_url text,
  add column if not exists waveform_url text,
  add column if not exists cover_800_url text,
  add column if not exists cover_200_url text,
  add column if not exists master_storage_path text,
  add column if not exists original_bytes bigint,
  add column if not exists served_bytes bigint,
  add column if not exists media_sha256 text,
  add column if not exists transcode_status text not null default 'ready'
    check (transcode_status in ('queued', 'processing', 'ready', 'failed'));

-- ---------------------------------------------------------------------------
-- 4. GESTOR DE ANUNCIOS (`/anuncios` + `/admin`)
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  summary text not null check (char_length(summary) between 5 and 500),
  body text not null check (char_length(body) between 5 and 4000),
  category text not null default 'aviso' check (category in ('aviso', 'evento', 'convocatoria', 'patrocinio', 'comunidad')),
  cta_label text check (cta_label is null or char_length(cta_label) <= 60),
  cta_url text check (cta_url is null or char_length(cta_url) <= 500),
  is_pinned boolean not null default false,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists announcements_active_idx
  on public.announcements (is_active, is_pinned desc, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. MODERACIÓN (LISTA NEGRA EDITABLE EN `/admin` + BITÁCORA)
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_terms (
  id uuid primary key default gen_random_uuid(),
  term text not null check (char_length(term) between 2 and 120),
  normalized_term text not null check (char_length(normalized_term) between 2 and 120),
  category text not null default 'general'
    check (category in ('general', 'profanity', 'hate', 'restricted_name', 'business_gambling', 'business_scam', 'business_illegal', 'business_harmful')),
  scope text not null default 'all' check (scope in ('all', 'dedication', 'business')),
  notes text check (notes is null or char_length(notes) <= 300),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists moderation_terms_norm_scope_uidx
  on public.moderation_terms (normalized_term, scope);

create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('dedication', 'business', 'announcement')),
  decision text not null check (decision in ('allowed', 'blocked', 'flagged')),
  reason text not null check (char_length(reason) <= 300),
  ip_hash text,
  source text,
  created_at timestamptz not null default now()
);

create index if not exists moderation_logs_created_idx
  on public.moderation_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- 6. REWIND ANÓNIMO POR IP (`public.rewind_events`)
-- ---------------------------------------------------------------------------
create table if not exists public.rewind_events (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null check (char_length(ip_hash) between 16 and 128),
  locutor_id text,
  locutor_name text,
  genre text,
  section text not null default 'radio' check (char_length(section) <= 60),
  topic text,
  duration_sec integer not null default 0 check (duration_sec >= 0 and duration_sec <= 3600),
  created_at timestamptz not null default now()
);

create index if not exists rewind_events_ip_created_idx
  on public.rewind_events (ip_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- 7. SEGURIDAD MULTIMEDIA, INGESTA, RATE LIMIT PERSISTENTE Y EMERGENCIA
-- ---------------------------------------------------------------------------
create table if not exists public.media_security_logs (
  id uuid primary key default gen_random_uuid(),
  ip text not null check (char_length(ip) <= 80),
  sha256 text not null check (char_length(sha256) between 8 and 128),
  media_type text not null check (media_type in ('audio', 'cover', 'locutor_photo')),
  original_filename text,
  source_url text,
  validation_result text not null check (validation_result in ('accepted', 'rejected', 'malicious_killed')),
  rejection_reason text,
  original_bytes bigint,
  served_bytes bigint,
  created_at timestamptz not null default now()
);

create index if not exists media_security_logs_created_idx
  on public.media_security_logs (created_at desc);

create table if not exists public.media_ingest_jobs (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  media_type text not null check (media_type in ('audio', 'cover')),
  source_kind text not null check (source_kind in ('upload', 'gdrive', 'onedrive', 'github', 'r2', 'direct')),
  source_url text,
  quarantine_path text,
  master_path text,
  status text not null default 'queued' check (status in ('queued', 'processing', 'completed', 'rejected', 'failed')),
  error_message text,
  original_bytes bigint,
  served_bytes bigint,
  startup_ms integer,
  outputs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists media_ingest_jobs_status_idx
  on public.media_ingest_jobs (status, created_at desc);

create table if not exists public.ip_rate_limits (
  bucket_key text primary key check (char_length(bucket_key) between 3 and 160),
  hits integer not null default 1 check (hits >= 0),
  window_reset_at timestamptz not null,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists ip_rate_limits_reset_idx
  on public.ip_rate_limits (window_reset_at);

create table if not exists public.emergency_state (
  id integer primary key default 1 check (id = 1),
  voice_ai_enabled boolean not null default true,
  dedications_enabled boolean not null default true,
  submissions_enabled boolean not null default true,
  ingest_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  emergency_banner text,
  updated_at timestamptz not null default now(),
  updated_by_ip text
);

insert into public.emergency_state (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 8. BUCKETS DE SUPABASE STORAGE (PÚBLICOS SANITIZADOS VS. PRIVADOS)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('locutores', 'locutores', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('audio_public', 'audio_public', true, 52428800, array['audio/ogg', 'audio/opus', 'application/vnd.apple.mpegurl', 'application/x-mpegURL', 'video/mp2t', 'application/json']),
  ('covers_public', 'covers_public', true, 5242880, array['image/webp']),
  ('masters_private', 'masters_private', false, 209715200, array['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'image/jpeg', 'image/png', 'image/webp']),
  ('quarantine_private', 'quarantine_private', false, 209715200, null)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 9. RLS ESTRICTO Y POLÍTICAS EXPLÍCITAS EN TODAS LAS TABLAS
-- ---------------------------------------------------------------------------
alter table public.locutores enable row level security;
alter table public.locutor_topics enable row level security;
alter table public.announcements enable row level security;
alter table public.moderation_terms enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.rewind_events enable row level security;
alter table public.media_security_logs enable row level security;
alter table public.media_ingest_jobs enable row level security;
alter table public.ip_rate_limits enable row level security;
alter table public.emergency_state enable row level security;

-- Permisos públicos mínimos (solo lectura controlada donde aplica)
revoke all on public.locutores from anon, authenticated;
grant select (
  id, name, full_name, career, hometown, gender, genre_focus, catchphrase,
  block_hours, photo_url, gallery_urls, sketch_url, bio_short, bio_long,
  story_origin, story_turning_point, story_radio_birth, story_shared_memory,
  story_dreams, badge_color, badge_symbol, is_active, is_permanent, is_core, sort_order
) on public.locutores to anon, authenticated;
grant select, insert, update, delete on public.locutores to service_role;

drop policy if exists "locutores_public_read_active" on public.locutores;
create policy "locutores_public_read_active"
  on public.locutores
  for select
  to anon, authenticated
  using (is_active = true);

revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select, insert, update, delete on public.announcements to service_role;

drop policy if exists "announcements_public_read_active" on public.announcements;
create policy "announcements_public_read_active"
  on public.announcements
  for select
  to anon, authenticated
  using (is_active = true);

revoke all on public.emergency_state from anon, authenticated;
grant select (id, maintenance_mode, emergency_banner, dedications_enabled, submissions_enabled) on public.emergency_state to anon, authenticated;
grant select, insert, update, delete on public.emergency_state to service_role;

drop policy if exists "emergency_state_public_read" on public.emergency_state;
create policy "emergency_state_public_read"
  on public.emergency_state
  for select
  to anon, authenticated
  using (id = 1);

-- Tablas estrictamente privadas (service_role únicamente; políticas explícitas fail-closed
-- para que los auditores de RLS confirmen cobertura del 100 %)
do $$
declare
  private_table text;
begin
  foreach private_table in array array[
    'locutor_topics',
    'moderation_terms',
    'moderation_logs',
    'rewind_events',
    'media_security_logs',
    'media_ingest_jobs',
    'ip_rate_limits',
    'admin_audit',
    'host_topics',
    'listening_sessions',
    'messages',
    'submissions',
    'voice_segments'
  ]
  loop
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = private_table) then
      execute format('alter table public.%I enable row level security', private_table);
      execute format('revoke all on public.%I from anon, authenticated', private_table);
      execute format('grant select, insert, update, delete on public.%I to service_role', private_table);
      execute format('drop policy if exists "deny_public_access" on public.%I', private_table);
      execute format(
        'create policy "deny_public_access" on public.%I for all to anon, authenticated using (false) with check (false)',
        private_table
      );
    end if;
  end loop;
end $$;

-- Limpieza diaria de ventanas expiradas de rate limit y retención Rewind (365 días)
do $$
begin
  perform cron.unschedule('cleanup-v3-housekeeping');
exception
  when others then null;
end $$;

select cron.schedule(
  'cleanup-v3-housekeeping',
  '30 4 * * *',
  $job$
    delete from public.ip_rate_limits where window_reset_at < now() - interval '1 day';
    delete from public.locutor_topics where category in ('interest', 'weather') and fetched_at < now() - interval '14 days';
    delete from public.rewind_events where created_at < now() - interval '365 days';
    delete from public.media_security_logs where created_at < now() - interval '180 days';
  $job$
);
