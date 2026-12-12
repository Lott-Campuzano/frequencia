# Configurar Supabase para La Freqüencia

La Freqüencia arranca sin base de datos externa (usa `.data/db.json` en disco para que cualquiera pueda clonarla y probarla al instante), pero si quieres desplegar tu propia instancia en producción con historial persistente, Storage, tareas programadas (`pg_cron`), métricas compartidas y formularios reales, el backend vive en **Supabase**.

Esta guía sirve para levantar **tu propio proyecto de Supabase** desde cero.

---

## 1. Crear el proyecto y correr las 7 migraciones

1. Crea un proyecto gratuito en <https://supabase.com/dashboard>.
2. En **Project Settings → API**, anota dos valores (los necesitarás en `.env.local`, Docker o Vercel):
   - **Project URL:** `https://<PROJECT_REF>.supabase.co` → `SUPABASE_URL`.
   - **service_role / secret key:** → `SUPABASE_SERVICE_ROLE_KEY`. **Nunca** la pongas en una variable `NEXT_PUBLIC_*` ni la subas a Git.
   - *(Opcional)* **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`, solo si activas el conector de navegador ([`src/lib/supabase-browser.ts`](../src/lib/supabase-browser.ts)).
3. Abre el **SQL Editor** y ejecuta las 7 migraciones **en orden**:
   1. `supabase/migrations/0001_init.sql` — tablas base, semillas de locutores, buckets `songs` y `voice_segments`, RPC `increment_song_plays` y `pg_cron`.
   2. `supabase/migrations/0002_hardening.sql` — bitácora `admin_audit`, `refresh_artist_stats()` y endurecimiento de permisos `SECURITY DEFINER`.
   3. `supabase/migrations/0003_submissions.sql` — tabla `submissions` (`/participa` y `/patrocinios`) y retención automática de 24 meses.
   4. `supabase/migrations/0004_messages.sql` — buzón de dedicatorias (`messages`).
   5. `supabase/migrations/0005_covers_and_photos.sql` — `songs.cover_url`, `hosts.photo_url`, bucket `media` (JPG/PNG/WebP hasta 5 MB) y revocación de `anon`/`authenticated` en RPCs sensibles.
   6. `supabase/migrations/0006_talent_submissions.sql` — soporte `kind = 'talent'` en `submissions` para `/anuncios`.
   7. `supabase/migrations/0007_host_topics.sql` — tabla `host_topics` con temas reales por identidad y origen de cada locutor.

Todos los scripts son idempotentes: se pueden correr más de una vez sin romper datos.

Resumen de las **12 tablas con RLS activo**:

| Tabla | Para qué existe |
| --- | --- |
| `hosts` | Los 4 locutores, personalidad, Voice ID, `voice_settings` (5 parámetros JSONB) y `photo_url` |
| `artists` | Catálogo de artistas independientes (`bio_short` obligatoria para evitar datos inventados en cortes de voz) |
| `songs` | Catálogo de canciones, `file_url`, `cover_url`, `duration_sec` y `plays_count` |
| `local_context` | Clima y titular regional verificados (histórico) |
| `listening_sessions` | Heartbeats de oyentes activos (privado) |
| `artist_stats` | Plays, oyentes promedio y retención recalculados periódicamente |
| `voice_segments` | Historial de guiones y audios generados (privado) |
| `sponsors` | Patrocinios activos por bloque horario |
| `admin_audit` | Bitácora de cambios hechos desde `/admin` (`0002`) |
| `submissions` | Solicitudes de `/participa`, `/patrocinios` y `/anuncios` (`0003` + `0006`) |
| `messages` | Dedicatorias enviadas desde la portada (`0004`) |
| `host_topics` | Temas reales por identidad y lugar de origen de cada locutor (`0007`) |

Buckets públicos de Storage (**por qué se sube con `Buffer` desde el servidor:** en Node 22 + Vercel, pasar `Blob` al SDK de Storage provocaba fallos silenciosos; además así solo el servidor escribe y el navegador nunca tiene credenciales de escritura):
- `songs` — audios MP3/WAV/M4A/OGG/FLAC/AAC (hasta 40 MB).
- `voice_segments` — clips MP3 generados por ElevenLabs (hasta 10 MB).
- `media` — carátulas y retratos en JPG/PNG/WebP (hasta 5 MB; se rechaza SVG para prevenir XSS).

También quedan creadas las funciones RPC `increment_song_plays(uuid)` y `refresh_artist_stats()` (revocadas de `public`, `anon` y `authenticated`; solo `service_role` puede ejecutarlas) y los jobs de `pg_cron`.

---

## 2. Secretos de Vault para los jobs de `pg_cron`

**Por qué hace falta:** `0001_init.sql` programa `update_local_context` cada 2 horas usando `pg_net`. Para llamar a tu Edge Function sin exponer credenciales en el código SQL, guarda estos dos secretos en Supabase Vault:

```sql
select vault.create_secret(
  'https://<PROJECT_REF>.supabase.co',
  'project_url',
  'URL del proyecto para pg_cron'
);

select vault.create_secret(
  '<TU_SERVICE_ROLE_KEY>',
  'service_role_key',
  'Service role para llamar edge functions desde cron'
);
```

Si todavía no configuras Vault, la app sigue funcionando normalmente (el cron recibirá `401` sin romper la radio y puedes refrescar el contexto manualmente desde `/admin → Contexto local`). Para revisar el estado del cron:

```sql
select jobid, jobname, schedule, active from cron.job;
select status, return_message, start_time
from cron.job_run_details
order by start_time desc
limit 10;
```

---

## 3. Desplegar las Edge Functions (opcional)

**Cuándo necesitas desplegarlas:** si quieres que el clima y las noticias locales se actualicen solos cada 2 horas desde `pg_cron`, o si vas a consumir la cola desde otro cliente fuera de Next.js. La app de Next.js también puede refrescar contexto y generar segmentos desde sus propias rutas `/api/*`.

Requisitos: [Supabase CLI](https://supabase.com/docs/guides/cli) con sesión iniciada.

```bash
supabase login
supabase link --project-ref <PROJECT_REF>

# Funciones públicas de lectura
supabase functions deploy get_now_playing --no-verify-jwt
supabase functions deploy get_queue --no-verify-jwt

# Funciones que escriben: validan el Bearer service_role dentro del código
supabase functions deploy update_local_context --no-verify-jwt
supabase functions deploy generate_host_segment --no-verify-jwt
```

**Por qué usamos `--no-verify-jwt`:** para ser compatibles tanto con llaves JWT clásicas como con las nuevas *secret keys* (`sb_secret_...`) de Supabase. Las funciones de escritura validan explícitamente `Authorization: Bearer <SERVICE_ROLE_KEY>` en su primera línea y responden `401` si falta.

Configura los secretos de las funciones:

```bash
supabase secrets set \
  OPENAI_API_KEY=sk-... \
  OPENAI_MODEL=gpt-4o-mini \
  ELEVENLABS_API_KEY=... \
  ELEVENLABS_MODEL=eleven_multilingual_v2

# Opcionales
supabase secrets set OPEN_METEO_URL=... NEWS_RSS_URL=...
```

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente en cada función.

### Probar a mano

```bash
curl -s https://<PROJECT_REF>.supabase.co/functions/v1/get_now_playing

curl -s "https://<PROJECT_REF>.supabase.co/functions/v1/get_queue?host=jai"

curl -s -X POST \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"hostId":"sari"}' \
  https://<PROJECT_REF>.supabase.co/functions/v1/update_local_context
```

`generate_host_segment` devuelve **409** con `code: "MISSING_BIO"` si el artista elegido no tiene `bio_short`. Es intencional: es preferible saltar el corte de voz antes que inventar una biografía.

---

## 4. Conectar la app Next.js

En `.env.local` (desarrollo), `.env` (Docker) o en las variables de entorno de tu plataforma de despliegue:

```env
SUPABASE_URL=https://<PROJECT_REF>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # o sb_secret_...
SUPABASE_VOICE_BUCKET=voice_segments
SUPABASE_MUSIC_BUCKET=songs
SUPABASE_MEDIA_BUCKET=media
```

Reinicia `pnpm dev`. La etiqueta del reproductor y del panel `/admin` cambiará de `Local` a `Supabase`. Si sigue mostrando `Local`, verifica que ambas variables existan y no tengan espacios o comillas sobrantes.

Por seguridad, la app **no** escribe en Supabase desde el navegador: todo pasa por Server Components (`/`, `/artistas`) y route handlers (`/api/*`) a través de `src/lib/repo.ts`, manteniendo `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor.

---

## 5. Music hosting (recomendado: Cloudflare R2)

Supabase Storage gratuito incluye 1 GB; con canciones se llena rápido y cada
descarga consume egress. R2 no cobra egress y se puede servir con tu dominio.
Los pasos completos están en [`CLOUDFLARE-MUSICA.md`](./CLOUDFLARE-MUSICA.md).

Resumen:

1. Crea el bucket `frequencia-music` en R2.
2. Conéctalo a un dominio propio (`music.tudominio.com`).
3. Sube los MP3 conservando el nombre.
4. En `/admin → Canciones`, pega la URL pública en **O URL directa del audio**,
   por ejemplo `https://music.tudominio.com/kanto-reyes-prestada.mp3`.

Las voces de ElevenLabs sí se quedan en Supabase Storage
(`voice_segments`), porque las escribe la función del servidor.

---

## 6. Seguridad y RLS

- RLS activo en todas las tablas.
- `artists`, `songs`, `hosts`, `sponsors`, `local_context` y `artist_stats`
  tienen lectura pública (son datos de la radio).
- `listening_sessions`, `voice_segments`, `admin_audit` y `submissions` **no**
  tienen políticas para `anon`: solo `service_role` entra.
- No hay políticas de escritura para `anon`. Las mutaciones pasan por el panel
  con cookie HMAC o por las edge functions con service role.
- `increment_song_plays` es `security definer` pero solo `service_role` puede
  ejecutarla.

Checklist rápido en el SQL Editor:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select bucket_id, name, public
from storage.buckets
order by bucket_id;
```

---

## 7. Problemas conocidos

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `28P01 password authentication failed` | Contraseña de Postgres cambiada/desconocida | Reset en Project Settings → Database o ejecutar el SQL en el dashboard |
| La app dice `Local` con variables puestas | Falta una de las dos variables o hay espacios | Revisa `.env.local` y reinicia el server |
| `get_queue` responde 401 | Deploy sin `--no-verify-jwt` y llave nueva | Redeploy con el flag |
| `generate_host_segment` responde 401 | No enviaste el Bearer service_role | Usa el header completo |
| El cron no actualiza contexto | Faltan secretos en Vault | Ejecuta los `vault.create_secret` |
| Error al insertar contexto | `source` fuera del check | Usa `open-meteo+rss`, `cache` o `mock` |
| Las solicitudes no aparecen en `/admin` | Falta `0003_submissions.sql` | Ejecuta la migración |
| Las dedicatorias no aparecen en `/admin` | Falta `0004_messages.sql` | Ejecuta la migración |
| La auditoría está vacía | Falta `0002_hardening.sql` | Ejecuta la migración |
