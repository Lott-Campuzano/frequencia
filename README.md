<div align="center">
<p align="center">
  <img src="docs/assets/gemini-svg.svg" alt="Icono oficial de La Freqüencia" width="100px" height="100px" />
</p>

# La Freqüencia

**Radio musical automatizada 100% en línea, hecha por Lott Campuzano.**  
Los personajes, los locutores y la historia del sitio son **ficticios**: 4 amigos conectados por videollamada o audiollamada desde sus casas hablando de música independiente y temas que les apasionan (sin cabina física).

[![versión](https://img.shields.io/badge/versi%C3%B3n-3.0.0-e85d04?style=flat-square)](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.0.0)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Tailwind + Motion](https://img.shields.io/badge/Tailwind%20%2B-Framer%20Motion-0ea5e9?style=flat-square)](https://github.com/Lott-Campuzano/frequencia-design-system)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-1f6e3f?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![ISO QA](https://img.shields.io/badge/ISO%2025010%2F27001-0%20CVE-16a34a?style=flat-square)](https://github.com/Lott-Campuzano/frequencia-security-qa)
[![licencia](https://img.shields.io/badge/licencia-MIT-2ea043?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2ea043?style=flat-square)](CONTRIBUTING.md)

</div>

> **Créditos:** este proyecto fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

<p align="center">
  <img src="public/og-image.png" alt="La Freqüencia — Radio independiente en línea" width="100%" />
</p>

---

## Ecosistema modular (Repositorios independientes v3.0.0)

Para que la comunidad pueda reciclar la ingeniería de **La Freqüencia** en otros proyectos web, dos pilares clave viven en repositorios independientes y conectados con este proyecto:

- **Sistema de Diseño táctil (Tailwind CSS + Framer Motion):** [`Lott-Campuzano/frequencia-design-system`](https://github.com/Lott-Campuzano/frequencia-design-system) — presets Claro/Oscuro reactivos, tipografías Google Fonts (base `Times New Roman` + `Inter`, cero `Helvetica`), componentes con física de resorte y `LocutorSealBadge`.
- **Programa de Pruebas, Seguridad ISO y Anti-Malware:** [`Lott-Campuzano/frequencia-security-qa`](https://github.com/Lott-Campuzano/frequencia-security-qa) — 13 dominios ISO/IEC 25010 & 27001, escáner Magic Bytes / Anti-SSRF / Supply Chain (`fq-malware-scan`), benchmark multimedia `<800 ms`, plantillas CodeRabbit y compuerta CI en rama `test`.

---

## Novedades principales de la versión `v3.0.0` ("Reno Ichikawa")

- **Reproducción ultrarrápida (`<800 ms`) y pipeline anti-malware:** ingesta estricta (`.mp3`, `.wav`, `.ogg`, `.flac` hasta 200 MB; portadas `.jpg`, `.jpeg`, `.png`, `.webp` hasta 10 MB con `.svg` estrictamente prohibido en subidas), resolutor obligatorio de enlaces externos (Google Drive, OneDrive, GitHub, Cloudflare R2), validación por **Magic Bytes**, cuarentena `/uploads/quarantine/`, maestros privados `/storage/masters/`, protección **Anti-SSRF** y transcodificación automática con `ffmpeg` a **OPUS 128k VBR**, **OPUS 96k** (red lenta), **HLS AAC 128k** (primer chunk de 2 s + chunks de 6 s para Safari/iOS), normalización `-14 LUFS`, `waveform.json` ligero y portadas `cover-800.webp` / `cover-200.webp` sin EXIF. El reproductor **jamás** sirve el binario original.
- **Continuidad en móvil y reproductor flotante externo:** integración completa con **Media Session API** para seguir reproduciendo con la pantalla bloqueada o la app minimizada (deteniéndose únicamente al cerrar el navegador) + mini-reproductor flotante personalizable con **Document Picture-in-Picture** en navegadores compatibles (Chromium escritorio).
- **Efectos ambientales de llamada desde casa:** caídas accidentales en escritorio, micro-cortes de señal en cambios de turno, ladridos de mascotas a lo lejos e interrupciones cotidianas que refuerzan la naturalidad de 4 amigos en llamada.
- **Interfaz personalizable nivel Awwwards (cero "IA Slop"):** 6 presets reactivos a **Claro y Oscuro** (*Editorial Clásico*, *Material You*, *Liquid Glass*, *Apple Music*, *Spotify*, *SoundCloud*), controles granulares de transparencia, fondos, geometría, acento con auto-contraste WCAG AA y combinaciones **Google Fonts** respetando `Times New Roman` + `Inter` (cero `Helvetica`). Se eliminó el tema dinámico por locutor y se creó el distintivo editorial **`LocutorSealBadge`**.
- **Experiencia `Rewind` sin cuentas (`/rewind`):** resumen estilo Spotify Wrapped (locutor más escuchado, tiempo total acumulado y géneros/secciones favoritas) usando únicamente un hash HMAC-SHA256 de la IP de escucha, sin cuentas ni datos personales.
- **Identidad unificada `Locutor` / `Locutores` y sección `Nosotros` (`/historia`):** historias profundas de **Bry, Sari, Jai y Xander**, soporte en Supabase Storage (`locutores`) y favicon oficial [`gemini.svg.svg`](public/gemini.svg.svg).
- **Panel de administración integral (`/admin`):**
  - Alta, edición, activación/desactivación y borrado de **locutores temporales o permanentes** + generador de biografías con OpenAI.
  - Edición de metadatos de canciones sin resubir audio y **eliminación en cascada por artista** (base de datos + archivos en almacenamiento).
  - Gestor de anuncios publicados en `/anuncios`.
  - Se añadió un **bot de moderación** para dedicatorias y anuncios de negocios, con gestor en tiempo real de términos prohibidos.
  - Panel de **Emergencia** con *kill switches* en vivo (`maintenance_mode`, `voice_ai_enabled`, `dedications_enabled`, `ingest_enabled`, `moderation_strict`).
- **SEO, vista previa social renovada y resiliencia:** nueva tarjeta Open Graph ([`public/og-image.png`](public/og-image.png)) con **La Freqüencia** y `gemini.svg.svg`, `robots.txt`, `sitemap.xml`, *circuit breakers*, protocolos de emergencia y compuerta CI en rama **`test`** con 13 dominios ISO 25010/27001 y **cero CVE críticos/altos**.

---

## Seguridad y umbral de bloqueo por IP (Resumen)

- **Login `/admin` (`POST /api/admin/login`):** **5 intentos fallidos en 15 minutos -> bloqueo temporal de 15 minutos por IP** (persistido en `public.ip_rate_limits` + memoria).
- **Ingesta multimedia:** **1 archivo o enlace por minuto por IP** (máx. 200 MB audio / 10 MB portada).
- **RLS estricto (*fail-closed*)** en todas las tablas privadas de Supabase, sanitización anti-XSS/SQLi/phishing, Magic Bytes, Anti-SSRF, cabeceras CSP/HSTS/nosniff/XFO y auditoría `0 CVE`.
- Detalle completo en [`SECURITY.md`](SECURITY.md) y [`docs/PROTOCOLOS-EMERGENCIA.md`](docs/PROTOCOLOS-EMERGENCIA.md).

---

## Resultados del Benchmark de Audio y Portadas (`<800 ms`)

<!-- BENCHMARK_TABLE_START -->
| Caso de prueba | Peso original | Peso servido (OPUS 128k / WebP 800) | Reducción | Primer chunk (`2 s` / WebP) | Inicio antes (4G 10 Mbps) | Inicio después (`<800 ms`) |
|---|---:|---:|---:|---:|---:|---:|
| **1. Archivo WAV 80 MB** | 80.08 MB | 7.93 MB | **-90.1 %** | 34.7 KB | 64,061 ms | **92 ms** |
| **2. Imagen PNG 5 MB** | 5.04 MB | 141.2 KB | **-97.3 %** | 141.2 KB | 4,032 ms | **155 ms** |
| **3. Enlace público GitHub (`blob -> raw`)** | 750.0 KB | 599.2 KB | **-20.1 %** | 22.9 KB | 586 ms | **83 ms** |
| **4. Enlace público Google Drive** | 11.78 MB | 1.16 MB | **-90.2 %** | 34.7 KB | 9,421 ms | **92 ms** |
<!-- BENCHMARK_TABLE_END -->

Arquitectura detallada del pipeline y reglas de formatos en [`docs/PIPELINE-AUDIO.md`](docs/PIPELINE-AUDIO.md).

---

## Cómo correrlo en local

### 1. Modo demo (sin llaves ni servicios externos)

```bash
pnpm install --frozen-lockfile
pnpm audio:demo
pnpm dev
```

Abre `http://localhost:3000`. Funciona con el catálogo local en `.data/db.json` y audios de prueba para explorar o contribuir sin crear cuentas externas.

### 2. Con Supabase y claves reales

Copia [`.env.example`](.env.example) a `.env.local` (o agrégalas en Vercel):

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`
- `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` para `/admin`
- `OPENAI_API_KEY` (guiones, biografías de locutores y bot de moderación)
- `ELEVENLABS_API_KEY` (y opcionalmente `ELEVENLABS_MODEL=eleven_v3`)
- `GOOGLE_MAPS_API_KEY` *(opcional: si no se define, usa OpenStreetMap gratis)*

Ejecuta las migraciones SQL en orden desde [`supabase/migrations/`](supabase/migrations/) (`0001_init.sql` a `0008_v3_locutores_security_rewind.sql`).

### 3. Con Docker (`ffmpeg` + cuarentena aislada) y Tailscale

```bash
docker compose up --build -d
tailscale serve --bg 3000
```

---

## Versiones y nombres en clave (Kaiju No. 8)

Todas las versiones publicadas viven en [**Releases / Versiones**](https://github.com/Lott-Campuzano/frequencia/releases), [`CHANGELOG.md`](CHANGELOG.md) y `git notes`.

> **Convención de nombres:** únicamente las **versiones mayores** (`v1.0.0`, `v2.0.0`, `v3.0.0`…) llevan el nombre de un personaje de **Kaiju No. 8**. Las versiones menores y parches no llevan nombre en clave.

| Versión | Nombre clave (solo mayores) | Fecha | Resumen | Notas |
| --- | --- | --- | --- | --- |
| [**`v3.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.0.0) | **Reno Ichikawa** | 2026-12-16 | Blindaje integral ISO 25010/27001 + 0 CVE + bloqueo IP (5 intentos/15 min), pipeline ultrarrápido `<800 ms` (OPUS/HLS/WebP + Magic Bytes + cuarentena + Anti-SSRF), `Locutor`/`Locutores`, favicon `gemini.svg.svg`, `og-image.png`, historias profundas en `Nosotros`, efectos domésticos en llamada, continuidad móvil + Document PiP, `Rewind` por IP, UI personalizable Tailwind + Motion (6 presets Claro/Oscuro sin Helvetica + `LocutorSealBadge`), panel `/admin` integral (locutores dinámicos, cascada por artista, anuncios, bot de moderación, kill switches), compuerta en rama `test` y 2 repositorios independientes. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.0.0) |
| [**`v2.4.2`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.2) | — | 2026-12-13 | Tono 100% familiar mexicano, noticias expandidas con opinión personal y nuevas fuentes de eventos en México. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.2) |
| [**`v2.4.1`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.1) | — | 2026-12-12 | Fix de audio roto, sintético y "voz de ardilla" en transiciones e intervenciones + endurecimiento de Edge Functions. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.1) |
| [**`v2.4.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.0) | — | 2026-12-12 | Proxy de audio universal + detección automática de duración vía HTTP Range + diagnóstico en vivo y 5 parámetros de voz. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.0) |
| [**`v2.3.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) | — | 2026-12-11 | Página `/anuncios`, motor de temas reales por locutor y convención Kaiju No. 8. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) |
| [**`v2.2.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) | — | 2026-12-11 | Interfaz simplificada editorial y retratos cuadrados. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) |
| [**`v2.1.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) | — | 2026-12-11 | Reproductor estilo iPod con espectrograma en vivo y tema día/noche automático. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) |
| [**`v2.0.1`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) | — | 2026-12-10 | Diálogos entre locutores, dedicatorias, honeypot y páginas legales. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) |
| [**`v2.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) | **Mina Ashiro** | 2026-12-09 | Reescritura completa a Next.js 15 + React 19 + Supabase + Web Audio API + panel `/admin`. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) |
| [**`v1.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) | **Kafka Hibino** | 2026-11-22 | Primer prototipo (`Java Radio 140.1`) en Node.js. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) |

**Próximas versiones mayores reservadas:** `v4.0.0` **Kikoru Shinomiya** · `v5.0.0` **Soshiro Hoshina** · `v6.0.0` **Isao Shinomiya** · `v7.0.0` **Gen Narumi** · `v8.0.0` **Kaiju No. 8**.

Para consultar las notas detalladas por commit (`git notes`):

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 15
```

---

## Pruebas y documentación técnica completa

```bash
pnpm test:unit         # 10 pruebas unitarias (XSS, phishing, tono familiar, MP3 Mono, SSRF, Magic Bytes)
pnpm test:qa           # Suite de 13 dominios ISO/IEC 25010 & 27001 + Anti-Malware
pnpm test:benchmark    # Benchmark real ffmpeg (<800ms)
pnpm test:all          # Ejecuta unitarias + 13 dominios ISO
```

- [`CHANGELOG.md`](CHANGELOG.md) — historial completo de cambios.
- [`SECURITY.md`](SECURITY.md) — auditoría de seguridad, RLS y umbrales exactos de bloqueo por IP.
- [`docs/PIPELINE-AUDIO.md`](docs/PIPELINE-AUDIO.md) — streaming `<800 ms`, resolutor externo, `ffmpeg`, cuarentena y benchmarks.
- [`docs/PERSONALIZACION-UI.md`](docs/PERSONALIZACION-UI.md) — sistema de diseño personalizable, presets, Motion, favicon y reproductor externo.
- [`docs/INDEXACION-SEO.md`](docs/INDEXACION-SEO.md) — guía paso a paso de alta e indexación en Google Search Console y Bing + Open Graph.
- [`docs/PROTOCOLOS-EMERGENCIA.md`](docs/PROTOCOLOS-EMERGENCIA.md) — *kill switches*, *circuit breakers* y playbooks de contingencia/rollback.
- [`docs/QA-ISO-CVE.md`](docs/QA-ISO-CVE.md) — 13 dominios ISO 25010/27001, CodeRabbit, controles Malwarebytes, 0 CVE y compuerta en rama `test`.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — arquitectura general, rutas API y esquema SQL.
- [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md) — diálogos, parámetros ElevenLabs y diagnóstico en vivo.
- [`docs/CLOUDFLARE-MUSICA.md`](docs/CLOUDFLARE-MUSICA.md) — guía de Cloudflare R2 y enlaces externos.
- [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md) — despliegue y variables en Vercel.
- [`docs/SUPABASE-SETUP.md`](docs/SUPABASE-SETUP.md) — migraciones (`0001`–`0008`), RLS, buckets y Edge Functions.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md) — operación del día a día.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — guía para colaborar y usar `git notes`.

Licencia [MIT](LICENSE).
