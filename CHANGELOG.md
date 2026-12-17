# Historial de cambios (Changelog)

Registro público de todo lo que se ha construido y corregido en **La Freqüencia**, proyecto hecho por **Lott Campuzano** (los personajes y la historia son ficticios). Además de este archivo, cada commit relevante incluye notas detalladas mediante `git notes` (`git log --show-notes`).

> **Créditos de desarrollo:** este código fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

> **Convención de versiones mayores (Kaiju No. 8):** solo las versiones mayores (`1.0.0`, `2.0.0`, `3.0.0`…) llevan el nombre de un personaje de *Kaiju No. 8*. Las versiones menores y parches no llevan nombre en clave.

---

## [3.1.1] — 2026-12-16

### Corregido
- **Temas distintos a las capturas:** al elegir un preset ahora se aplica con su modo original (oscuro para Nothing OS, GNOME Catppuccin, OpenCode TUI, webOS, Windows Phone Metro, Arch + KDE y Teletext; claro para el resto). Antes se conservaba el modo previo (Auto/Claro/Oscuro) y por eso se veían distintos. Puedes cambiarlo después con Auto/Claro/Oscuro.
- El script de capturas usa ahora los valores nativos reales de cada preset (transparencia, fondo, radio), así las capturas coinciden con la app.

### Nuevo
- **Transparencia 0-100:** 0 = opaco, 100 = vidrio real (desenfoque hasta 40 px y saturación).
- **Redondeo de esquinas 0-100:** 0 = recto, 100 = redondeo tipo Apple. Cada tema arranca con su propio redondeo (Windows 95 recto, iOS 27 al máximo) y puedes ajustarlo.
- **Modo oscuro refinado:** bordes y sombras más legibles en paneles.
- **Menos relleno visual:** se quitaron etiquetas decorativas ("FQ 140.1", encabezados en color que no aportaban).
- **Pruebas de audio reales** con las voces de los 4 locutores (`scripts/audio-voices-check.mjs`, workflow `audio-voices-check`, requiere el secreto `ELEVENLABS_API_KEY`) y prueba de humo de la radio en Chromium (`scripts/smoke-radio.mjs`).

### Pruebas nuevas (compuerta de CI)
- 17: transiciones sin perder frames con pausa negativa y `trimStartMs` respetando el *bit reservoir*.
- 18: las voces terminan completas (crossfade solo en canciones).
- 19: guiones sin groserías y con temas por locutor.
- 20: modo original de cada preset.

## [3.1.0] — 2026-12-17

### Programación 24/7, intervenciones cada 6 canciones, sesiones activas y reciclaje en Cloudflare R2
- **Cadencia musical extendida (de 3 a 6 canciones):** actualizado `SONGS_PER_INTERVENTION = 6` en [`src/lib/radio.ts`](src/lib/radio.ts), `/api/queue`, portada SSR y las Edge Functions de Supabase (`supabase/functions/_shared/radio.ts` y `get_queue`) para un ritmo más continuo y menor costo de síntesis.
- **Bloques 24/7 sin huecos (4 turnos exactos de 6 h CDMX):** Xander (`00:00–06:00`), Sari (`06:00–12:00`), Bry (`12:00–18:00`) y Jai (`18:00–00:00`) sincronizados en código, semillas y migración [`0009_v31_r2_clips_sessions_247.sql`](supabase/migrations/0009_v31_r2_clips_sessions_247.sql).
- **Puerta estricta de sesiones activas y prevención de sesiones fantasma ([`src/lib/active-sessions.ts`](src/lib/active-sessions.ts)):** cuando `activeListeners === 0`, la estación pausa automáticamente la generación de cortinas, transiciones e intervenciones de locutores hasta que alguien escuche activamente. Limpieza instantánea mediante `navigator.sendBeacon` (`event: "session_end"`) al cerrar pestaña/navegador + job `pg_cron` `cleanup-v31-ghost-sessions` (TTL de latido `45 s`).
- **Pool de clips reciclables en Cloudflare R2 ([`src/lib/r2-clips.ts`](src/lib/r2-clips.ts), `/api/admin/r2-cleanup`):** cliente S3 con firma **AWS SigV4** sin dependencias externas (`0 CVE`) sobre el bucket público `https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev`, reciclaje aleatorio de clips de audio y guiones de OpenAI entre oyentes, expiración **TTL de 30 días** para clips reutilizables y **24 horas** para noticias, y **tope máximo estricto de `3 GB`** con depuración automática (expirados primero y luego menos usados hasta bajar al 90 %).

### Nostalgia UI (20 presets + Nothing), Coreografía Awwwards y Motor Real Liquid Glass
- **Renombrado oficial del sistema de diseño a Nostalgia UI ([`Lott-Campuzano/nostalgia-ui`](https://github.com/Lott-Campuzano/nostalgia-ui)):** selector en vivo mediante `data-theme="[id-del-tema]"` + `data-mode="light" | "dark"` persistido en `localStorage`, con los **20 presets obligatorios** (`ios-27`, `android-16`, `nothing-os`, `ios-7`, `macos-x-aqua`, `coloros-14`, `emui-8`, `windows-xp`, `catppuccin-gnome`, `opencode-tui`, `mac-system-1`, `windows-95`, `beos`, `windows-aero`, `iphone-os-1`, `webos`, `windows-phone-metro`, `android-lollipop`, `arch-kde`, `teletext-crt`) y sus fuentes exactas de Google Fonts.
- **Preset `Nothing` reemplaza por completo a `Apple Music`:** estética monocromática industrial OLED `#000000` / `#F5F5F5`, cero sombras, cero blur, cero gradientes y rojo `#D71921` solo como señal de alerta (`nothing-design-skill`), junto con **Material You Expressive** (`material-design-3-ui-skill`).
- **Motor refractivo real `liquid-glass.js` ([`src/design-system/liquid-glass.js`](src/design-system/liquid-glass.js)):** integrado desde `gentpan/liquidglass` (SVG `feDisplacementMap` compatible con Chromium, Safari/WebKit y Firefox) para `liquid-glass`, `ios-27`, `macos-x-aqua` y `windows-aero`.
- **Coreografía Awwwards en 3 capas ([`src/design-system/awwwards-motion.tsx`](src/design-system/awwwards-motion.tsx)):** atracción magnética en `rAF`, `StaggerReveal`, escenario 3D `SpatialArtworkStage`, atmósfera GPU `AmbientRadioStage`, cursor opcional `AwwwardsCursor` (`mix-blend-mode: difference`), seguridad espacial sin texto `position: absolute` en tarjetas y validación algorítmica **WCAG 2.1 AA (`>= 4.5:1`)** en las 52 paletas (26 temas × Claro/Oscuro).

### Panel `/admin` de Ingesta, Monitor R2 y Suite QA Ampliada
- **Ingesta drag-and-drop en `/admin → Canciones` ([`src/components/admin/admin-songs.tsx`](src/components/admin/admin-songs.tsx)):** zonas explícitas *"Arrastra tu audio o pega link de Drive / R2 / OneDrive / GitHub"* y *"Arrastra tu portada o pega link"*, lista en vivo de procesamiento (nombre, formato original, peso original → peso optimizado, tiempo de conversión y estado **`"listo para radio"`**) y vista previa directa del **`cover-200.webp`** generado.
- **Monitor de cuota R2 (`3 GB`) y sesiones activas en `/admin → Emergencia`** con botón de depuración inmediata.
- **Pruebas y calidad ISO/CVE:** ampliadas a **16 pruebas unitarias** + **13 dominios ISO/IEC 25010 & 27001** (incluyendo mock S3 SigV4, TTL 30d/24h, cuota 3 GB y contraste WCAG AA en 52 paletas), limpiada toda terminología residual en Edge Functions y sincronizado [`Lott-Campuzano/frequencia-security-qa`](https://github.com/Lott-Campuzano/frequencia-security-qa) a `v3.1.0`.

---

## [3.0.0] — "Reno Ichikawa" — 2026-12-16

*(Salto directo a versión mayor `3.0.0`, descartando `2.5.0` por el rediseño arquitectónico, visual, de seguridad y de streaming).*

### Blindaje de seguridad, auditoría integral y umbral de bloqueo por IP
- **Sanitización integral ([`src/lib/sanitize.ts`](src/lib/sanitize.ts), [`src/lib/schemas.ts`](src/lib/schemas.ts)):** validación estricta en entradas y salidas contra XSS, inyección HTML/script, *path traversal*, ataques BiDi (*Trojan Source*), credenciales embebidas en URL y homógrafos punycode (`xn--`).
- **Protección DDoS y bloqueo por IP persistente ([`src/lib/rate-limit.ts`](src/lib/rate-limit.ts), [`src/lib/auth.ts`](src/lib/auth.ts)):** respaldo en `public.ip_rate_limits` + poda de memoria (`MAX_BUCKETS = 8000`). Umbral exacto en `/api/admin/login`: **5 intentos fallidos en 15 minutos -> bloqueo temporal de 15 minutos por IP**. Ingesta multimedia limitada a **1 archivo por minuto por IP**.
- **Base de datos y RLS ([`supabase/migrations/0008_v3_locutores_security_rewind.sql`](supabase/migrations/0008_v3_locutores_security_rewind.sql)):** políticas RLS explícitas *fail-closed* en el 100 % de las tablas privadas (0 avisos RLS en Supabase Security Advisors) y buckets aislados (`masters_private`, `quarantine_private`, `audio_public`, `covers_public`, `locutores`).
- **Cabeceras HTTP y supply chain ([`next.config.ts`](next.config.ts)):** CSP endurecida, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, HSTS, `Accept-Ranges: bytes`, `Content-Disposition: inline`, bloqueo de hooks sospechosos y política de **cero vulnerabilidades críticas/altas CVE**.

### Identidad `Locutor` / `Locutores`, Favicon oficial y sección `Nosotros`
- **Terminología 100 % unificada:** sustituido cualquier rastro de `Host`/`Hosts` por **`Locutor`/`Locutores`** en interfaz, rutas API, esquema SQL, Edge Functions y documentación.
- **Nuevo Favicon oficial (`gemini.svg.svg`):** configurado desde `docs/assets/gemini-svg.svg` hacia [`public/favicon.svg`](public/favicon.svg), [`public/gemini.svg.svg`](public/gemini.svg.svg), iconos Apple/PWA y [`public/manifest.webmanifest`](public/manifest.webmanifest).
- **Concepto real en llamada desde casa:** guiones, efectos y narrativa reflejan a los 4 amigos conectados por videollamada/audiollamada desde casa (sin cabina física).
- **Biografías profundas en `/historia` (`Nosotros`):** historias completas de **Bry, Sari, Jai y Xander** (origen, momento clave de su carrera, nacimiento de la radio, recuerdo compartido y sueños a futuro) + generador con OpenAI en `/api/admin/locutores/generate-bio` y bucket público `locutores` en Supabase Storage.

### Pipeline ultrarrápido `<800 ms`, Anti-Malware, efectos domésticos y continuidad móvil
- **Ingesta segura y transcodificación automática ([`src/lib/media-security.ts`](src/lib/media-security.ts), [`src/lib/media-pipeline.ts`](src/lib/media-pipeline.ts), [`/api/admin/ingest`](src/app/api/admin/ingest/route.ts)):**
  - Formatos estrictos: audio (`.mp3`, `.wav`, `.ogg`, `.flac`, máx. 200 MB) y portadas (`.jpg`, `.jpeg`, `.png`, `.webp`, máx. 10 MB; `.svg` estrictamente prohibido en subidas).
  - Resolutor obligatorio de enlaces (Google Drive con error `"El Drive no es público"`, OneDrive con `"El link no es público"`, GitHub `/blob/` -> `raw` y releases, Cloudflare R2 y directo `audio/*`).
  - Validación por **Magic Bytes**, rechazo de dobles extensiones y firmas peligrosas, cuarentena en `/uploads/quarantine/`, maestros privados en `/storage/masters/`, protección **Anti-SSRF** (máx. 3 redirects) y auditoría en `media_security_logs`.
  - Transcodificación `ffmpeg` con watchdog `120 s`: **OPUS 128k VBR**, **OPUS 96k** (red lenta), **HLS AAC 128k** (primer chunk de 2 s + chunks de 6 s para Safari/iOS), normalización `-14 LUFS`, `waveform.json` ligero y portadas `cover-800.webp` / `cover-200.webp` (Q82, sin EXIF).
- **Streaming adaptativo y gapless ([`src/hooks/use-radio-engine.ts`](src/hooks/use-radio-engine.ts)):** `preload="metadata"`, precarga del primer chunk de la siguiente pista, `206 Partial Content`, caché CDN inmutable (`max-age=31536000, immutable`) y reproducción continua con pantalla bloqueada vía **Media Session API**.
- **Efectos de sonido domésticos ([`src/lib/domestic-sfx.ts`](src/lib/domestic-sfx.ts), [`src/lib/client-sfx.ts`](src/lib/client-sfx.ts)):** caída accidental en escritorio, micro-corte de señal/reinicio en cambios de turno, ladrido de perro a lo lejos e interrupciones cotidianas en casa.
- **Reproductor flotante externo personalizable ([`src/components/external-mini-player.tsx`](src/components/external-mini-player.tsx)):** implementado mediante **Document Picture-in-Picture** solo en navegadores con soporte nativo verificado (Chromium escritorio), manteniendo continuidad con pantalla bloqueada en móvil y demás plataformas sin soluciones frágiles.

### Nueva experiencia `Rewind`, rediseño personalizable (Tailwind + Motion) y Panel Admin integral
- **`Rewind` sin cuentas ([`/rewind`](src/app/rewind/page.tsx), [`/api/rewind`](src/app/api/rewind/route.ts)):** resumen estilo Spotify Wrapped (locutor más escuchado, tiempo total acumulado y géneros/secciones favoritas) asociado únicamente al hash HMAC-SHA256 de la IP de escucha.
- **Sistema de diseño personalizable y táctil ([`src/design-system/`](src/design-system/)):** Tailwind CSS + Framer Motion con 6 presets reactivos a **Claro/Oscuro** (*Editorial Clásico*, *Material You*, *Liquid Glass*, *Apple Music*, *Spotify*, *SoundCloud*), controles de transparencia, fondos, geometría, acento con auto-contraste WCAG AA, combinaciones **Google Fonts** con base **`Times New Roman` + `Inter`** (cero `Helvetica`), eliminación del tema dinámico global sustituido por [`LocutorSealBadge`](src/design-system/primitives.tsx), y créditos ocultos en la UI pública de producción conservados intactos en GitHub.
- **Panel `/admin` renovado:**
  - Gestión dinámica de locutores temporales y permanentes (crear con historia/voz/foto, activar/desactivar, eliminar, generar biografía con OpenAI).
  - Edición de metadatos de canciones sin resubir audio + **eliminación en cascada por artista** (base de datos + archivos en almacenamiento).
  - Gestor de anuncios renderizados en vivo en `/anuncios`.
  - Se añadió un **bot de moderación** para dedicatorias y anuncios de negocios, con gestor de términos prohibidos en tiempo real en `/admin → Moderación`.
  - Panel de **Emergencia** (`/admin → Emergencia`) con *kill switches* en caliente y diagnóstico `/api/health`.

### SEO, Vista Previa en Redes, Resiliencia, Compuerta `test` y Repositorios Independientes
- **Vista previa social renovada ([`public/og-image.png`](public/og-image.png)):** reemplazada la foto de Jai por la tarjeta oficial con **La Freqüencia** y el icono `gemini.svg.svg`, junto con [`robots.ts`](src/app/robots.ts), [`sitemap.ts`](src/app/sitemap.ts) y guía paso a paso en [`docs/INDEXACION-SEO.md`](docs/INDEXACION-SEO.md).
- **Resiliencia y protocolos de emergencia:** *circuit breakers* (`src/lib/resilience.ts`), degradación elegante y playbooks en [`docs/PROTOCOLOS-EMERGENCIA.md`](docs/PROTOCOLOS-EMERGENCIA.md).
- **Programa QA ISO/IEC 25010 & 27001 y compuerta en rama `test`:** 13 dominios automatizados, benchmark real `ffmpeg`, `.coderabbit.yaml` y `.github/workflows/test-gate.yml` bloqueando el paso a producción ante cualquier fallo o CVE crítico/alto.
- **Repositorios independientes publicados:**
  - Sistema de Diseño: [`Lott-Campuzano/frequencia-design-system`](https://github.com/Lott-Campuzano/frequencia-design-system)
  - Programa de Pruebas y Seguridad: [`Lott-Campuzano/frequencia-security-qa`](https://github.com/Lott-Campuzano/frequencia-security-qa)

---

## [2.4.2] — 2026-12-13

### Tono familiar mexicano sin insultos (audiencia amplia)
- Eliminados insultos y modismos altisonantes (`güey`, `wey`, `cabrón`/`cabrona`, `pendejo`/`pendeja`, `no mames`, `desmadre`, `pedo`, `al chile`) en guiones, prompts, perfiles, Edge Functions, semillas SQL y página [`/historia`](src/app/historia/page.tsx).
- Sustituidos por **modismos mexicanos familiares y cercanos** (`¡Changos!`, `¡Chispas!`, `¡No manches!`, `¡Órale!`, `¡Híjole!`, `¡A poco!`, `¡Ora!`, `Ash...`, `¡Qué oso!`, `¡Qué bárbaro/bárbara!`, `compa`, `carnal/carnala`, `amiga/amigo`), manteniendo la carrilla amistosa y el **género gramatical exacto** (Sari en femenino; Xander, Jai y Bry en masculino) aptos para toda la familia.
- **Filtro automático en [`sanitizeSpokenText`](src/lib/elevenlabs.ts):** además de guiar al LLM desde el prompt, el sanitizador reemplaza automáticamente cualquier palabra altisonante que llegara a colarse antes de enviarla a ElevenLabs.

### Noticias expandidas con punto de vista propio y temas/eventos en México por locutor
- Actualizados [`src/lib/dialogue-prompt.ts`](src/lib/dialogue-prompt.ts), [`src/lib/radio.ts`](src/lib/radio.ts), [`src/lib/ai.ts`](src/lib/ai.ts) y [`supabase/functions/_shared/radio.ts`](supabase/functions/_shared/radio.ts) para que los locutores **no solo suelten un titular**, sino que **desarrollen la noticia o evento real**, compartan **su punto de vista personal** y cuenten **por qué les gusta** ese medio o tema (ampliando `rutina_libre` a 45–75 s y monólogos a 25–35 s con `max_tokens: 360`).
- Ampliado el motor [`host-topics-core.ts`](src/lib/host-topics-core.ts) y [`host-topics.ts`](src/lib/host-topics.ts) con consultas dedicadas de eventos y profundidad (`eventsAndDeepDiveQuery`), guías de motivación personal (`passionAngle`) y extracción de `<description>` en Google News RSS:
  - **Jai:** festivales y eventos de animación, cine retro, serigrafía e ilustración en México (`Pixelatl`, `Cineteca Nacional`, festivales de cine/animación, `r/animation`, `r/retrogaming`).
  - **Xander:** videojuegos e historias detrás de su desarrollo, películas y series de ciencia ficción/cyberpunk, y noticias del mundo de la programación y software libre (`r/programming`, `r/gamedev`, `videojuegos.fandom.com`).
  - **Sari:** cultura del café mexicano y ferias de especialidad, deportes de contacto/boxeo en México, convenciones de anime y arte expresionista.
  - **Bry:** jardines botánicos, conservación de flora/fauna mexicana, festivales de muralismo y arte urbano, y arte digital en Linux.

---

## [2.4.1] — 2026-12-12

### Corrección de audio roto, sintético y "voz de ardilla" en transiciones e intervenciones
- **Causa raíz principal resuelta en [`src/lib/audio-stitch.ts`](src/lib/audio-stitch.ts)**:
  - **Canal Mono vs. Joint Stereo ("voz de ardilla"):** ElevenLabs (`mp3_44100_128`) devuelve MPEG-1 Layer III **Mono (`0xC0`/`0xC4`, 1 canal)**, pero `silentFrames()` insertaba silencios **Joint Stereo (`0x40`, 2 canales)** entre turnos. El cambio de topología de canales a mitad del stream (especialmente conectado a `AudioContext.createMediaElementSource`) hacía que los decodificadores reprodujeran al doble de velocidad y +1 octava ("voz de ardilla") o se cortaran en cada cambio de turno. Ahora `parseMp3Frame` lee `channelMode` y `silentFrames()` genera silencios con el **mismo modo de canal, versión MPEG, frecuencia y bitrate** que el audio real, sin anteponer jamás silencio al turno 0.
  - **Corrupción del *bit reservoir* MP3 (`main_data_begin`) en transiciones:** cuando `pausa_previa_ms < 0` (frecuente en `interrupcion_cambio`), `trimStartMs()` amputaba frames iniciales dejando punteros `main_data_begin > 0` leyendo los bytes del locutor anterior → chirridos metálicos/sintéticos y primeras sílabas cortadas. Ahora una pausa negativa une turnos a ras (`0 ms`) sin cortar frames, y `trimStartMs()` respeta fronteras `main_data_begin === 0`.
  - **Limpieza de cabeceras `Xing` / `Info` / `VBRI`, etiquetas APEv2 y validación de sincronía encadenada:** evita que el frame `Info` de LAME del primer turno (a veces de 32 kbps) arruine la duración reportada en `<audio>` o contamine el `template`, ignora falsos syncs (`0xFF 0xE?`) en basura inicial y omite clips con tasa o canales incompatibles.
- **Prosodia limpia entre locutores ([`src/lib/dialogue.ts`](src/lib/dialogue.ts) y [`src/lib/elevenlabs.ts`](src/lib/elevenlabs.ts)):** `previous_text` y `next_text` ahora solo se envían cuando el turno adyacente pertenece al **mismo locutor** y se omiten en `eleven_v3`/`v4` (donde ElevenLabs no soporta request stitching). También se corrigió el manejo de `0` explícito con `Number.isFinite`.
- **Cierre completo de intervenciones ([`src/hooks/use-radio-engine.ts`](src/hooks/use-radio-engine.ts)):** el crossfade anticipado (`remaining <= 3.4 s`) ahora aplica solo a canciones; las intervenciones y transiciones de voz terminan íntegras hasta `ended` en lugar de cortarse los últimos ~3 s.
- **Presets seguros de voz ([`src/lib/locutors.ts`](src/lib/locutors.ts), [`src/lib/seed.ts`](src/lib/seed.ts), [`src/components/admin/admin-hosts.tsx`](src/components/admin/admin-hosts.tsx), [`0001_init.sql`](supabase/migrations/0001_init.sql)):** `speed` por defecto en `1.00x` y `style_exaggeration` en `0.10`–`0.14` (con aviso preventivo en `/admin → Locutores` cuando `style > 0.35`, `stability < 0.40` o `speed > 1.08`).

### Limpieza open source, endurecimiento de Edge Functions y documentación por qué/cómo/cuándo
- Eliminadas las referencias a proyectos privados en las 7 migraciones SQL ([`0001_init.sql`](supabase/migrations/0001_init.sql)–[`0007_host_topics.sql`](supabase/migrations/0007_host_topics.sql)) y añadidos encabezados explicando RLS, mínimo privilegio, índices y retención.
- Endurecidas las Edge Functions públicas [`get_now_playing`](supabase/functions/get_now_playing/index.ts) y [`get_queue`](supabase/functions/get_queue/index.ts) para seleccionar únicamente columnas públicas de `hosts` (sin filtrar `personality_prompt` ni `elevenlabs_voice_id`), y alineada [`generate_host_segment`](supabase/functions/generate_host_segment/index.ts) con los 5 parámetros de ElevenLabs v2/v3/v4.
- Documentación del *por qué / cómo / cuándo* añadida a infraestructura y capas base ([`next.config.ts`](next.config.ts), [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml), [`src/lib/supabase.ts`](src/lib/supabase.ts), [`src/lib/local-store.ts`](src/lib/local-store.ts), [`src/app/layout.tsx`](src/app/layout.tsx), [`src/components/player-provider.tsx`](src/components/player-provider.tsx) y [`src/components/spectrogram.tsx`](src/components/spectrogram.tsx)).
- Suite unitaria ampliada a **12 pruebas** en [`scripts/unit-tests.mjs`](scripts/unit-tests.mjs) verificando uniformidad Mono/44.1 kHz, limpieza `Xing`/`Info`, falsos syncs, `main_data_begin` y rechazo de clips incompatibles.

### Pendiente / hoja de ruta (`v2.5.0`)
- Integrar el endpoint nativo `POST /v1/text-to-dialogue` de ElevenLabs cuando el usuario active `ELEVENLABS_MODEL=eleven_v3` o `eleven_v4` para generar diálogos multi-voz con interrupciones encimadas reales en una sola petición sin empalme manual.

---

## [2.4.0] — 2026-12-12

### Proxy de audio universal y detección automática de duración (`audio-meta` + `/api/audio-proxy`)
- Nuevo módulo puro sin dependencias [`src/lib/audio-meta.ts`](src/lib/audio-meta.ts):
  - Normaliza automáticamente enlaces compartidos de **Google Drive** (`/file/d/...`, `/open?id=...`), **Dropbox** (`dl=0` → `raw=1`), **OneDrive / SharePoint**, **GitHub** (`/blob/` → `raw.githubusercontent.com`), **Cloudflare R2**, **Supabase Storage**, **S3** y cualquier URL HTTP(S) directa, con protección SSRF (`isSafePublicAudioUrl`).
  - Parser binario vía **HTTP Range** (sin descargar archivos completos ni depender de `ffmpeg`) que detecta la duración real en **MP3 CBR y VBR (`Xing`/`Info`/`VBRI`)** —incluyendo salto automático de carátulas **ID3v2 grandes (>131 KB)**—, **WAV**, **FLAC**, **M4A/MP4 (`mvhd` al inicio o al final)** y **OGG (Vorbis/Opus)**.
  - Rechaza páginas `text/html` (como archivos privados de Google Drive) con aviso claro en lugar de pasar HTML al `<audio>`.
- Proxy *same-origin* seguro [`GET/HEAD /api/audio-proxy?songId=<uuid>`](src/app/api/audio-proxy/route.ts) con soporte `Range`/`206`, normalización de `Content-Type` y validación SSRF sobre redirecciones; resuelve problemas de CORS en buckets de Cloudflare R2 y en enlaces de Drive/Dropbox/OneDrive.
- **Corrección crítica en el motor de audio ([`src/hooks/use-radio-engine.ts`](src/hooks/use-radio-engine.ts))**: los eventos `loadedmetadata`, `durationchange`, `timeupdate` y `ended` ahora escuchan ambos decks (`audioA` y `audioB`), eliminando el bug donde la primera canción quedaba congelada en `0:00 / 0:30` al alternar de deck; maneja `Infinity`/`NaN` y precarga automáticamente las duraciones reales antes de pulsar Play.
- Nuevos endpoints y mejoras en [`/admin → Canciones`](src/components/admin/admin-songs.tsx):
  - `POST /api/admin/probe-audio`: auto-detección y normalización instantánea al pegar cualquier enlace externo (debounced + botón **Detectar** + respaldo automático al guardar en `POST/PATCH /api/admin/songs`).
  - `POST /api/admin/songs/sync-durations`: botón **"Sincronizar duraciones"** en 1 clic para recalcular todas las canciones existentes en Supabase.
  - `POST /api/songs/duration`: auto-curación verificada en servidor (solo recibe `songId`, valida y persiste la duración real en Supabase).

### Estabilidad de OpenAI, ElevenLabs, Supabase Storage y diagnóstico en vivo
- Subida de MP3 de voz en [`src/lib/storage.ts`](src/lib/storage.ts) migrada de `Blob` a Node `Buffer` (`storeVoiceAudioDetailed`), evitando fallos silenciosos en Node 22/Vercel y reportando errores reales de Storage.
- Nuevo cliente HTTP puro [`src/lib/elevenlabs.ts`](src/lib/elevenlabs.ts): `.trim()` en claves/Voice IDs, reintento automático ante `HTTP 429`/`5xx`, extracción exacta de errores JSON (`401`, `402`, `404`, `429`) y soporte de modelos v2/v4.
- Concurrencia de turnos en [`src/lib/dialogue.ts`](src/lib/dialogue.ts) reducida de `4 → 2` (compatible con el límite del plan Free de ElevenLabs), prioridad de Voice IDs reales de Supabase sobre placeholders en variables de entorno ([`src/lib/locutors.ts`](src/lib/locutors.ts)) y `maxDuration = 60` en [`/api/segment`](src/app/api/segment/route.ts).
- Nuevo endpoint [`POST /api/admin/ai-test`](src/app/api/admin/ai-test/route.ts) y botón **"Probar APIs en vivo"** en [`/admin → Locutores IA`](src/components/admin/admin-dialogue.tsx): prueba en segundos OpenAI, síntesis TTS real de las 4 voces en ElevenLabs, subida a Supabase Storage con reproductor `<audio>` y `HEAD`/CORS de canciones en R2.

### Voces naturales de compas mexicanos y controles completos de ElevenLabs en `/admin`
- Rediseño de prompts ([`src/lib/dialogue-prompt.ts`](src/lib/dialogue-prompt.ts) y [`src/lib/radio.ts`](src/lib/radio.ts)) y sanitizador [`sanitizeSpokenText`](src/lib/elevenlabs.ts):
  - **Género gramatical explícito** (`DialogueLocutor.gender`): **Sari** siempre en femenino (*pendeja, cabrona, mandona, intensa, loca, doña perfecta*); **Xander, Jai y Bry** siempre en masculino (*pendejo, cabrón, menso, loco, terco*), más modismos reales (`güey` con diéresis, `ora`, `no mames`, `ash`) **solo en tono burlón de compas**.
  - Dinámica de **carrilla burlona entre compas mexicanos** (rematar anécdotas tristes o penosas con humor entre amigos, falsa indignación, exageración absurda cotidiana, réplica rápida, remates secos de Jai y analogías de Bry) con prohibición explícita de jerga streamer, insultos secos/agresivos y risas escritas robóticas (`jajaja`, `pfff`, `*cof*`, `mmmjum`).
  - **Soporte nativo para `eleven_v3` / `eleven_v4` (`modelSupportsAudioTags`):** si se configura `ELEVENLABS_MODEL=eleven_v3`, habilita automáticamente audio tags vocales reales (`[scoffs]` para tronar la boca / incredulidad, `[sighs]` para fastidio, `[chuckles]`/`[snorts]`/`[laughs]` para risas burlonas) y ajusta `stability` a los modos discretos de v3 (`0.0 / 0.5 / 1.0`); en `eleven_multilingual_v2` limpia corchetes automáticamente y usa ritmo hablado + continuidad prosódica (`previous_text` y `next_text`).
- Los **5 parámetros reales de ElevenLabs** ahora son editables por locutor en [`/admin → Locutores`](src/components/admin/admin-hosts.tsx) (`stability`, `style_exaggeration`, `similarity_boost`, `speed` 0.70x–1.20x y `use_speaker_boost`), con **3 presets de 1 clic** (*Compas natural*, *Tranquilo / nocturno*, *Más energía*) y sincronización inmediata hacia segmentos individuales y diálogos.
- Suite unitaria ampliada a **11 pruebas** en [`scripts/unit-tests.mjs`](scripts/unit-tests.mjs) (incluyendo servidores HTTP mock para ElevenLabs `429`/`402`, Range `206` con ID3v2 de 160 KB, rechazo HTML, `sanitizeSpokenText` y género gramatical).

---

## [2.3.0] — 2026-12-11

### Página de Anuncios (`/anuncios`) y convocatoria de talento
- Nueva página [`/anuncios`](src/app/anuncios/page.tsx) accesible desde la barra de navegación y el pie de página.
- Primer anuncio publicado: convocatoria abierta y honesta (sin presupuesto, licencia MIT) buscando 12 perfiles clave:
  - Diseñadores gráficos, diseñadores de interfaz (UI/UX), moderadores, artistas nuevos, mantenedores del proyecto, desarrolladores Frontend y Backend, equipo legal de derechos de autor, patrocinadores, usuarios beta, ingeniería de audio/sonido y curación musical/comunidad.
- Formulario interactivo conectado a `POST /api/submissions` → `public.submissions` (`kind = 'talent'`), con preselección de rol y moderación en `/admin`.
- Migración [`0006_talent_submissions.sql`](supabase/migrations/0006_talent_submissions.sql) para almacenar postulaciones de talento en Supabase.

### Motor de temas reales por identidad, origen y vida cotidiana (`host_topics`)
- Nuevo módulo [`src/lib/host-topics.ts`](src/lib/host-topics.ts) conectado tanto a intervenciones individuales ([`src/lib/segment.ts`](src/lib/segment.ts)) como a diálogos entre locutores ([`src/lib/dialogue.ts`](src/lib/dialogue.ts)) y al refresco de contexto ([`src/lib/local-context.ts`](src/lib/local-context.ts)).
- Fuentes reales gratuitas alineadas a los intereses y bocetos de los 4 locutores:
  - **Xander** (*San José Chalmita, Zumpahuacán*): Arch/Kali/Gentoo, ciberseguridad, neofuturismo, cyberpunk, cyber sigilism, Nothing/CMF, Moondrop/Koss y ThinkPad (Google News, Reddit, Cyberpunk Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Sari** (*Colonia Ixtapita, Ixtapan de la Sal*): deportes de contacto, café de especialidad, lado otaku, vintage, expresionismo y KPI/Ingeniería Industrial (Google News, Reddit, Jikan anime, Anime Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Jai** (*San José Tenería, Tenancingo*): animación 2D/tradicional, cine, videojuegos, anime, serigrafía, audiófilo, rock y ESP32/MicroPython/robots sumo (Google News, Reddit, Jikan anime, Kaiju No. 8 & Videojuegos Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Bry** (*Zacanguillo, Coatepec Harinas*): botánica/plantas/animales, graffiti/muralismo floral, arte digital, Debian/Pop!_OS/CachyOS/Ubuntu Studio y rap/urbano (Google News, Reddit, iNaturalist Edomex, Hip-Hop Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
- Tabla `public.host_topics` con RLS y limpieza `pg_cron` ([`0007_host_topics.sql`](supabase/migrations/0007_host_topics.sql)), rotación sin repetir (`selectLeastUsedTopic`), conector opcional `GOOGLE_MAPS_API_KEY` y endpoint de administración [`/api/admin/topics`](src/app/api/admin/topics/route.ts).
- Adopción oficial de nombres en clave de **Kaiju No. 8** únicamente para versiones mayores (`v1.0.0 "Kafka Hibino"`, `v2.0.0 "Mina Ashiro"` y futuras `v3.0.0+`).

---

## [2.2.0] — 2026-12-11

### Diseño simplificado, tipografía y color por locutor
- Se limpió la interfaz para hacerla más directa y ligera (sin textura de placa, sin etiquetas técnicas decorativas, sin `140.1` y sin el ícono de radio).
- Se eliminaron los nombres de bloques: ahora cada turno muestra únicamente el horario del locutor.
- Nueva tipografía: **Times New Roman** para titulares y **Inter / Helvetica** para el texto normal.
- **Color de acento dinámico por locutor** en toda la web (`data-host` en `<html>`), tanto en modo claro como en modo oscuro:
  - **Sari:** rojo carmesí
  - **Bry:** verde botánico
  - **Jai:** azul cobalto
  - **Xander:** vino tinto
- Se actualizaron los retratos cuadrados en la lista de locutores debajo del reproductor (incluyendo [`public/hosts/xander-avatar.jpg`](public/hosts/xander-avatar.jpg)) para que los cuatro aparezcan como retratos consistentes.
- Se reescribió [`README.md`](README.md) aclarando autoría de Lott Campuzano, carácter ficticio de los personajes/historia, funcionamiento, cómo se hizo y tabla de versionado.

---

## [2.1.0] — 2026-12-11

### Corrección de despliegue en Vercel
- Se agregó [`vercel.json`](vercel.json) declarando `"framework": "nextjs"` para resolver el error `No entrypoint found in "/vercel/build"` al migrar despliegues creados sobre la v1 estática (`server.js`).
- Se ajustó [`next.config.ts`](next.config.ts) para activar `output: "standalone"` solo fuera de Vercel (Docker/local), evitando conflictos con el empaquetado nativo de Vercel.

### Rediseño completo de la interfaz (estilo iPod + tema día/noche)
- Se limpió la web de textos de relleno y bloques decorativos innecesarios para dejar una experiencia directa y hecha a mano.
- Nuevo reproductor principal estilo **iPod** ([`src/components/ipod-player.tsx`](src/components/ipod-player.tsx)):
  - **Lado izquierdo:** nombre de canción, artista/ciudad, espectrograma en tiempo real conectado al `AnalyserNode` de Web Audio ([`src/components/spectrogram.tsx`](src/components/spectrogram.tsx)), barra de progreso interactiva y controles (anterior, play/pausa, siguiente, silencio y volumen).
  - **Lado derecho:** carátula de la canción (autogenerada con [`src/components/cover-art.tsx`](src/components/cover-art.tsx) cuando no tiene imagen) y fotografía del locutor cuando está hablando al aire.
- Nueva sección inferior en dos columnas:
  - **Izquierda ([`src/components/upcoming-songs.tsx`](src/components/upcoming-songs.tsx)):** lista de canciones siguientes clicables para que el oyente elija la que quiera poner.
  - **Derecha ([`src/components/host-list.tsx`](src/components/host-list.tsx)):** lista de los 4 locutores con su foto y horario para cambiar de turno.
- **Tema claro y oscuro dinámico** ([`src/components/theme-toggle.tsx`](src/components/theme-toggle.tsx) + script pre-hidratación en [`src/app/layout.tsx`](src/app/layout.tsx)): claro automáticamente de día (07:00–18:59), oscuro de noche (19:00–06:59), con botón opcional en la navbar para alternar manualmente.
- Se crearon 4 retratos base en `public/hosts/` (`sari.svg`, `bry.svg`, `jai.svg`, `xander.svg`).

### Backend, Supabase y seguridad
- Se completaron las migraciones `0001_init.sql` a `0005_covers_and_photos.sql` en Supabase (11 tablas con RLS activo, 3 buckets públicos `songs`, `voice_segments` y `media`, funciones RPC y tareas `pg_cron`).
- Se corrigió una alerta de seguridad de Supabase (`SECURITY DEFINER` ejecutable por `anon`/`authenticated` en `public.refresh_artist_stats()`).
- Se agregaron `songs.cover_url` y `hosts.photo_url`, el endpoint seguro [`POST /api/admin/upload-image`](src/app/api/admin/upload-image/route.ts) con validación por *magic bytes* (JPG/PNG/WebP, máx. 5 MB), y el conector opcional de navegador [`src/lib/supabase-browser.ts`](src/lib/supabase-browser.ts).
- Se corrigió la resolución de bloque y patrocinador al elegir manualmente otro locutor (`resolveBlockForHost`) y se priorizó el género del locutor en la cola de reproducción.
- Se añadieron los scripts [`scripts/security-check.mjs`](scripts/security-check.mjs), [`scripts/load-test.mjs`](scripts/load-test.mjs) y [`scripts/k6-traffic.js`](scripts/k6-traffic.js).

### Docker y documentación
- [`Dockerfile`](Dockerfile) ahora usa `corepack`, genera los WAV demo durante el build para funcionar sin claves desde el primer arranque, crea carpetas de subidas de imágenes y usa `/api/health` en `HEALTHCHECK`.
- [`docker-compose.yml`](docker-compose.yml) marca `.env` como opcional para poder levantar la app de inmediato con `docker compose up --build`.
- Se reescribió toda la documentación (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/ARQUITECTURA.md` y guías en `docs/`).

---

## [2.0.1] — 2026-12-10

- Rediseño editorial inicial, diálogo entre dos locutores (`rutina_libre` e `interrupcion_cambio`), buzón de dedicatorias (`messages`) y páginas legales.
- Actualización de `zod` y `postcss`, y honeypot silencioso en formularios públicos.

---

## [2.0.0] "Mina Ashiro" — 2026-12-09

- Reescritura completa a Next.js 15 + React 19 + Tailwind + Supabase (migraciones `0001`–`0004` y Edge Functions Deno).
- Motor de audio con Web Audio API (crossfade entre dos elementos `<audio>`), generación de guiones con OpenAI / LM Studio, síntesis con ElevenLabs y panel `/admin`.
- Modo demo local automático (`.data/db.json` + WAVs sintetizados con `scripts/generate-demo-audio.mjs`).

---

## [1.0.0] "Kafka Hibino" — 2026-11-22 (Java Radio 140.1)

- Primera versión prototipo con servidor Node.js (`server.js`), frontend estático en `public/` (`index.html`, `styles.css`, `app.js`), música desde Google Drive y despliegue inicial en Render/Vercel.
