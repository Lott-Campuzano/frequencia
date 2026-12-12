<div align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" fill="none">
  <g stroke="#FF6B00" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="128" cy="128" rx="92" ry="38" transform="rotate(0 128 128)" />
    <ellipse cx="128" cy="128" rx="92" ry="38" transform="rotate(45 128 128)" />
    <ellipse cx="128" cy="128" rx="92" ry="38" transform="rotate(90 128 128)" />
    <ellipse cx="128" cy="128" rx="92" ry="38" transform="rotate(135 128 128)" />
  </g>
</svg>
# La Freqüencia

**Radio musical automatizada 100% en línea, hecha por Lott Campuzano.**  
Los personajes, los locutores y la historia del sitio son **ficticios**.

[![versión](https://img.shields.io/badge/versi%C3%B3n-2.3.0-161616?style=flat-square)](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0)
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
- **Color de acento dinámico por locutor:** toda la web cambia su color de resalte según el locutor seleccionado (**Sari:** rojo carmesí · **Bry:** verde botánico · **Jai:** azul cobalto · **Xander:** vino tinto).
- **Tema claro y oscuro automático:** cambia según la hora del día (claro de día, oscuro de noche) con botón manual en la barra superior.
- **Temas reales por identidad y lugar de origen (`host_topics`):** cada locutor recibe noticias y tendencias reales alineadas a sus intereses y bocetos (Google News RSS, Reddit, Fandom, Jikan anime, iNaturalist flora/fauna en Edomex, Wikipedia ES, Open-Meteo por pueblo y OpenStreetMap / Google Maps Places opcional), con rotación sin repetir para que siempre tengan algo actual y auténtico de qué hablar.
- **Página de Anuncios (`/anuncios`):** convocatoria abierta para sumar talento sin presupuesto (diseño gráfico, UI/UX, frontend, backend, mantenimiento, audio, moderación, artistas nuevos, equipo legal, patrocinadores y usuarios beta), conectada directo a Supabase.
- **Formularios conectados a Supabase:** dedicatorias en portada, envío de música (`/participa`), patrocinios (`/patrocinios`), postulaciones (`/anuncios`) y panel `/admin`.
- **Sin datos inventados:** si un artista no tiene biografía corta (`bio_short`), el sistema no inventa texto y salta la intervención de voz.

---

## Cómo se hizo

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript y Tailwind CSS. Titulares en **Times New Roman** y texto normal en **Inter / Helvetica**.
- **Audio:** dos elementos `<audio>` conectados por **Web Audio API** para crossfade entre pistas y un `AnalyserNode` para el espectrograma en vivo.
- **Base de datos y almacenamiento:** **Supabase** (PostgreSQL con RLS en todas las tablas, Storage para audio e imágenes y Edge Functions con `pg_cron`). Si no hay claves configuradas, arranca en modo demo local con `.data/db.json` y audios WAV generados en build.
- **Guiones y voz (opcionales):** OpenAI (`gpt-4o-mini`) o **LM Studio** local (`http://localhost:1234/v1`) para los guiones con datos reales, más **ElevenLabs** para sintetizar una voz fija por locutor.
- **Contexto local y temas por locutor (gratis sin API key):** Open-Meteo (clima por pueblo de origen), Google News RSS, Reddit JSON público, Fandom MediaWiki API, Jikan (estrenos de anime para Jai y Sari), iNaturalist (flora/fauna en Edomex para Bry), Wikipedia ES y OpenStreetMap Overpass (con soporte opcional para `GOOGLE_MAPS_API_KEY`).
- **Despliegue:** listo para **Vercel** (`vercel.json`) y para **Docker / Docker Compose** detrás de **Tailscale Serve / Funnel**.

Detalles técnicos completos en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

---

## Cómo correrlo en local

### 1. Modo demo (sin llaves ni servicios externos)

```bash
pnpm install
pnpm audio:demo
pnpm dev
```

Abre `http://localhost:3000`. La estación funciona con el catálogo local en `.data/db.json` y audios de prueba.

### 2. Con Supabase y claves reales

Copia [`.env.example`](.env.example) a `.env.local` (o agrégalas en Vercel):

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_PASSWORD` y `SESSION_SECRET` para el panel `/admin`
- `OPENAI_API_KEY` (o `LOCAL_LLM_URL` + `LOCAL_LLM_MODEL` para LM Studio)
- `ELEVENLABS_API_KEY` para voces reales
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

> **Convención de nombres:** únicamente las **versiones mayores** (`v1.0.0`, `v2.0.0`, `v3.0.0`…) llevan el nombre de un personaje de **Kaiju No. 8** (en orden de protagonistas y divisiones). Las versiones menores y parches (`2.0.1`, `2.1.0`, `2.2.0`, `2.3.0`) no llevan nombre en clave.

| Versión | Nombre clave (solo mayores) | Fecha | Resumen | Notas |
| --- | --- | --- | --- | --- |
| [**`v2.3.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) | — | 2026-12-11 | Página `/anuncios` (convocatoria abierta de talento en Supabase), motor de temas reales por identidad y lugar de origen para los 4 locutores (`host_topics` + Google News, Reddit, Fandom, Jikan, iNaturalist, Wikipedia, Open-Meteo y OSM/Google Maps) y convención Kaiju No. 8 para versiones mayores. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.3.0) |
| [**`v2.2.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) | — | 2026-12-11 | Interfaz simplificada, Times New Roman + Inter/Helvetica, color dinámico por locutor, retratos cuadrados, sin `140.1` ni nombres de bloque. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.2.0) |
| [**`v2.1.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) | — | 2026-12-11 | Reproductor estilo iPod con espectrograma en vivo, tema día/noche automático, fix de Vercel, migraciones Supabase + RLS y fotos/bocetos. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.1.0) |
| [**`v2.0.1`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) | — | 2026-12-10 | Diálogos entre locutores, buzón de dedicatorias (`messages`), honeypot en formularios y páginas legales. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.1) |
| [**`v2.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) | **Mina Ashiro** | 2026-12-09 | Reescritura completa a Next.js 15 + React 19 + Supabase + Web Audio API + panel `/admin`. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v2.0.0) |
| [**`v1.0.0`**](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) | **Kafka Hibino** | 2026-11-22 | Primer prototipo (`Java Radio 140.1`) en Node.js con HTML/CSS/JS estático y música desde Google Drive. | [Ver versión](https://github.com/Lott-Campuzano/frequencia/releases/tag/v1.0.0) |

**Próximas versiones mayores reservadas:** `v3.0.0` **Reno Ichikawa** · `v4.0.0` **Kikoru Shinomiya** · `v5.0.0` **Soshiro Hoshina** · `v6.0.0` **Isao Shinomiya** · `v7.0.0` **Gen Narumi** · `v8.0.0` **Kaiju No. 8**.

Para consultar las notas detalladas por commit (`git notes`):

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 10
```

---

## Pruebas y documentación

```bash
pnpm test:unit       # Pruebas unitarias de cola, horarios, patrocinadores y rate limit
pnpm test:security   # Auditoría básica de cabeceras, RLS y endpoints
pnpm test:load       # Simulación de tráfico concurrente (también existe scripts/k6-traffic.js)
```

- [`CHANGELOG.md`](CHANGELOG.md) — historial completo de cambios.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — estructura de carpetas, API y esquema SQL.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — guía para colaborar.
- [`SECURITY.md`](SECURITY.md) — política de seguridad.

Licencia [MIT](LICENSE).
