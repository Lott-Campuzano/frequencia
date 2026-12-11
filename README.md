# La Freqüencia 140.1

Radio universitaria hecha por **4 ingenieros del Tecnológico de Estudios Superiores de Villa Guerrero (TESVG)** desde casa de Jai en **San José Tenería, Tenancingo de Degollado, Estado de México**. Cuatro locutores por horario, una intervención de voz cada tres canciones y pura música local.

Es un proyecto comunitario y de **código abierto (MIT)**: cualquiera puede leer el código, aprender cómo está hecho, abrir un Pull Request o levantar su propia estación.

---

## Vista previa (tema dinámico día / noche)

La interfaz está pensada como hardware real y manual técnico (sin rollo de startup) y cambia sola según la hora del día (**claro de 07:00 a 18:59**, **oscuro de 19:00 a 06:59**), con botón manual en la barra superior.

| Modo día (tema claro) | Modo noche (tema oscuro) |
| --- | --- |
| ![Vista previa modo día](docs/assets/preview-dia.png) | ![Vista previa modo noche](docs/assets/preview-noche.png) |

### Qué trae la portada
- **Reproductor estilo iPod / hardware** justo debajo de la barra superior:
  - **Izquierda:** nombre de la canción, artista/ciudad, espectrograma en vivo (Web Audio `AnalyserNode`), barra de progreso interactiva y controles.
  - **Derecha:** carátula de la canción (si no tiene imagen, se genera una automáticamente) o la **fotografía del locutor** cuando está hablando al aire.
- **Siguientes (izquierda):** lista de las próximas rolas; puedes hacer clic en cualquiera para ponerla al momento.
- **Locutores (derecha):** lista de los 4 locutores (`Sarahí`, `Bryan`, `Jairo`, `Alexander`) para cambiar de turno y armar un mix nuevo con su estilo.
- **Dedicatorias y bloque activo:** formulario rápido para mandar saludos a la cabina (guardados en Supabase) junto con el clima local y el patrocinador del horario.

---

## Arranque rápido en local

Necesitas **Node.js 20.9+** y **pnpm 9+**.

```bash
git clone https://github.com/Lott-Campuzano/frequencia.git
cd frequencia
pnpm install
cp .env.example .env.local
pnpm audio:demo      # genera los WAV instrumentales de prueba
pnpm dev
```

Abre <http://localhost:3000>. **Funciona sin configurar ninguna API key**: si no hay credenciales de Supabase, OpenAI o ElevenLabs, arranca automáticamente en modo demo local (`.data/db.json`) para que puedas desarrollar y probar todo sin costo.

---

## Stack y cómo está conectado

| Capa | Tecnología | Para qué |
| --- | --- | --- |
| **Frontend + API** | Next.js 15, React 19, Tailwind CSS | Páginas públicas, panel `/admin` y route handlers |
| **Audio** | HTML5 `<audio>` + Web Audio API | Crossfade entre pistas, espectrograma FFT y Media Session móvil |
| **Base de datos y Storage** | Supabase (`llhtwmbtpuzjuzijufnl`) | 11 tablas con RLS, buckets `songs`, `voice_segments` y `media`, `pg_cron` |
| **Música en producción** | Cloudflare R2 (recomendado) o Supabase Storage | URLs directas guardadas en `songs.file_url` |
| **Guiones y voz** | OpenAI (`gpt-4o-mini`) / LM Studio + ElevenLabs | Intervenciones cada 3 canciones usando solo datos reales de la DB |
| **Clima y noticias** | Open-Meteo + Google News RSS | Gratuitos y sin API key; si fallan reutilizan el último valor válido |
| **Despliegue** | Vercel o Docker + Tailscale Serve | `vercel.json` incluido para Vercel; `Dockerfile` + `docker-compose.yml` para self-hosting |

---

## Los cuatro ingenieros (TESVG)

Se conocieron en la **Semana del Ingeniero** del Tecnológico de Estudios Superiores de Villa Guerrero (la historia completa y los bocetos originales de libreta viven en `/historia`).

| Locutor | Carrera | Origen | Horario | Géneros | Frase |
| --- | --- | --- | --- | --- | --- |
| **Sarahí (Sari)** | Ingeniería Industrial | Colonia Ixtapita, Ixtapan de la Sal | 08:00 – 12:00 | Folk, Regional, Bedroom Pop | *"A ver, si nos cooperamos de a 10 pesos, nos alcanza para café para todos."* |
| **Bryan (Bry)** | Ingeniería en Innovación Agrícola | Zacanguillo, Coatepec Harinas | 12:00 – 16:00 | Pop, Urbano, Rap | *"Si tu rola no es real, se va a morir como mi primer cactus."* |
| **Jairo (Jai)** | Ingeniería Electrónica | San José Tenería, Tenancingo de Degollado | 16:00 – 20:00 | Rock, Metal, Retro | *"No es que no te quiera hablar, es que mi cerebro está compilando."* |
| **Alexander (Xander)** | Ingeniería en Sistemas | San José Chalmita, Zumpahuacán | 20:00 – 00:00 | EDM, Electrónica, Glitch | *"Wey, ya casi hackeo el WiFi... me falta ver un tutorial."* |

Los cuatro son personajes de ficción con personalidad editable desde `/admin → Locutores`, donde también puedes subir su fotografía y asignar su `Voice ID` de ElevenLabs.

---

## Formularios conectados a Supabase

Todos los formularios validan datos en servidor con Zod, aplican rate limit por IP, verifican mismo origen (CSRF) y usan honeypot contra bots:

| Formulario | Ruta | API | Tabla en Supabase |
| --- | --- | --- | --- |
| Dedicatorias / saludos | `/` | `POST /api/messages` | `public.messages` |
| Manda tu música (artistas) | `/participa` | `POST /api/submissions` | `public.submissions` (`kind='artist'`) |
| Patrocina un bloque | `/patrocinios` | `POST /api/submissions` | `public.submissions` (`kind='sponsor'`) |
| Panel de administración | `/admin` | `/api/admin/*` | `artists`, `songs`, `hosts`, `sponsors`, `local_context`, `admin_audit` |

También queda listo un conector opcional de navegador en [`src/lib/supabase-browser.ts`](src/lib/supabase-browser.ts) (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`) para futuras lecturas públicas o suscripciones Realtime.

---

## Despliegue

### Opción 1: Vercel (más rápida)
El repositorio incluye [`vercel.json`](vercel.json) fijando `"framework": "nextjs"`. Solo agrega tus variables de entorno en **Project → Settings → Environment Variables** y haz deploy. Detalle paso a paso en [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md).

### Opción 2: Docker + Tailscale Serve (sin abrir puertos públicos)

```bash
cp .env.example .env   # opcional: sin .env arranca en modo demo local
docker compose up -d --build
docker compose logs -f
```

El contenedor escucha solo en `127.0.0.1:3000` (el `Dockerfile` genera los audios demo al construir para que suene de inmediato). Para exponerlo de forma segura:

```bash
# Privado dentro de tu red Tailscale
tailscale serve --bg 3000

# Solo si quieres abrir la radio a internet con HTTPS automático
tailscale funnel 3000
```

---

## Pruebas (unitarias, seguridad y simulación de tráfico)

```bash
# Pruebas unitarias de horarios, cola 3+1, bloque por locutor y rate limit (sin dependencias)
pnpm test:unit

# Con el servidor corriendo (pnpm build && pnpm start):
pnpm test:security   # cabeceras HTTP, auth 401, CSRF 403, Zod, honeypot y no fuga de secretos
pnpm test:load       # simulador concurrente de oyentes en Node (p50/p95/p99 y req/s)
```

Para simular tráfico real de usuarios de forma avanzada con herramientas **gratuitas y open source**, incluimos [`scripts/k6-traffic.js`](scripts/k6-traffic.js) para **[Grafana k6](https://grafana.com/oss/k6/)** (`k6 run -e BASE_URL=http://127.0.0.1:3000 scripts/k6-traffic.js`). Otras buenas alternativas 100% open source son **Locust** (Python) y **OHA / Vegeta** (Go/Rust).

---

## Documentación y trazabilidad

- [`CHANGELOG.md`](CHANGELOG.md) — historial completo de cambios desde v1 (`java-radio`) hasta hoy.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — cómo se conectan frontend, Web Audio, API y Supabase.
- [`docs/SUPABASE-SETUP.md`](docs/SUPABASE-SETUP.md) — esquema, RLS, migraciones `0001`–`0005`, Vault y Edge Functions.
- [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md) — variables de entorno y checklist de despliegue.
- [`docs/CLOUDFLARE-MUSICA.md`](docs/CLOUDFLARE-MUSICA.md) — cómo subir tu música a Cloudflare R2 sin pagar egress.
- [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md) — configuración de OpenAI, LM Studio y ElevenLabs.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md) y [`docs/LEGAL-MANTENIMIENTO.md`](docs/LEGAL-MANTENIMIENTO.md).
- [`CONTRIBUTING.md`](CONTRIBUTING.md) y [`SECURITY.md`](SECURITY.md).

También llevamos trazabilidad técnica por commit con **`git notes`** (nativo de Git):

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 10
```

---

## Quiénes colaboraron

Este código fue hecho en colaboración por **Lott Campuzano**, con **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

---

## Licencia

MIT. Ver [`LICENSE`](LICENSE). La música pertenece a sus respectivos autores.
