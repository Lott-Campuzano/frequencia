<div align="center">
<p align="center">
  <img src="docs/assets/gemini-svg.svg" alt="Icono" width="100px" height="100px" />
</p>
  
# La Freqüencia

**Radio musical automatizada 100% en línea, hecha por Lott Campuzano.**  
Los personajes, los locutores y la historia del sitio son **ficticios**.

[![versión](https://img.shields.io/badge/versi%C3%B3n-2.4.0-161616?style=flat-square)](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.0)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-1f6e3f?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Docker](https://img.shields.io/badge/Docker-Tailscale-1d4ed8?style=flat-square&logo=docker&logoColor=white)](docker-compose.yml)
[![licencia](https://img.shields.io/badge/licencia-MIT-2ea043?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2ea043?style=flat-square)](CONTRIBUTING.md)

</div>

> **Créditos:** este proyecto fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

<p align="center">
  <img src="docs/assets/v2.2-claro.png" alt="La Freqüencia en modo claro con Sari" width="100%" />
</p>

---

## Capturas del proyecto

| Modo oscuro · color dinámico por locutor (Jai al aire) | Sección Nosotros · historia ficticia y retratos |
| :---: | :---: |
| ![Modo oscuro con Jai al micrófono](docs/assets/v2.2-oscuro.png) | ![Sección Nosotros con los 4 locutores](docs/assets/v2.2-nosotros.png) |

---

## De qué va el proyecto

La Freqüencia es una estación de radio en línea sin programas en vivo. La música suena todo el día y, cada tres canciones, entra una intervención breve de alguno de los cuatro locutores ficticios (**Sari**, **Bry**, **Jai** o **Xander**).

- **Reproductor estilo iPod:** a la izquierda muestra la canción que suena, un espectrograma en tiempo real (Web Audio API), la barra de progreso y los controles; a la derecha muestra la carátula (real o autogenerada) y la fotografía del locutor cuando está hablando.
- **Lista de canciones y locutores:** debajo del reproductor puedes elegir la siguiente canción directamente o cambiar de locutor al vuelo.
- **Reproducción y duración automática universal:** acepta archivos locales o enlaces externos de **Cloudflare R2, Google Drive, Dropbox, OneDrive, GitHub, Supabase Storage, S3** y cualquier URL directa. Normaliza enlaces compartidos automáticamente, sirve audio mediante proxy *same-origin* seguro (`/api/audio-proxy`) cuando falta CORS, precarga y detecta la duración real leyendo cabeceras binarias vía **HTTP Range** (MP3 CBR/VBR incluso con carátulas ID3v2 grandes, WAV, FLAC, M4A/MP4 y OGG), auto-cura duraciones al reproducir y ofrece sincronización masiva en 1 clic desde `/admin`.
- **Locutores con charla mexicana familiar y opinión propia:** guiones individuales y diálogos de dos voces aptos para toda la familia (cero groserías ni insultos; modismos mexicanos cotidianos como `¡Changos!`, `¡Chispas!`, `¡No manches!`, `¡Órale!`, `compa` con **género gramatical explícito**), expansión de noticias y eventos reales con punto de vista personal y por qué les apasionan sus temas, filtro automático en `sanitizeSpokenText` y **soporte de audio tags vocales en `eleven_v3`** (`[scoffs]`, `[sighs]`, `[chuckles]`, `[laughs]`).
- **Control total de voces ElevenLabs en `/admin`:** cada locutor tiene los **5 parámetros editables** (`stability`, `style_exaggeration`, `similarity_boost`, `speed` y `use_speaker_boost`), **3 presets de 1 clic** (*Compas natural*, *Tranquilo / nocturno*, *Más energía*) y sincronización inmediata tanto en segmentos solos como en diálogos.
- **Diagnóstico en vivo 1-clic (`/admin → Locutores IA`):** botón **"Probar APIs en vivo"** (`POST /api/admin/ai-test`) que valida OpenAI, síntesis TTS real de las 4 voces en ElevenLabs, subida de MP3 a Supabase Storage (con reproductor de prueba) y estado/CORS de las canciones externas.
- **Color de acento dinámico por locutor:** toda la web cambia su color de resalte según el locutor seleccionado (**Sari:** rojo carmesí · **Bry:** verde botánico · **Jai:** azul cobalto · **Xander:** vino tinto).
- **Tema claro y oscuro automático:** cambia según la hora del día (claro de día, oscuro de noche) con botón manual en la barra superior.
- **Temas reales, eventos en México y gustos por locutor (`host_topics`):** cada locutor recibe noticias, eventos culturales en México y tendencias reales alineadas a sus intereses (animación, cine retro y festivales en México para Jai; videojuegos, historias detrás de obras, series/películas y programación/software para Xander; café mexicano, deportes de contacto y anime para Sari; botánica, fauna mexicana y muralismo para Bry) desde Google News RSS, Reddit, Fandom, Jikan, iNaturalist, Wikipedia ES, Open-Meteo y OpenStreetMap / Google Maps, con rotación sin repetir.
- **Página de Anuncios (`/anuncios`):** convocatoria abierta para sumar talento sin presupuesto (diseño gráfico, UI/UX, frontend, backend, mantenimiento, audio, moderación, artistas nuevos, equipo legal, patrocinadores y usuarios beta), conectada directo a Supabase.
- **Formularios conectados a Supabase:** dedicatorias en portada, envío de música (`/participa`), patrocinios (`/patrocinios`), postulaciones (`/anuncios`) y panel `/admin`.
- **Sin datos inventados:** si un artista no tiene biografía corta (`bio_short`), el sistema no inventa texto y salta la intervención de voz.

---

## Cómo se hizo

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript y Tailwind CSS. Titulares en **Times New Roman** y texto normal en **Inter / Helvetica**.
- **Audio y enlaces externos:** dos elementos `<audio>` (decks A/B sincronizados) conectados por **Web Audio API** para *crossfade* y `AnalyserNode` para el espectrograma en vivo, más el proxy seguro [`/api/audio-proxy`](src/app/api/audio-proxy/route.ts) y el parser binario [`src/lib/audio-meta.ts`](src/lib/audio-meta.ts) con protección SSRF.
- **Base de datos y almacenamiento:** **Supabase** (12 tablas PostgreSQL con RLS activo, Storage subiendo `Buffer` binario para audio e imágenes y Edge Functions con `pg_cron`). Si no hay claves configuradas, arranca en modo demo local con `.data/db.json` y audios WAV generados en build.
- **Guiones y voz (opcionales):** OpenAI (`gpt-4o-mini`) o **LM Studio** local (`http://localhost:1234/v1`) para los guiones con datos reales, más cliente HTTP dedicado de **ElevenLabs** ([`src/lib/elevenlabs.ts`](src/lib/elevenlabs.ts)) con reintentos ante `429`/`5xx`, concurrencia controlada para plan Free, soporte `v2`/`v3`/`v4` y empalme MP3 sin `ffmpeg` ([`src/lib/audio-stitch.ts`](src/lib/audio-stitch.ts)).
- **Contexto local y temas por locutor (gratis sin API key):** Open-Meteo (clima por pueblo de origen), Google News RSS, Reddit JSON público, Fandom MediaWiki API, Jikan (estrenos de anime para Jai y Sari), iNaturalist (flora/fauna en Edomex para Bry), Wikipedia ES y OpenStreetMap Overpass (con soporte opcional para `GOOGLE_MAPS_API_KEY`).
- **Despliegue:** listo para **Vercel** (`vercel.json`) y para **Docker / Docker Compose** detrás de **Tailscale Serve / Funnel**.

La arquitectura completa —incluyendo el **porqué** detrás de cada decisión técnica— está documentada en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

---

## Cómo correrlo en local

### 1. Modo demo (sin llaves ni servicios externos)

```bash
pnpm install
pnpm audio:demo
pnpm dev
```

Abre `http://localhost:3000`. La estación funciona con el catálogo local en `.data/db.json` y audios de prueba, para que cualquiera pueda explorar o contribuir al código sin crear cuentas externas.

### 2. Con Supabase y claves reales

Copia [`.env.example`](.env.example) a `.env.local` (o agrégalas en Vercel):

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (y opcionalmente `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` para el panel `/admin`
- `OPENAI_API_KEY` (o `LOCAL_LLM_URL` + `LOCAL_LLM_MODEL` para LM Studio)
- `ELEVENLABS_API_KEY` para voces reales (y opcionalmente `ELEVENLABS_MODEL=eleven_v3` para activar audio tags vocales como `[scoffs]` y `[chuckles]`; los Voice IDs y parámetros se ajustan desde `/admin → Locutores`)
- `GOOGLE_MAPS_API_KEY` *(opcional: si no se define, usa OpenStreetMap gratis)*

Las migraciones SQL están en [`supabase/migrations/`](supabase/migrations/) (`0001_init.sql` a `0007_host_topics.sql`).

### 3. Con Docker y Tailscale

```bash
docker compose up --build -d
```

Escucha solo en `127.0.0.1:3000` por defecto:

```bash
# Acceso privado dentro de tu red Tailscale
tailscale serve --bg 3000

# Acceso público (solo si quieres abrir la radio a internet)
tailscale funnel 3000
```

---

## Versiones y nombres en clave (Kaiju No. 8)

Todas las versiones publicadas están disponibles en [**Releases / Versiones**](https://github.com/Lott-Campuzano/frequencia/releases) con notas detalladas e imágenes, además de [`CHANGELOG.md`](CHANGELOG.md) y `git notes`.

> **Convención de nombres:** únicamente las **versiones mayores** (`v1.0.0`, `v2.0.0`, `v3.0.0`…) llevan el nombre de un personaje de **Kaiju No. 8** (en orden de protagonistas y divisiones). Las versiones menores y parches (`2.0.1`, `2.1.0`, `2.2.0`, `2.3.0`, `2.4.0`, `2.4.1`, `2.4.2`) no llevan nombre en clave.

| Versión | Nombre clave (solo mayores) | Fecha | Resumen | Notas |
| --- | --- | --- | --- | --- |
| [**`v2.4.2`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.2) | — | 2026-12-13 | Tono 100% familiar mexicano (sin groserías ni insultos, sustituidos por modismos sanos y filtro automático en `sanitizeSpokenText`), noticias expandidas con punto de vista personal y por qué les apasiona cada tema, y nuevas fuentes de eventos en México y gustos profundos para los 4 locutores. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.2) |
| [**`v2.4.1`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.1) | — | 2026-12-12 | Fix de audio roto, sintético y "voz de ardilla" en transiciones e intervenciones (silencios Mono uniformes, limpieza `Xing`/`Info`, protección del *bit reservoir* MP3, prosodia por mismo locutor y fin del corte prematuro de voz), endurecimiento de Edge Functions y limpieza open source de migraciones SQL y documentación de código. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.1) |
| [**`v2.4.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.0) | — | 2026-12-12 | Proxy de audio universal + detección automática de duración vía HTTP Range (R2, Google Drive, Dropbox, OneDrive, GitHub), fix de duración en decks A/B, parche ElevenLabs + Storage `Buffer` + diagnóstico en vivo 1-clic, 5 parámetros de voz + 3 presets en `/admin`, y guiones naturales de compas mexicanos con género gramatical explícito. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.4.0) |
| [**`v2.3.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) | — | 2026-12-11 | Página `/anuncios` (convocatoria abierta de talento en Supabase), motor de temas reales por identidad y lugar de origen para los 4 locutores (`host_topics`) y convención Kaiju No. 8 para versiones mayores. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) |
| [**`v2.2.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) | — | 2026-12-11 | Interfaz simplificada, Times New Roman + Inter/Helvetica, color dinámico por locutor, retratos cuadrados, sin `140.1` ni nombres de bloque. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) |
| [**`v2.1.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) | — | 2026-12-11 | Reproductor estilo iPod con espectrograma en vivo, tema día/noche automático, fix de Vercel, migraciones Supabase + RLS y fotos/bocetos. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) |
| [**`v2.0.1`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) | — | 2026-12-10 | Diálogos entre locutores, buzón de dedicatorias (`messages`), honeypot en formularios y páginas legales. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) |
| [**`v2.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) | **Mina Ashiro** | 2026-12-09 | Reescritura completa a Next.js 15 + React 19 + Supabase + Web Audio API + panel `/admin`. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) |
| [**`v1.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) | **Kafka Hibino** | 2026-11-22 | Primer prototipo (`Java Radio 140.1`) en Node.js con HTML/CSS/JS estático y música desde Google Drive. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) |

**Próximas versiones mayores reservadas:** `v3.0.0` **Reno Ichikawa** · `v4.0.0` **Kikoru Shinomiya** · `v5.0.0` **Soshiro Hoshina** · `v6.0.0` **Isao Shinomiya** · `v7.0.0` **Gen Narumi** · `v8.0.0` **Kaiju No. 8**.

Para consultar las notas detalladas por commit (`git notes`):

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 15
```

---

## Pruebas y documentación

```bash
pnpm test:unit       # 12 pruebas unitarias (cola, horarios, ElevenLabs, empalme MP3 Mono, Range/duración, género, SSRF)
pnpm test:security   # Auditoría básica de cabeceras, RLS y endpoints
pnpm test:load       # Simulación de tráfico concurrente (también existe scripts/k6-traffic.js)
```

- [`CHANGELOG.md`](CHANGELOG.md) — historial completo de cambios.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — estructura de carpetas, API, audio universal y esquema SQL.
- [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md) — diálogos de 2 voces, parámetros de ElevenLabs, género y diagnóstico en vivo.
- [`docs/CLOUDFLARE-MUSICA.md`](docs/CLOUDFLARE-MUSICA.md) — guía de Cloudflare R2, Google Drive, Dropbox y detección de duración.
- [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md) — despliegue y variables en Vercel.
- [`docs/SUPABASE-SETUP.md`](docs/SUPABASE-SETUP.md) — migraciones (`0001`–`0007`), RLS, buckets y Edge Functions.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md) — operación del día a día.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — guía para colaborar y usar `git notes`.
- [`SECURITY.md`](SECURITY.md) — política y medidas de seguridad.

Licencia [MIT](LICENSE).
