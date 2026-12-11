# Arquitectura de La Frequencia 140.1

Este documento explica cómo evolucionó el proyecto desde su primera versión y cómo se conectan hoy el navegador, Next.js, Supabase, Cloudflare R2 y Docker.

---

## 1. Evolución del proyecto

1. **v1 (`java-radio`):** un servidor Node.js único (`server.js`) con HTML/CSS/JS en `public/` que jalaba música de Google Drive. Sirvió para validar la idea, pero escalar catálogo, moderación y voces requería una base real.
2. **v2.0 (Next.js + Supabase):** reescritura a Next.js 15 (App Router) + Tailwind + Supabase (Postgres, Storage, Edge Functions, `pg_cron`) + OpenAI + ElevenLabs + modo local sin claves.
3. **v2.1 (actual):**
   - Fix definitivo de Vercel (`vercel.json` + `next.config.ts` condicional para Docker vs Vercel).
   - Rediseño limpio y humano con reproductor estilo iPod, espectrograma real (`AnalyserNode`), carátulas autogeneradas o reales y foto del locutor cuando habla.
   - Tema claro/oscuro dinámico por hora del día (07:00–18:59 claro, resto oscuro).
   - Migraciones aplicadas en Supabase `llhtwmbtpuzjuzijufnl` + subida segura de imágenes (`media`) + corrección de permisos RPC + scripts de seguridad y simulación de tráfico.

---

## 2. Flujo general de datos

```text
Navegador (React + Web Audio API)
   ├── GET  /api/queue          → arma 3 bloques (3 canciones + 1 corte de voz c/u)
   ├── POST /api/dialogue       → guion de 2 voces (OpenAI/LM Studio) + TTS (ElevenLabs)
   ├── POST /api/segment        → fallback de 1 locutor (o modo demo si faltan claves)
   ├── POST /api/heartbeat      → registra sesión activa y suma play (candado 3 min)
   ├── POST /api/messages       → guarda dedicatoria en public.messages
   ├── POST /api/submissions    → guarda solicitud de artista/patrocinio en public.submissions
   └── /admin + /api/admin/*    → CRUD completo (cookie HMAC + sameOrigin + auditoría)
                │
                ▼
         src/lib/repo.ts
         ├── Si existen SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY → Supabase Postgres + Storage
         └── Si faltan → Modo local (.data/db.json + public/uploads + public/voice)
```

---

## 3. Motor de audio en el navegador (`src/hooks/use-radio-engine.ts`)

Para lograr transiciones suaves (*crossfade*) y el espectrograma en vivo sin cortar el audio en móvil:

```text
<audio A> ──▶ GainNode A ──┐
                           ├──▶ Master GainNode ──▶ AnalyserNode (FFT) ──▶ AudioContext.destination
<audio B> ──▶ GainNode B ──┘                               │
                                                           ▼
                                               <canvas> Spectrogram
```

- Mientras suena la pista en `<audio A>`, la siguiente pista (o intervención de voz) se precarga en `<audio B>` y entra con rampa lineal de volumen (~0.9 s).
- El `AnalyserNode` (`fftSize = 128`) alimenta a `Spectrogram` por `requestAnimationFrame`, sin provocar re-renders en React.
- Se integra `navigator.mediaSession` para mostrar título/artista y controles (play, pausa, anterior, siguiente) en la pantalla bloqueada del teléfono.

---

## 4. Esquema de base de datos en Supabase (`llhtwmbtpuzjuzijufnl`)

| Tabla | RLS | Quién lee | Quién escribe | Para qué sirve |
| --- | --- | --- | --- | --- |
| `hosts` | Sí | Público | `service_role` | Los 4 locutores, personalidad, Voice ID, horario y `photo_url` |
| `artists` | Sí | Público (`is_active`) | `service_role` | Catálogo de artistas locales y `bio_short` |
| `songs` | Sí | Público | `service_role` | Canciones, `file_url` (R2 o Storage), `cover_url` y `plays_count` |
| `local_context` | Sí | Público | `service_role` | Clima (Open-Meteo) y noticia local (Google News RSS) |
| `sponsors` | Sí | Público (`is_active`) | `service_role` | Patrocinadores por bloque horario |
| `artist_stats` | Sí | Público | `service_role` | Plays, oyentes y retención recalculados cada 15 min |
| `listening_sessions` | Sí | Solo servidor | `service_role` | Heartbeats de oyentes activos |
| `voice_segments` | Sí | Solo servidor | `service_role` | Historial de guiones y audios de locutores |
| `submissions` | Sí | Solo servidor | `service_role` | Formularios de `/participa` y `/patrocinios` |
| `messages` | Sí | Solo servidor | `service_role` | Dedicatorias enviadas desde la portada |
| `admin_audit` | Sí | Solo servidor | `service_role` | Bitácora de cambios hechos en `/admin` |

Buckets de Supabase Storage (lectura pública, escritura solo por servidor):
- `songs` — audios MP3/WAV/M4A/OGG/FLAC/AAC (hasta 40 MB).
- `voice_segments` — clips MP3 generados por ElevenLabs (hasta 10 MB).
- `media` — carátulas de canciones (`covers/`) y fotos de locutores (`hosts/`) en JPG/PNG/WebP (hasta 5 MB).

---

## 5. Qué falta conectar manualmente (claves sensibles)

Todo el esquema y el código ya están listos y conectados. Lo único que depende de tus cuentas privadas y debes pegar tú es:

1. **Variables en Vercel (`Project -> Settings -> Environment Variables`) y/o `.env` de Docker:**
   - `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET`
   - `SUPABASE_URL=https://llhtwmbtpuzjuzijufnl.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` (copiada de Supabase -> Project Settings -> API)
   - Opcional (conector navegador): `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Opcional (voces IA): `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `VOICE_ID_LOCUTOR_1..4`
   - Opcional (correos): `RESEND_API_KEY`, `SUBMISSIONS_EMAIL`, `SUBMISSIONS_FROM`
2. **Música en Cloudflare R2:** sube tus MP3 a tu bucket de R2 y registra la URL pública + carátula desde `/admin -> Canciones` (guía en [`CLOUDFLARE-MUSICA.md`](./CLOUDFLARE-MUSICA.md)).
3. **Fotos y voces de locutores:** en `/admin -> Locutores`, sube la fotografía de cada locutor y pega su Voice ID de ElevenLabs.
4. **Edge Functions y Vault en Supabase (opcional):** si quieres que el clima se actualice solo con `pg_cron` dentro de Supabase, sigue los pasos 3 y 4 de [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md).
