# Arquitectura de La Freqüencia

Este documento explica cómo evolucionó el proyecto desde su primera versión hasta **`v2.4.2`** y cómo se conectan hoy el navegador, Next.js 15, Supabase, Cloudflare R2 (y enlaces externos universales), OpenAI, ElevenLabs y Docker.

---

## 1. Evolución del proyecto

1. **`v1.0.0` "Kafka Hibino" (`java-radio`):** un servidor Node.js único (`server.js`) con HTML/CSS/JS en `public/` que jalaba música de Google Drive.
2. **`v2.0.0` "Mina Ashiro" (Next.js 15 + Supabase):** reescritura a Next.js 15 (App Router) + Tailwind + Supabase (Postgres, Storage, Edge Functions, `pg_cron`) + OpenAI + ElevenLabs + modo local sin claves.
3. **`v2.0.1`:** diálogos de dos voces (`rutina_libre` / `interrupcion_cambio`), dedicatorias (`messages`), honeypot y páginas legales.
4. **`v2.1.0`:** fix de Vercel (`vercel.json`), reproductor estilo iPod con espectrograma en vivo (`AnalyserNode`), tema claro/oscuro dinámico por hora del día, migraciones `0001`–`0005` y subida de imágenes (`media`).
5. **`v2.2.0`:** interfaz simplificada, tipografía Times New Roman + Inter/Helvetica, color dinámico por locutor (`data-host`), retratos cuadrados consistentes, sin `140.1` ni nombres de bloque.
6. **`v2.3.0`:** página `/anuncios` (convocatoria abierta de talento conectada a Supabase, `0006_talent_submissions.sql`), motor de temas reales por identidad y pueblo de origen (`host_topics`, `0007_host_topics.sql`) y convención Kaiju No. 8 solo para versiones mayores.
7. **`v2.4.0`:**
   - Proxy *same-origin* seguro (`/api/audio-proxy`) + normalizador y parser binario de duración vía HTTP Range (`src/lib/audio-meta.ts`) para Cloudflare R2, Google Drive, Dropbox, OneDrive, GitHub, S3 y enlaces directos.
   - Fix crítico de eventos en decks A/B (`use-radio-engine.ts`), precarga automática de duración antes de pulsar Play, auto-curación verificada en servidor (`POST /api/songs/duration`) y sincronización masiva en `/admin`.
   - Subida de MP3 a Supabase Storage con Node `Buffer` (`storage.ts`), cliente dedicado `src/lib/elevenlabs.ts` (concurrencia 2 para plan Free, reintentos `429`/`5xx`, `previous_text`/`next_text`), prioridad de Voice IDs en Supabase y diagnóstico en vivo 1-clic (`POST /api/admin/ai-test`).
   - Guiones naturales de compas mexicanos con género gramatical explícito (Sari mujer; Xander/Jai/Bry hombres), sanitizador `sanitizeSpokenText` y los **5 controles de ElevenLabs + 3 presets** en `/admin → Locutores`.
8. **`v2.4.1`:**
   - Fix de audio roto, sintético y "voz de ardilla" en transiciones e intervenciones: silencios Mono (`channelMode` del clip), protección del *bit reservoir* (`main_data_begin`), eliminación de cabeceras `Xing`/`Info`/`VBRI`, sincronía encadenada, `previous_text`/`next_text` solo dentro del mismo locutor y fin del corte anticipado de 3.4 s sobre voces.
   - Limpieza de referencias privadas en migraciones `0001`–`0007`, endurecimiento de Edge Functions públicas (`get_now_playing`, `get_queue`) y documentación del *por qué / cómo / cuándo* en infraestructura y frontend clave.
9. **`v2.4.2` (actual):**
   - Tono 100% familiar mexicano (sin insultos ni groserías; modismos sanos como `¡Changos!`, `¡Chispas!`, `¡No manches!`, `¡Órale!` y filtro automático en `sanitizeSpokenText`).
   - Expansión de noticias y eventos reales en México con punto de vista personal y el porqué les apasionan sus temas (`eventsAndDeepDiveQuery`, `passionAngle` y descripción RSS en `host-topics`).

---

## 2. Flujo general de datos

```text
Navegador (React + Web Audio API)
   ├── GET  /api/queue                      → arma 3 bloques (3 canciones + 1 corte de voz c/u)
   ├── GET  /api/audio-proxy?songId=<uuid>  → proxy SSRF-safe con Range/206 para R2, Drive, Dropbox, etc.
   ├── POST /api/songs/duration             → auto-curación de duración verificada en servidor
   ├── POST /api/dialogue                   → guion de 2 voces (OpenAI/LM Studio) + TTS (ElevenLabs)
   ├── POST /api/segment                    → intervención de 1 locutor (o fallback demo)
   ├── POST /api/heartbeat                  → registra sesión activa y suma play (candado 3 min)
   ├── POST /api/messages                   → guarda dedicatoria en public.messages
   ├── POST /api/submissions                → guarda solicitud (/participa, /patrocinios, /anuncios)
   └── /admin + /api/admin/*                → CRUD, probe-audio, sync-durations, ai-test, topics, auditoría
                │
                ▼
         src/lib/repo.ts
         ├── Si existen SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY → Supabase Postgres + Storage
         └── Si faltan → Modo local (.data/db.json + public/uploads + public/voice)
```

---

## 3. Motor de audio en el navegador (`src/hooks/use-radio-engine.ts`)

Para lograr transiciones suaves (*crossfade*), duración exacta en cualquier enlace y el espectrograma en vivo sin cortar el audio en móvil:

```text
<audio A> ──▶ GainNode A ──┐
                           ├──▶ Master GainNode ──▶ AnalyserNode (FFT) ──▶ AudioContext.destination
<audio B> ──▶ GainNode B ──┘                               │
                                                           ▼
                                               <canvas> Spectrogram
```

- Ambos decks (`audioA` y `audioB`) escuchan permanentemente `loadedmetadata`, `durationchange`, `timeupdate` y `ended`, filtrando por el deck activo (`activeRef.current === which`) para no perder nunca eventos al alternar pistas.
- Mientras suena la pista en un deck, la siguiente pista (o intervención de voz) arranca en el otro deck con rampa lineal de volumen (~0.9 s). El crossfade anticipado (`remaining <= 3.4 s`) se aplica solo a canciones para nunca cortar los últimos segundos de una intervención de voz.
- Para enlaces de **Google Drive, Dropbox y OneDrive**, el reproductor enruta directo por `/api/audio-proxy?songId=<uuid>`; para **Cloudflare R2** y otros dominios intenta directo primero y, si falta CORS, cae automáticamente al proxy y recuerda ese origen en sesión.
- Al cargar la cola, las canciones externas con duración default (`<= 1` o `30` s) disparan precarga automática vía `POST /api/songs/duration` (con respaldo `<audio preload="metadata">`) antes de pulsar Play.
- El `AnalyserNode` (`fftSize = 128`) alimenta a `Spectrogram` por `requestAnimationFrame` sin re-renders de React, y `navigator.mediaSession` expone controles en pantalla bloqueada.

---

## 4. Por qué tomamos estas decisiones de arquitectura

Si llegas a contribuir al repositorio, este resumen explica **qué problemas reales aparecieron** y **por qué** el código está hecho de esta manera:

| Problema real detectado | Por qué se resolvió así | Dónde vive y cuándo aplica |
| --- | --- | --- |
| **Diálogos y transiciones sonaban rotos, sintéticos o con "voz de ardilla".** | `silentFrames()` inyectaba frames Joint Stereo (`0x40`, 2 ch) entre clips Mono (`0xC0`, 1 ch) de ElevenLabs, `trimStartMs()` rompía el *bit reservoir* (`main_data_begin`) en pausas negativas, no se eliminaban cabeceras `Xing`/`Info` de LAME y `use-radio-engine` cortaba los últimos 3.4 s de voces >12 s. Ahora `stitchMp3` preserva el `channelMode` exacto, limpia `Xing`/`Info`/`APEv2`, valida sincronía encadenada, une pausas negativas a `0 ms` sin mutilar frames, limita `previous_text`/`next_text` al mismo locutor y deja terminar las voces hasta `ended`. | [`src/lib/audio-stitch.ts`](../src/lib/audio-stitch.ts), [`src/lib/dialogue.ts`](../src/lib/dialogue.ts), [`src/lib/elevenlabs.ts`](../src/lib/elevenlabs.ts) y [`src/hooks/use-radio-engine.ts`](../src/hooks/use-radio-engine.ts). |
| **CORS en Cloudflare R2 y enlaces compartidos de Drive/Dropbox** bloqueaban `<audio crossOrigin="anonymous">` y el espectrograma Web Audio. | Creamos un proxy *same-origin* que **solo acepta `songId` (UUID)** registrado en DB (evitando SSRF), normaliza enlaces compartidos y preserva `Range`/`206` y `Content-Type`. | [`src/app/api/audio-proxy/route.ts`](../src/app/api/audio-proxy/route.ts) y [`src/lib/audio-meta.ts`](../src/lib/audio-meta.ts). |
| **Canciones externas marcaban `0:30` fijo** y Vercel no incluye `ffmpeg`. | Un parser binario puro lee únicamente los primeros 128 KB vía `HTTP Range` (salta carátulas ID3v2 >131 KB o lee los últimos 128 KB en OGG/M4A). Así se detecta la duración real sin bajar archivos completos. | [`src/lib/audio-meta.ts`](../src/lib/audio-meta.ts), `/api/admin/probe-audio` y `/api/songs/duration`. |
| **Barra de progreso congelada en la primera canción** al alternar decks A/B. | Antes los listeners estaban amarrados solo al deck A; ahora ambos decks A y B escuchan permanentemente `loadedmetadata`, `durationchange`, `timeupdate` y `ended`, filtrando por `activeRef.current === which`. | [`src/hooks/use-radio-engine.ts`](../src/hooks/use-radio-engine.ts). |
| **Fallos silenciosos al subir MP3 de ElevenLabs en Node 22 / Vercel** y errores `HTTP 429` en plan Free. | Migramos Storage de `Blob` a Node `Buffer`, bajamos la concurrencia de ElevenLabs de `4 → 2` y agregamos reintento automático `429`/`5xx` + prioridad de Voice IDs de Supabase sobre placeholders en `.env`. | [`src/lib/storage.ts`](../src/lib/storage.ts), [`src/lib/elevenlabs.ts`](../src/lib/elevenlabs.ts) y [`src/lib/dialogue.ts`](../src/lib/dialogue.ts). |
| **Risas robóticas (`jajaja`, `*cof*`), errores de género con Sari y diferencias `v2` vs `v3`.** | Declaramos `gender` explícito por personaje, limpiamos onomatopeyas robóticas en `sanitizeSpokenText` y habilitamos audio tags nativos (`[scoffs]`, `[sighs]`, `[chuckles]`) automáticamente cuando se usa `ELEVENLABS_MODEL=eleven_v3` (con ajuste discreto de `stability`). | [`src/lib/dialogue-prompt.ts`](../src/lib/dialogue-prompt.ts), [`src/lib/elevenlabs.ts`](../src/lib/elevenlabs.ts) y [`src/lib/locutors.ts`](../src/lib/locutors.ts). |
| **Cero invención de datos sobre artistas independientes.** | Si un artista no tiene `bio_short` real escrita en la base de datos, el servidor devuelve `409 MISSING_BIO` y el reproductor salta el corte de voz directo a la música. | [`src/lib/segment.ts`](../src/lib/segment.ts) y [`src/app/api/segment/route.ts`](../src/app/api/segment/route.ts). |
| **Cualquiera debe poder correr el repo sin cuentas ni API keys.** | `src/lib/repo.ts` y `src/lib/storage.ts` encapsulan la frontera entre Supabase y el modo local (`.data/db.json` + WAVs generados en build), y la IA cae de OpenAI → LM Studio → guion demo determinista. | [`src/lib/repo.ts`](../src/lib/repo.ts) y [`src/lib/ai.ts`](../src/lib/ai.ts). |

---

## 5. Esquema de base de datos en Supabase

Las migraciones `0001_init.sql` a `0007_host_topics.sql` crean **12 tablas con RLS activo** (ver guía paso a paso en [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md)):

| Tabla | RLS | Quién lee | Quién escribe | Para qué sirve |
| --- | --- | --- | --- | --- |
| `hosts` | Sí | Público | `service_role` | Los 4 locutores, personalidad, Voice ID, `voice_settings` (5 parámetros), horario y `photo_url` |
| `artists` | Sí | Público (`is_active`) | `service_role` | Catálogo de artistas independientes y `bio_short` |
| `songs` | Sí | Público | `service_role` | Canciones, `file_url` (R2, Drive, Dropbox, Storage…), `cover_url`, `duration_sec` y `plays_count` |
| `local_context` | Sí | Público | `service_role` | Clima (Open-Meteo) y titular local (Google News RSS) |
| `sponsors` | Sí | Público (`is_active`) | `service_role` | Patrocinadores por bloque horario |
| `artist_stats` | Sí | Público | `service_role` | Plays, oyentes promedio y retención recalculados cada 15 min |
| `listening_sessions` | Sí | Solo servidor | `service_role` | Heartbeats de oyentes activos |
| `voice_segments` | Sí | Solo servidor | `service_role` | Historial de guiones y audios de locutores |
| `submissions` | Sí | Solo servidor | `service_role` | Formularios de `/participa`, `/patrocinios` y `/anuncios` (`kind = 'talent'`) |
| `messages` | Sí | Solo servidor | `service_role` | Dedicatorias enviadas desde la portada |
| `admin_audit` | Sí | Solo servidor | `service_role` | Bitácora de cambios hechos en `/admin` |
| `host_topics` | Sí | Solo servidor | `service_role` | Temas reales por identidad y origen de los 4 locutores con rotación sin repetir (`0007`) |

Buckets de Supabase Storage (lectura pública, escritura solo por servidor con `Buffer`):
- `songs` — audios MP3/WAV/M4A/OGG/FLAC/AAC (hasta 40 MB).
- `voice_segments` — clips MP3 generados por ElevenLabs (hasta 10 MB).
- `media` — carátulas de canciones (`covers/`) y fotos de locutores (`hosts/`) en JPG/PNG/WebP (hasta 5 MB).

---

## 6. Variables de entorno y conectores

1. **En Vercel, `.env.local` o Docker (`.env`), copiando desde [`.env.example`](../.env.example):**
   - `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET`
   - `SUPABASE_URL=https://<PROJECT_REF>.supabase.co` y `SUPABASE_SERVICE_ROLE_KEY`
   - Opcional (navegador): `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - IA: `OPENAI_API_KEY` (o `LOCAL_LLM_URL`) y `ELEVENLABS_API_KEY` + `ELEVENLABS_MODEL` (`eleven_multilingual_v2` o `eleven_v3`)
   - Opcional (lugares): `GOOGLE_MAPS_API_KEY` (si falta, usa OpenStreetMap gratis)
   - Opcional (correos): `RESEND_API_KEY`, `SUBMISSIONS_EMAIL`, `SUBMISSIONS_FROM`
2. **Música externa:** sube MP3 a Cloudflare R2, Google Drive (público), Dropbox o cualquier CDN y pega la URL en `/admin → Canciones`; el sistema normaliza el enlace y detecta la duración solo (guía en [`CLOUDFLARE-MUSICA.md`](./CLOUDFLARE-MUSICA.md)).
3. **Verificación en vivo:** en `/admin → Locutores IA`, pulsa **"Probar APIs en vivo"** para validar OpenAI, las 4 voces de ElevenLabs, Supabase Storage y el estado de las canciones externas en 1 clic.
