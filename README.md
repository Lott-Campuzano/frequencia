<div align="center">
<p align="center">
  <img src="docs/assets/gemini-svg.svg" alt="Icono oficial de La Freqüencia" width="100px" height="100px" />
</p>

# La Freqüencia

**Radio musical automatizada 100% en línea, hecha por Lott Campuzano.**  
Los personajes, los locutores y la historia del sitio son **ficticios**: 4 amigos conectados por videollamada o audiollamada desde sus casas hablando de música independiente y temas que les apasionan (sin cabina física).

[![versión](https://img.shields.io/badge/versi%C3%B3n-3.1.1-e85d04?style=flat-square)](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.1.1)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Nostalgia UI](https://img.shields.io/badge/Nostalgia%20UI-20%20Presets-0ea5e9?style=flat-square)](https://github.com/Lott-Campuzano/nostalgia-ui)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-1f6e3f?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Behemoth QA](https://img.shields.io/badge/Behemoth%20ISO%20%2B%20E2E-0%20CVE-16a34a?style=flat-square)](https://github.com/Lott-Campuzano/behemoth)
[![licencia](https://img.shields.io/badge/licencia-MIT-2ea043?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2ea043?style=flat-square)](CONTRIBUTING.md)

</div>

> **Créditos:** este proyecto fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

<p align="center">
  <img src="public/og-image.png" alt="La Freqüencia — Radio independiente en línea" width="100%" />
</p>

---

## Ecosistema modular (Repositorios independientes v3.1.0)

Para que la comunidad pueda reciclar la ingeniería de **La Freqüencia** en otros proyectos web, dos pilares clave viven en repositorios independientes y conectados con este proyecto:

- **Nostalgia UI (Sistema de Diseño — Nostalgia Tailwind Engine + Motor Audaz + Fractal + Bokeh + Pigmento + Serifa):** [`Lott-Campuzano/nostalgia-ui`](https://github.com/Lott-Campuzano/nostalgia-ui) — 30 presets canónicos, validación algorítmica dual WCAG 2.1 AA (`>= 4.5:1`) + APCA (`|Lc| >= 60`), **Nostalgia Tailwind Engine** *(réplica integrada de utilidades CSS que elimina la dependencia externa de `tailwindcss`, basada en [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) de Tailwind Labs Inc. bajo licencia MIT)*, motor de animaciones propio **Audaz** *(reemplazo completo de Framer Motion con Motion Blur direccional acoplado a Bokeh `movimiento`, basado en [Framer Motion / Motion](https://github.com/motiondivision/motion) de Framer B.V. bajo licencia MIT)*, motor refractivo Fractal (24 cristales), Bokeh (7 modos), coreografía Awwwards en 3 capas y **19 Agent Skills** listas en `.agent/skills/`.
- **Behemoth (Programa Unificado de Pruebas E2E, Contraste WCAG/APCA, Seguridad ISO y Anti-Malware):** [`Lott-Campuzano/behemoth`](https://github.com/Lott-Campuzano/behemoth) — Playwright multi-pantalla, contraste dual WCAG/APCA, controles globales, 13 dominios ISO/IEC 25010 & 27001, escáner Magic Bytes / Anti-SSRF / Supply Chain (`behemoth-malware-scan` / `fq-malware-scan`), benchmark multimedia `<800 ms`, plantillas CodeRabbit y compuerta CI en rama `test`.

---

## Novedades principales de la versión `v3.1.0` & Nostalgia UI

- **Programación 24/7, intervenciones cada 6 canciones y pausa sin oyentes activos:** 4 turnos exactos de 6 h CDMX (`Xander 00:00–06:00`, `Sari 06:00–12:00`, `Bry 12:00–18:00`, `Jai 18:00–00:00`), cadencia musical ampliada de 3 → **6 canciones por intervención**, y puerta estricta de sesiones activas (si `activeListeners === 0`, la síntesis de voz/IA se pausa; cierre inmediato con `sendBeacon` + `pg_cron` para cero sesiones fantasma). Detalle completo en [`docs/PROGRAMACION-R2-24-7.md`](docs/PROGRAMACION-R2-24-7.md).
- **Pool de clips reciclables en Cloudflare R2 (`3 GB` + TTL `30d` / `24h`):** almacenamiento en `https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev` firmado con AWS SigV4 sin dependencias externas (`0 CVE`), reciclaje aleatorio de clips de audio y guiones de OpenAI entre oyentes, expiración automática (**30 días** reutilizables / **24 horas** noticias) y depuración automática al acercarse al tope de **3 GB**.
- **Nostalgia UI + Coreografía Awwwards + Liquid Glass real:** selector en vivo `data-theme="[id-del-tema]"` persistido en `localStorage` con los **20 presets históricos** + 6 estilos de radio (**Nothing** reemplaza a Apple Music, **Material You Expressive** real, motor refractivo `liquid-glass.js` SVG `feDisplacementMap`), verificación algorítmica WCAG AA `>= 4.5:1` en 52 paletas, base `Times New Roman` + `Inter` (cero `Helvetica`), seguridad espacial sin texto absoluto y [`LocutorSealBadge`](src/design-system/primitives.tsx).
- **Ingesta ultrarrápida `<800 ms` renovada en `/admin → Canciones`:** zonas drag-and-drop dedicadas (*"Arrastra tu audio o pega link de Drive / R2 / OneDrive / GitHub"* y *"Arrastra tu portada o pega link"*), tabla de procesamiento en vivo con formato original, peso original → optimizado, tiempo de conversión, estado **`"listo para radio"`** y vista previa `cover-200.webp` + monitor de cuota R2 (`3 GB`) en `/admin → Emergencia`.
- **Reproducción `<800 ms`, Anti-Malware, Rewind por IP, SEO y Panel Admin integral (v3.0.0+):** pipeline `ffmpeg` OPUS 128k/96k + HLS + `-14 LUFS` + `waveform.json`, Magic Bytes, cuarentena, Anti-SSRF, Media Session API en pantalla bloqueada + Document PiP en Chromium, `Rewind` sin cuentas, gestión dinámica de locutores, eliminación en cascada por artista, gestor de anuncios y **bot de moderación** en tiempo real.

---

## Capturas del proyecto (`v3.1.0` y `v3.0.0`)

### Versión `v3.1.0` — Nostalgia UI, Personalización, Presets y Panel `/admin`

#### Selector en vivo Nostalgia UI (`data-theme`) y controles granulares reactivos Claro/Oscuro

| Selector Nostalgia UI (26 temas + filtro por categoría + ratio AA) | Controles granulares (transparencia, textura, geometría, cursor y Google Fonts) |
| :---: | :---: |
| ![Selector Nostalgia UI v3.1.0](docs/assets/v3.1/v3.1-personalizacion-nostalgia-ui.png) | ![Controles granulares Nostalgia UI v3.1.0](docs/assets/v3.1/v3.1-personalizacion-controles-granulares.png) |

#### Estilos de radio v3.1.0 (Nothing reemplaza a Apple Music + Material You Expressive + Liquid Glass real)

| Editorial Clásico Oscuro (24/7 bloques de 6 h · c/6 canciones) | Nuevo estilo **Nothing** (OLED `#000` · `#D71921` · `Silkscreen`) |
| :---: | :---: |
| ![Inicio Editorial Oscuro v3.1.0](docs/assets/v3.1/v3.1-inicio-editorial-oscuro.png) | ![Preset Nothing v3.1.0](docs/assets/v3.1/v3.1-preset-nothing.png) |

| **Material You Expressive** (tokens tonales M3) | **Liquid Glass** (motor refractivo real `liquid-glass.js`) |
| :---: | :---: |
| ![Preset Material You Expressive v3.1.0](docs/assets/v3.1/v3.1-preset-material-you-expressive.png) | ![Preset Liquid Glass v3.1.0](docs/assets/v3.1/v3.1-preset-liquid-glass.png) |

| **Spotify Style** | **SoundCloud Style** |
| :---: | :---: |
| ![Preset Spotify v3.1.0](docs/assets/v3.1/v3.1-preset-spotify.png) | ![Preset SoundCloud v3.1.0](docs/assets/v3.1/v3.1-preset-soundcloud.png) |

#### Galería completa de los 20 presets obligatorios de Nostalgia UI (con Google Fonts reales)

<p align="center">
  <img src="docs/assets/v3.1/v3.1-nostalgia-20-presets-galeria.png" alt="Galería completa de los 20 presets obligatorios de Nostalgia UI v3.1.0" width="100%" />
</p>

| `macos-x-aqua` (Mac OS X Aqua) | `windows-95` (Windows 95 · bisel 3D) |
| :---: | :---: |
| ![Nostalgia UI Mac OS X Aqua](docs/assets/v3.1/v3.1-nostalgia-macos-x-aqua.png) | ![Nostalgia UI Windows 95](docs/assets/v3.1/v3.1-nostalgia-windows-95.png) |

| `catppuccin-gnome` (GNOME Catppuccin Mocha) | `teletext-crt` (Teletext / CRT Broadcast) |
| :---: | :---: |
| ![Nostalgia UI Catppuccin GNOME](docs/assets/v3.1/v3.1-nostalgia-catppuccin-gnome.png) | ![Nostalgia UI Teletext CRT](docs/assets/v3.1/v3.1-nostalgia-teletext-crt.png) |

*(Explora también `ios-27`, `windows-xp`, `opencode-tui`, `mac-system-1` y `windows-phone-metro` en [`docs/PERSONALIZACION-UI.md`](docs/PERSONALIZACION-UI.md)).*

#### Panel `/admin` v3.1.0 — Ingesta drag-and-drop `<800 ms` y Monitor Cloudflare R2 (`3 GB`)

| `/admin → Canciones` (zonas drag-and-drop + `"listo para radio"` + `cover-200.webp`) | `/admin → Emergencia` (Kill Switches + Pool Cloudflare R2 `3 GB` y sesiones activas) |
| :---: | :---: |
| ![Admin Ingesta drag-and-drop v3.1.0](docs/assets/v3.1/v3.1-admin-ingesta-dragdrop.png) | ![Admin Emergencia y Monitor R2 v3.1.0](docs/assets/v3.1/v3.1-admin-emergencia-r2.png) |

---

### Versión `v3.0.0` ("Reno Ichikawa") — Evolución histórica y novedades base v3

| Inicio v3.0.0 Claro (`gemini.svg.svg` + `LocutorSealBadge`) | Personalización v3.0.0 (6 presets originales incluyendo Apple Music) |
| :---: | :---: |
| ![Inicio v3.0.0 Claro](docs/assets/v3.0/v3.0-inicio-claro.png) | ![Panel de personalización v3.0.0](docs/assets/v3.0/v3.0-personalizacion-drawer.png) |

| Preset Liquid Glass (v3.0.0) | Preset Apple Music (histórico v3.0.0, reemplazado por Nothing en v3.1.0) |
| :---: | :---: |
| ![Preset Liquid Glass v3.0.0](docs/assets/v3.0/v3.0-preset-liquid-glass.png) | ![Preset Apple Music v3.0.0](docs/assets/v3.0/v3.0-preset-apple-music.png) |

| **`/rewind`** sin cuentas (huella anónima por IP) | **`/historia` (`Nosotros`)** — biografías profundas en llamada desde casa |
| :---: | :---: |
| ![Rewind sin cuentas v3.0.0](docs/assets/v3.0/v3.0-rewind.png) | ![Sección Nosotros v3.0.0](docs/assets/v3.0/v3.0-nosotros.png) |

| `/admin → Locutores` (temporales/permanentes + activar/desactivar) | `/admin → Moderación` (bot de moderación en tiempo real) |
| :---: | :---: |
| ![Admin Locutores v3.0.0](docs/assets/v3.0/v3.0-admin-locutores.png) | ![Admin Moderación v3.0.0](docs/assets/v3.0/v3.0-admin-moderacion.png) |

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
- `R2_PUBLIC_URL` (`https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev`), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` *(opcional: si faltan credenciales de escritura R2, degrada a Supabase Storage / local)*
- `GOOGLE_MAPS_API_KEY` *(opcional: si no se define, usa OpenStreetMap gratis)*

Ejecuta las migraciones SQL en orden desde [`supabase/migrations/`](supabase/migrations/) (`0001_init.sql` a `0009_v31_r2_clips_sessions_247.sql`).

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
| [**`v3.1.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.1.0) | — | 2026-12-17 | Programación 24/7 en 4 bloques exactos de 6 h, cadencia extendida a 6 canciones por intervención, pausa estricta de voz IA sin sesiones activas (anti sesiones fantasma vía `sendBeacon` + `pg_cron`), pool de clips reciclables en Cloudflare R2 (`3 GB` + TTL `30d`/`24h` con AWS SigV4 sin dependencias), renombrado y evolución a **Nostalgia UI** (20 presets OS/TUI + Nothing reemplazando Apple Music + `liquid-glass.js` real + coreografía Awwwards en 3 capas + WCAG AA `>= 4.5:1` en 52 paletas), controles drag-and-drop de ingesta en `/admin` y 16 pruebas unitarias + 13 dominios ISO. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.1.0) |
| [**`v3.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.0.0) | **Reno Ichikawa** | 2026-12-16 | Blindaje integral ISO 25010/27001 + 0 CVE + bloqueo IP (5 intentos/15 min), pipeline ultrarrápido `<800 ms` (OPUS/HLS/WebP + Magic Bytes + cuarentena + Anti-SSRF), `Locutor`/`Locutores`, favicon `gemini.svg.svg`, `og-image.png`, historias profundas en `Nosotros`, efectos domésticos en llamada, continuidad móvil + Document PiP, `Rewind` por IP, UI personalizable Tailwind + Motion (`LocutorSealBadge`), panel `/admin` integral (locutores dinámicos, cascada por artista, anuncios, bot de moderación, kill switches), compuerta en rama `test` y 2 repositorios independientes. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v3.0.0) |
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
pnpm test:unit         # 16 pruebas unitarias (XSS, phishing, R2 SigV4/3GB, 24/7 c/6, Nostalgia UI WCAG AA)
pnpm test:qa           # Suite de 13 dominios ISO/IEC 25010 & 27001 + Anti-Malware
pnpm test:benchmark    # Benchmark real ffmpeg (<800ms)
pnpm test:all          # Ejecuta 16 pruebas unitarias + 13 dominios ISO
```

- [`CHANGELOG.md`](CHANGELOG.md) — historial completo de cambios.
- [`SECURITY.md`](SECURITY.md) — auditoría de seguridad, RLS y umbrales exactos de bloqueo por IP.
- [`docs/PROGRAMACION-R2-24-7.md`](docs/PROGRAMACION-R2-24-7.md) — bloques 24/7, cadencia c/6 canciones, sesiones activas y pool R2 (`3 GB`, TTL `30d`/`24h`).
- [`docs/PIPELINE-AUDIO.md`](docs/PIPELINE-AUDIO.md) — streaming `<800 ms`, resolutor externo, `ffmpeg`, cuarentena y benchmarks.
- [`docs/PERSONALIZACION-UI.md`](docs/PERSONALIZACION-UI.md) — Nostalgia UI (20 presets + Nothing), coreografía Awwwards, Liquid Glass real, favicon y reproductor externo.
- [`docs/INDEXACION-SEO.md`](docs/INDEXACION-SEO.md) — guía paso a paso de alta e indexación en Google Search Console y Bing + Open Graph.
- [`docs/PROTOCOLOS-EMERGENCIA.md`](docs/PROTOCOLOS-EMERGENCIA.md) — *kill switches*, *circuit breakers* y playbooks de contingencia/rollback.
- [`docs/QA-ISO-CVE.md`](docs/QA-ISO-CVE.md) — 13 dominios ISO 25010/27001, CodeRabbit, controles Malwarebytes, 0 CVE y compuerta en rama `test`.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — arquitectura general, rutas API y esquema SQL.
- [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md) — diálogos, parámetros ElevenLabs y diagnóstico en vivo.
- [`docs/CLOUDFLARE-MUSICA.md`](docs/CLOUDFLARE-MUSICA.md) — guía de Cloudflare R2 y enlaces externos.
- [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md) — despliegue y variables en Vercel.
- [`docs/SUPABASE-SETUP.md`](docs/SUPABASE-SETUP.md) — migraciones (`0001`–`0009`), RLS, buckets y Edge Functions.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md) — operación del día a día.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — guía para colaborar y usar `git notes`.

Licencia [MIT](LICENSE).
