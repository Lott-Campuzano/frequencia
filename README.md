# La Freqüencia

Una radio en línea hecha por **Lott Campuzano**.  
Los personajes, los locutores y la historia del sitio son **ficticios**.

> **Créditos:** este proyecto fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

---

## De qué va el proyecto

La Freqüencia es una estación de radio musical automatizada que corre 100% en línea, sin cabinas físicas ni programas en vivo. La idea es simple: que la música suene todo el día y que, cada tres canciones, entre una intervención corta de alguno de los cuatro locutores ficticios (**Sari**, **Bry**, **Jai** o **Xander**).

Qué tiene la aplicación:

- **Reproductor estilo iPod:** a la izquierda muestra la canción que suena, un espectrograma en tiempo real (Web Audio API), la barra de progreso y los controles; a la derecha muestra la carátula de la canción (o una carátula generada automáticamente si no trae imagen) y la fotografía del locutor cuando está hablando.
- **Lista de canciones y locutores:** debajo del reproductor puedes elegir la siguiente canción directamente o cambiar de locutor al vuelo.
- **Color de acento por locutor:** toda la web cambia su color de resalte según el locutor elegido (Sari: rojo carmesí, Bry: verde botánico, Jai: azul cobalto, Xander: vino).
- **Tema claro y oscuro automático:** cambia según la hora del día (claro de día, oscuro de noche) y también se puede alternar a mano desde la barra superior.
- **Formularios conectados a Supabase:** buzón de dedicatorias en portada, envío de proyectos musicales (`/participa`), solicitudes de patrocinio (`/patrocinios`) y panel de administración (`/admin`) para gestionar artistas, canciones, carátulas, fotos de locutores y patrocinios.
- **Sin datos inventados:** si un artista no tiene biografía corta (`bio_short`), el sistema no inventa texto y salta la intervención de voz.

---

## Cómo se hizo

El proyecto nació como un experimento personal para aprender a armar una aplicación web completa de principio a fin y fue creciendo versión tras versión:

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript y Tailwind CSS. Tipografía con **Times New Roman** para titulares e **Inter / Helvetica** para el texto normal.
- **Audio:** dos elementos `<audio>` conectados mediante **Web Audio API** para crossfade entre pistas y un `AnalyserNode` que dibuja el espectrograma en tiempo real.
- **Base de datos y almacenamiento:** **Supabase** (PostgreSQL con Row Level Security en todas las tablas, Storage para audio/imágenes y Edge Functions con `pg_cron`). Si no hay llaves configuradas, arranca automáticamente en modo demo local usando `.data/db.json` y audios WAV generados en build.
- **Guiones y voz (opcionales):** OpenAI (`gpt-4o-mini`) o **LM Studio** local (compatible con Qwen3 en `http://localhost:1234/v1`) para escribir guiones cortos usando datos reales, más **ElevenLabs** para sintetizar una voz fija por locutor.
- **Contexto local:** clima real desde Open-Meteo (sin API key) y titulares desde Google News RSS.
- **Despliegue:** listo para **Vercel** (`vercel.json`) y para **Docker / Docker Compose** detrás de **Tailscale Serve / Funnel**.

Puedes leer los detalles técnicos completos en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

---

## Cómo correrlo en local

### 1. Modo demo (sin llaves ni servicios externos)

```bash
pnpm install
pnpm audio:demo
pnpm dev
```

Abre `http://localhost:3000`. La estación funciona con el catálogo de prueba en `.data/db.json` y audios locales.

### 2. Con Supabase y claves reales

Copia [`.env.example`](.env.example) a `.env.local` (o cárgalas en tu proyecto de Vercel) y llena:

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (y opcionalmente `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `ADMIN_PASSWORD` y `SESSION_SECRET` para entrar a `/admin`
- `OPENAI_API_KEY` (o `LOCAL_LLM_URL` + `LOCAL_LLM_MODEL` si usas LM Studio)
- `ELEVENLABS_API_KEY` para voces reales

Las migraciones SQL están ordenadas en [`supabase/migrations/`](supabase/migrations/) (`0001_init.sql` a `0005_covers_and_photos.sql`).

### 3. Con Docker y Tailscale

```bash
docker compose up --build -d
```

El contenedor escucha solo en `127.0.0.1:3000` para no abrir puertos públicos por defecto. Para exponerlo:

```bash
# Acceso privado dentro de tu red Tailscale
tailscale serve --bg 3000

# Acceso público (solo si quieres abrir la radio a internet)
tailscale funnel 3000
```

---

## Versionado y trazabilidad

El proyecto sigue versionado semántico (`MAJOR.MINOR.PATCH`) con etiquetas de Git, registro público en [`CHANGELOG.md`](CHANGELOG.md) y notas detalladas por commit usando **`git notes`**.

| Versión | Fecha | Resumen |
| --- | --- | --- |
| **`v2.2.0`** | 2026-12-11 | Limpieza visual estilo proyecto escolar/fin de grado: se elimina `140.1`, el ícono de radio y los nombres de bloques; tipografía Times New Roman + Inter/Helvetica; retratos cuadrados en la lista de locutores; color de acento global dinámico por locutor; reescritura de documentación. |
| **`v2.1.0`** | 2026-12-11 | Corrección de despliegue en Vercel (`vercel.json`), reproductor estilo iPod con espectrograma en vivo, tema claro/oscuro automático, migraciones en Supabase con endurecimiento RLS, fotos/bocetos de personajes, Docker actualizado y scripts de pruebas. |
| **`v2.0.1`** | 2026-12-09 | Diálogos entre locutores, buzón de dedicatorias (`messages`), honeypot en formularios y páginas legales. |
| **`v2.0.0`** | 2026-12-09 | Reescritura completa a Next.js 15 + React 19 + Supabase + Web Audio API + panel `/admin`. |
| **`v1.0.0`** | 2026-11-22 | Primer prototipo en Node.js (`server.js`) con HTML/CSS/JS estático y música desde Drive. |

Para ver las notas públicas de cada commit (`git notes`):

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 10
```

---

## Pruebas y documentación

```bash
pnpm test:unit       # Pruebas unitarias de cola, horarios, patrocinadores y rate limit
pnpm test:security   # Auditoría básica de cabeceras, RLS y endpoints
pnpm test:load       # Simulación simple de tráfico concurrente (también existe scripts/k6-traffic.js)
```

- [`CHANGELOG.md`](CHANGELOG.md) — historial detallado por versión.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — estructura de carpetas, rutas API y esquema SQL.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — cómo colaborar en el repositorio.
- [`SECURITY.md`](SECURITY.md) — política de seguridad y reporte de fallos.

Licencia [MIT](LICENSE).
