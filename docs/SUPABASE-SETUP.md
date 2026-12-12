# Configurar Supabase para La Freqüencia

Proyecto obligatorio: **`llhtwmbtpuzjuzijufnl`**
Región: `us-east-2` · URL: `https://llhtwmbtpuzjuzijufnl.supabase.co`

La app funciona sin Supabase (store local en `.data/db.json`), pero la versión
"de verdad" —con cron, Storage, Edge Functions y métricas compartidas— vive en
este proyecto. Nada de esto toca otro proyecto.

> **Estado actual (`v2.4.0`):** las **7 migraciones** (`0001_init.sql` a `0007_host_topics.sql`)
> **ya fueron aplicadas** en `llhtwmbtpuzjuzijufnl` (**12 tablas con RLS activo**, 3 buckets
> de Storage y permisos de funciones RPC verificados sin alertas de seguridad).

---

## 1. Configuración y migraciones

1. Entra a <https://supabase.com/dashboard/project/llhtwmbtpuzjuzijufnl>.
2. **Project Settings → API**:
   - Copia la **service_role / secret key** y pégala en `SUPABASE_SERVICE_ROLE_KEY`
     en Vercel (o en `.env` si usas Docker). **Nunca** la pongas en `NEXT_PUBLIC_*`
     ni la subas al repositorio.
   - Opcionalmente, copia la **anon / publishable key** en `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     si quieres usar el conector de navegador (`src/lib/supabase-browser.ts`).
3. Si alguna vez clonas el proyecto hacia una base Supabase nueva, ejecuta en el **SQL Editor**, en orden:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_hardening.sql`
   - `supabase/migrations/0003_submissions.sql`
   - `supabase/migrations/0004_messages.sql`
   - `supabase/migrations/0005_covers_and_photos.sql`
   - `supabase/migrations/0006_talent_submissions.sql`
   - `supabase/migrations/0007_host_topics.sql`

Todos los scripts son idempotentes: se pueden correr más de una vez sin romper datos.

Resumen de tablas y almacenamiento creados:

| Tabla | Para qué |
| --- | --- |
| `hosts` | Los 4 locutores, personalidad, Voice ID, `voice_settings` (5 parámetros JSONB) y `photo_url` |
| `artists` | Artistas locales (`bio_short` obligatoria para intervenciones con voz) |
| `songs` | Catálogo, `file_url`, `cover_url`, `duration_sec` y `plays_count` |
| `local_context` | Clima + noticia local verificados (histórico) |
| `listening_sessions` | Heartbeats de oyentes (privado) |
| `artist_stats` | Agregados de plays, oyentes y retención |
| `voice_segments` | Guiones y audios generados (privado) |
| `sponsors` | Patrocinios por bloque |
| `admin_audit` | Auditoría del panel (migración `0002`) |
| `submissions` | Solicitudes de artistas, patrocinios y talento `/anuncios` (migraciones `0003` + `0006`) |
| `messages` | Dedicatorias de oyentes (migración `0004`) |
| `host_topics` | Temas reales por identidad y lugar de origen de cada locutor (migración `0007`) |

Buckets públicos de Storage (escritura solo desde servidor con `service_role` usando `Buffer`):
- `songs` (audio hasta 40 MB)
- `voice_segments` (MP3 de voz hasta 10 MB)
- `media` (carátulas y fotos de locutores en JPG/PNG/WebP hasta 5 MB, migración `0005`)

También quedan creadas las funciones RPC `increment_song_plays(uuid)` y `refresh_artist_stats()` (revocadas de `anon`/`authenticated`, solo `service_role`) y los jobs de `pg_cron`.

---

## 2. Secretos de Vault para el cron

`0001_init.sql` programa `update_local_context` cada 2 horas usando `pg_net`.
Antes (o después) de ejecutarlo, guarda estos dos secretos en Vault:

```sql
select vault.create_secret(
  'https://llhtwmbtpuzjuzijufnl.supabase.co',
  'project_url',
  'URL del proyecto para pg_cron'
);

select vault.create_secret(
  '<TU_SERVICE_ROLE_KEY>',
  'service_role_key',
  'Service role para llamar edge functions desde cron'
);
```

Si los secretos no existen, el job igual se ejecuta pero recibe 401; no rompe
nada. Puedes verificarlo con:

```sql
select jobid, jobname, schedule, active from cron.job;
select status, return_message, start_time
from cron.job_run_details
order by start_time desc
limit 10;
```

---

## 3. Desplegar las Edge Functions

Requisitos: [Supabase CLI](https://supabase.com/docs/guides/cli) y login.

```bash
supabase login
supabase link --project-ref llhtwmbtpuzjuzijufnl

# Funciones públicas de lectura
supabase functions deploy get_now_playing --no-verify-jwt
supabase functions deploy get_queue --no-verify-jwt

# Funciones que escriben: validan el Bearer service_role dentro del código
supabase functions deploy update_local_context --no-verify-jwt
supabase functions deploy generate_host_segment --no-verify-jwt
```

`--no-verify-jwt` desactiva la verificación automática de Supabase para que
funcione tanto con JWT clásico como con las nuevas secret keys. Las funciones
de escritura **igual** exigen `Authorization: Bearer <SERVICE_ROLE_KEY>` en su
primera línea; sin eso responden 401.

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

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase
automáticamente en cada función.

### Probar a mano

```bash
curl -s https://llhtwmbtpuzjuzijufnl.supabase.co/functions/v1/get_now_playing

curl -s "https://llhtwmbtpuzjuzijufnl.supabase.co/functions/v1/get_queue?host=jai"

curl -s -X POST \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"hostId":"sari"}' \
  https://llhtwmbtpuzjuzijufnl.supabase.co/functions/v1/update_local_context
```

`generate_host_segment` devuelve **409** con `code: "MISSING_BIO"` si el
artista elegido no tiene `bio_short`. Eso es intencional: es mejor no generar
voz que inventar una biografía.

---

## 4. Conectar la app Next.js

En `.env.local` (o `.env` para Docker):

```env
SUPABASE_URL=https://llhtwmbtpuzjuzijufnl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # o sb_secret_...
SUPABASE_VOICE_BUCKET=voice_segments
SUPABASE_MUSIC_BUCKET=songs
```

Reinicia `pnpm dev`. La etiqueta del reproductor y del admin debe cambiar de
`Local` a `Supabase`. Si sigue en `Local`, revisa que ambas variables existan
y que no tengan espacios ni comillas.

La app **no** habla con Supabase desde el navegador. Todo pasa por:

- Server Components (`/`, `/artistas`) → `src/lib/repo.ts`
- Route handlers (`/api/*`)
- `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor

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
