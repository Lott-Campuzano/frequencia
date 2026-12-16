# Supabase — Esquema SQL y Edge Functions

Aquí vive toda la infraestructura de base de datos, Storage, Row Level Security (RLS), `pg_cron` y Edge Functions de **La Freqüencia**. Cualquier persona que haga *fork* o despliegue su propia instancia puede levantar exactamente el mismo backend ejecutando estas migraciones en orden dentro de su propio proyecto de Supabase.

## Migraciones SQL (ejecutar en orden)

Todos los archivos son **idempotentes** (usan `if not exists` y bloques seguros para poder volver a correrse sin perder datos ni duplicar políticas):

1. [`migrations/0001_init.sql`](migrations/0001_init.sql) — tablas base (`hosts`, `artists`, `songs`, `local_context`, `listening_sessions`, `artist_stats`, `voice_segments`, `sponsors`), seed de los 4 locutores, buckets `songs` y `voice_segments`, RPC `increment_song_plays` y jobs `pg_cron`.
2. [`migrations/0002_hardening.sql`](migrations/0002_hardening.sql) — tabla `admin_audit`, función `refresh_artist_stats()`, endurecimiento de permisos `SECURITY DEFINER`, límites de buckets y limpiezas programadas.
3. [`migrations/0003_submissions.sql`](migrations/0003_submissions.sql) — tabla `submissions` para los formularios `/participa` y `/patrocinios` + retención automática de 24 meses.
4. [`migrations/0004_messages.sql`](migrations/0004_messages.sql) — tabla `messages` para las dedicatorias enviadas desde la portada.
5. [`migrations/0005_covers_and_photos.sql`](migrations/0005_covers_and_photos.sql) — columnas `songs.cover_url` y `hosts.photo_url`, bucket público `media` (JPG/PNG/WebP hasta 5 MB), default `San José Tenería` y revocación explícita de `anon`/`authenticated` en `refresh_artist_stats()`.
6. [`migrations/0006_talent_submissions.sql`](migrations/0006_talent_submissions.sql) — amplía `submissions.kind` para recibir postulaciones de colaboradores (`'talent'`) desde `/anuncios`.
7. [`migrations/0007_host_topics.sql`](migrations/0007_host_topics.sql) — tabla histórica de temas por locutor + rotación sin repetir y limpieza automática.
8. [`migrations/0008_v3_locutores_security_rewind.sql`](migrations/0008_v3_locutores_security_rewind.sql) — unificación de esquema `locutores` y `locutor_topics` (con historias completas de los 4 fundadores y soporte para locutores temporales/permanentes), `announcements`, `moderation_terms`, `moderation_logs`, `rewind_events`, `media_security_logs`, `media_ingest_jobs`, `ip_rate_limits`, `emergency_state`, columnas de streaming OPUS/HLS/WebP en `songs`, buckets (`locutores`, `audio_public`, `covers_public`, `masters_private`, `quarantine_private`) y políticas RLS estrictas en todas las tablas privadas.

## Edge Functions (`functions/`)

- `get_now_playing` — lectura pública del bloque, canción y locutor actual.
- `get_queue` — lectura pública de la cola de 3 bloques.
- `update_local_context` — actualiza clima (Open-Meteo) y noticia local (Google News RSS) cada 2 horas.
- `generate_locutor_segment` — genera guion + voz TTS y guarda en `voice_segments`.
- `moderate-content` — bot de moderación automática de dedicatorias y anuncios de negocios (gestionado de forma segura en Supabase).

Guía completa de despliegue y secretos de Vault en [`../docs/SUPABASE-SETUP.md`](../docs/SUPABASE-SETUP.md).
