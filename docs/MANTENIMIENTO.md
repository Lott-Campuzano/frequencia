# Mantenimiento de La Freqüencia

Guía para que otra persona pueda operar el proyecto sin depender de quien lo
escribió. Está pensada para el día a día, no para reescribir la app.

---

## 1. Mapa mental

| Pieza | Dónde vive | Qué hace |
| --- | --- | --- |
| Sitio público | `src/app/` | Portada, artistas, historia (`/historia`), convocatoria (`/anuncios`), formularios, legal |
| Reproductor | `src/hooks/` + `src/components/` | Cola, decks A/B, crossfade, espectrograma, precarga de duración, heartbeats |
| Audio externo | `src/lib/audio-meta.ts`, `src/app/api/audio-proxy/` | Normalización (R2, Drive, Dropbox, OneDrive, GitHub), SSRF guard, Range duration parser y proxy |
| Panel | `src/app/admin` + `src/components/admin` | CRUD de artistas, canciones, locutores (5 sliders + presets), patrocinios, solicitudes, dedicatorias y diagnóstico IA |
| Datos | `src/lib/repo.ts` | Única puerta a Supabase o al store local |
| Prompts y voz | `src/lib/elevenlabs.ts`, `src/lib/segment.ts`, `src/lib/dialogue*.ts` | Segmento de 1 host, diálogo de 2 voces, género gramatical, `sanitizeSpokenText` y reintentos |
| Audio MP3 | `src/lib/audio-stitch.ts` | Une los turnos de ElevenLabs con pausas/traslapes |
| Contexto y temas | `src/lib/local-context.ts`, `src/lib/host-topics.ts` | Clima, noticias y temas reales por identidad/pueblo de los 4 locutores |
| Migraciones | `supabase/migrations/` | Esquema `0001`–`0007`, 12 tablas con RLS, cron, talento y `host_topics` |
| Edge functions | `supabase/functions/` | Automatización dentro de Supabase |

Regla de oro: **el navegador nunca habla con Supabase**. Todo pasa por Server
Components o route handlers, y la service role solo existe en el servidor.

---

## 2. Tareas frecuentes

### Agregar un artista

1. `/admin → Artistas → Nuevo`.
2. Llena nombre, ciudad, estado, género e Instagram.
3. **Escribe una bio corta real.** Sin `bio_short` el sistema se niega a generar
   la presentación (409 `MISSING_BIO`) para no inventar datos.
4. Actívalo.

### Agregar una canción (local o enlace externo)

1. `/admin → Canciones → Nueva`.
2. Elige artista, título y género.
3. Sube un archivo (máx. 40 MB) o pega una URL pública de **Cloudflare R2, Google Drive (público), Dropbox, OneDrive, GitHub o enlace directo**.
4. La duración se detecta automáticamente vía HTTP Range (y el enlace se normaliza solo); también puedes pulsar **Detectar** o dejarla en blanco para que la calcule el servidor al guardar.
5. Para actualizar en lote canciones existentes en Supabase, pulsa **"Sincronizar duraciones"**.

### Ajustar la voz, personalidad y parámetros de un locutor

1. `/admin → Locutores`.
2. Edita `personality_prompt`, muletilla, `elevenlabs_voice_id`, fotografía y los **5 parámetros de ElevenLabs** (`stability`, `style_exaggeration`, `similarity_boost`, `speed`, `use_speaker_boost`) o elige uno de los **3 presets** (*Compas natural*, *Tranquilo / nocturno*, *Más energía*).
3. Guarda: aplica de inmediato tanto a los segmentos solos como a los diálogos de 2 voces.
4. Usa **Generar segmento de prueba** para escucharlo al instante.

### Probar APIs y diálogos de dos voces

1. Entra a `/admin → Locutores IA` y pulsa **"Probar APIs en vivo"** (`POST /api/admin/ai-test`) para verificar OpenAI, las 4 voces en ElevenLabs, la subida a Supabase Storage y el estado de las canciones externas.
2. Prueba `rutina_libre` e `interrupcion_cambio` después de cualquier ajuste en `/admin → Locutores`.
3. Si editas prompts globales en `src/lib/dialogue-prompt.ts` o `src/lib/radio.ts`, corre `pnpm test:unit` antes de abrir PR.

### Moderar dedicatorias

1. `/admin → Dedicatorias`.
2. Elige pendiente, leído, archivado o borrar.
3. El siguiente pendiente se intenta leer en el corte de voz. Solo pasa a leído
   cuando el guion real (`live`) se generó, para no perder mensajes en modo demo.
4. Revisa el contenido antes de dejarlo pendiente: se lee tal cual en la
   estación.

### Revisar solicitudes

1. `/admin → Solicitudes`.
2. Filtra por estado.
3. Abre una solicitud para ver el mensaje completo y responder por correo.
4. Cambia el estado a *En revisión*, *Aceptada* o *Rechazada*.
5. Borra las que sean spam (queda registrado en la auditoría).

### Actualizar el contexto local

1. `/admin → Contexto local → Actualizar contexto`.
2. En producción, el cron de Supabase lo hace cada 2 horas.
3. Si Open-Meteo o el RSS fallan, se conserva el último valor válido (nunca se inventan clima ni noticias).

### Recalcular métricas

`/admin → Resumen → Recalcular métricas`. Requiere `0002_hardening.sql`.
También corre cada 15 minutos por `pg_cron`.

---

## 3. Operación y seguridad

### Contraseña del panel

- `ADMIN_PASSWORD` debe tener 8+ caracteres.
- `ADMIN_SESSION_SECRET` firma la cookie. Si lo cambias, todas las sesiones se
  invalidan (quienes administran deben volver a entrar).
- En producción la cookie es `__Host-fq_admin`, `Secure`, `HttpOnly`,
  `SameSite=Lax`.
- El login tiene límite de 8 intentos cada 10 minutos por IP. Si reinicias el
  servidor, el contador en memoria se reinicia.

### Rotación de secretos

1. Cambia la variable en Vercel (o en `.env`).
2. Redeploy / reinicia.
3. Verifica login, envío de correo y **"Probar APIs en vivo"** en `/admin → Locutores IA`.
4. Si rotas la service role de Supabase, actualiza también el secreto de Vault
   (`service_role_key`) para que el cron siga funcionando.

### Respaldos

- Supabase: **Database → Backups**. Confirma que el plan tenga respaldos
  automáticos.
- Store local: copia `.data/db.json`, `public/uploads` y `public/voice`.
- Código: el repositorio es la fuente de verdad.

---

## 4. Base de datos

### Migraciones

Se ejecutan **en orden** en el SQL Editor de Supabase:

1. `0001_init.sql` — tablas base, buckets `songs`/`voice_segments`, función `increment_song_plays` y cron de contexto.
2. `0002_hardening.sql` — tabla `admin_audit`, `refresh_artist_stats()`, límites de storage y endurecimiento de permisos.
3. `0003_submissions.sql` — tabla `submissions` (`/participa` y `/patrocinios`), índices y retención de 24 meses.
4. `0004_messages.sql` — tabla `messages` para dedicatorias de portada, índices y RLS.
5. `0005_covers_and_photos.sql` — `songs.cover_url`, `hosts.photo_url`, bucket `media` (JPG/PNG/WebP hasta 5 MB) y revocación de RPCs para `anon`/`authenticated`.
6. `0006_talent_submissions.sql` — amplía `submissions.kind` para postulaciones de talento (`'talent'`) desde `/anuncios`.
7. `0007_host_topics.sql` — tabla `host_topics` con temas reales por identidad y origen de los 4 locutores, rotación sin repetir y limpieza programada.

Todas son idempotentes. Si agregas una migración nueva:

- Nómbrala `0008_...sql` (nunca edites una migración ya aplicada).
- Usa `create table if not exists`, `create index if not exists` y
  `do $$ ... exception ... $$` para los cron.
- Nunca borres datos sin respaldo.
- Documenta el cambio en este archivo, en `supabase/README.md` y en `SUPABASE-SETUP.md`.

### Cambiar el esquema

La app tolera tablas ausentes en algunos casos (`listAudit`, `listSubmissions`
devuelven vacío si la tabla no existe), pero **no** tolera columnas faltantes en
las tablas principales. Si cambias una columna:

1. Agrega la migración.
2. Actualiza `src/lib/types.ts`.
3. Actualiza `src/lib/repo.ts` y los esquemas Zod.
4. Corre `pnpm typecheck` y prueba el panel.

---

## 5. Contenido editorial

- **Historia:** `src/app/historia/page.tsx`. La historia de los locutores es
  ficción declarada; no la presentes como real.
- **Datos del sitio:** `src/lib/site.ts` (correo público, GitHub, fecha legal,
  origen).
- **Legal:** `src/app/legal/*` y `src/components/legal-layout.tsx`. Ver
  [`LEGAL-MANTENIMIENTO.md`](./LEGAL-MANTENIMIENTO.md).
- **Locutores:** se editan en la base desde `/admin`, no en el código.
- **Patrocinios:** se editan en `/admin`, no en el código.

No agregues datos inventados de artistas, ciudades o cifras de audiencia. Si no
hay dato, se muestra “—”.

---

## 6. Diagnóstico

### La radio no suena

1. Revisa `/api/health`.
2. Confirma que hay canciones activas en `/admin → Canciones`.
3. Revisa la consola del navegador y la pestaña Network.
4. En modo local, confirma que existen los archivos en `public/audio` o
   `public/uploads`.

### La voz no suena

1. ¿El Voice ID sigue en `REEMPLAZAR_VOZ_*`? → modo demo.
2. ¿Falta `ELEVENLABS_API_KEY`? → modo demo.
3. ¿El artista tiene `bio_short`? → si no, el segmento se salta.
4. Revisa `voice_segments` en el panel.

### El panel dice `Local` con Supabase configurado

- Falta una de las dos variables.
- Hay espacios o comillas en el valor.
- No reiniciaste el servidor / no redeployaste.

### Error de correo en solicitudes

- `RESEND_API_KEY` inválida.
- `SUBMISSIONS_FROM` no verificado.
- `SUBMISSIONS_EMAIL` vacío.
- Resend rechazó el envío (revisa logs de Vercel).

La solicitud se guarda igual; solo falla la notificación.

### El cron no corre

```sql
select jobid, jobname, schedule, active from cron.job;
select status, return_message, start_time
from cron.job_run_details
order by start_time desc
limit 10;
```

Si falta `project_url` o `service_role_key` en Vault, las funciones responden
401. No rompe la app, pero el contexto no se actualiza.

---

## 7. Pruebas antes de publicar

```bash
pnpm typecheck
pnpm build
pnpm start
```

Luego revisa a mano:

- `/` suena y cambia de canción.
- `/artistas` muestra datos reales.
- `/historia`, `/participa`, `/patrocinios`, `/legal` cargan.
- `/admin` entra con la contraseña.
- Crear/editar/borrar un artista.
- Subir una canción.
- Generar un segmento de prueba.
- Enviar una solicitud y verla en el panel.

---

## 8. Qué no tocar sin entender

- `src/lib/radio.ts` — horarios, bloques y selección de cola.
- `src/lib/repo.ts` — no mezcles Supabase y local en el mismo flujo.
- `supabase/migrations/` — nunca edites una migración ya aplicada; agrega otra.
- `src/lib/auth.ts` — cookies, HMAC y mismo origen.
- `src/lib/rate-limit.ts` — límites en memoria; si cambias a multi-instancia,
  necesitas un backend compartido (Redis/Upstash) para que sea real.
