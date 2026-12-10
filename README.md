# FREQUENCIA 140.1

Radio musical automatizada desde Nezahualcóyotl. Cuatro locutores sintéticos,
música de artistas locales y una intervención de voz cada tres canciones.
Sin programas en vivo, sin locutores reales, sin relleno.

- **Frontend:** Next.js 15 + React 19 + Tailwind 3.4, HTML5 Audio + Web Audio
  para crossfade real entre pistas.
- **Datos:** Supabase (Postgres, Storage, Edge Functions, pg_cron) o store JSON
  local cuando no hay claves.
- **Voz:** OpenAI GPT-4o-mini para el guion y ElevenLabs para el TTS. Si faltan
  claves, cae a un modo demo con guiones basados en datos reales y una
  cortinilla de estación.
- **Despliegue:** Docker + Docker Compose detrás de Tailscale Serve. Sin puertos
  públicos por defecto.

---

## Arranque rápido

Requisitos: Node 20.9+ y pnpm 9+.

```bash
git clone https://github.com/Lott-Campuzano/frequencia.git
cd frequencia
pnpm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
pnpm audio:demo                # genera los WAV instrumentales de demo
pnpm dev
```

Abre <http://localhost:3000>. Sin ninguna clave externa la radio ya suena: usa
20 canciones demo (8 bases instrumentales originales), 10 artistas ficticios
locales y 4 hosts con guiones demo.

> Los WAV demo se generan localmente con `scripts/generate-demo-audio.mjs`.
> Son loops instrumentales originales, no samples ni canciones reales.

Para producción:

```bash
pnpm build
pnpm start
```

---

## Modos de datos

| Modo | Cuándo se activa | Dónde vive la información |
| --- | --- | --- |
| `Local` | Falta `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` | `.data/db.json` (se siembra solo) + `public/uploads` + `public/voice` |
| `Supabase` | Ambas variables existen | Proyecto `llhtwmbtpuzjuzijufnl` |

El modo se muestra en el reproductor y en el panel. La app **nunca** usa la
service role en el navegador: todo pasa por Server Components y route handlers.

Reset del store local:

```bash
pnpm reset:local
```

---

## Los cuatro hosts

| Host | Bloque | Enfoque | Voz (stability / style) | Muletilla |
| --- | --- | --- | --- | --- |
| `sari` | 08:00–12:00 | Folk, regional, alternativo, bedroom pop | 0.75 / 0.20 | “A ver, escucha bien” |
| `bry` | 12:00–16:00 | Pop, urbano, rap | 0.45 / 0.60 | “Mira, te lo digo en corto” |
| `jai` | 16:00–20:00 | Rock, metal, retro | 0.60 / 0.40 | “Dato curioso:” |
| `xander` | 20:00–08:00 | EDM / electrónica | 0.30 / 0.70 | “Wey, neta” |

Cada host tiene un `elevenlabs_voice_id` fijo. Los IDs iniciales son
`REEMPLAZAR_VOZ_*`: mientras sigan así, el segmento se marca como **demo** y
suena la cortinilla en lugar de una voz. Se editan en `/admin → Hosts`.

La personalidad se lee de la base en cada generación, así que un cambio en
`personality_prompt` aplica al siguiente segmento sin reiniciar nada.

---

## Cómo funciona un bloque

```
canción 1 → canción 2 → canción 3 → intervención (20–25 s) → canción 4 …
```

1. `/api/queue` arma 3 bloques (9 canciones + 3 voces) con semilla que cambia
   cada 10 minutos. Evita repetir artista en la misma tanda.
2. El motor prefetcha la voz del bloque mientras suena la música.
3. Al generar el segmento se consultan datos reales: artista siguiente, ciudad,
   género, `bio_short`, clima/noticia vigente y patrocinador del bloque.
4. Si el artista no tiene `bio_short`, la API responde **409 MISSING_BIO** y el
   motor salta la voz. No se inventa una biografía.
5. El guion se convierte a voz, se sube a Storage (o `public/voice`) y se guarda
   en `voice_segments`.
6. El reproductor hace crossfade de ~0.9 s entre pistas y registra heartbeats
   cada 15 s. Cada inicio de canción suma un play (con candado de 3 minutos por
   sesión).

### Contexto local

`update_local_context` corre cada 2 horas por `pg_cron`:

- Clima: Open-Meteo para Nezahualcóyotl (19.40, -98.99).
- Noticia: Google News RSS (Nezahualcóyotl / Ecatepec / Chimalhuacán).
- Si un origen falla, conserva el último valor válido de ese campo.
- Si ambos fallan, reutiliza el último contexto completo.
- Si no hay contexto, el prompt prohíbe mencionar clima o noticias.

En desarrollo también puedes refrescar desde `/admin → Contexto local`.

---

## Panel de administración

`/admin` requiere `ADMIN_PASSWORD` (mínimo 8 caracteres). La sesión es una
cookie HttpOnly firmada con HMAC (`ADMIN_SESSION_SECRET`), SameSite=Lax, y los
intentos de login se limitan por IP.

Secciones:

- **Resumen:** oyentes activos, sesiones del día, plays, retención, últimas
  voces, ciudades.
- **Artistas:** alta, edición, activar/desactivar, bio corta.
- **Canciones:** subida de archivo (hasta 40 MB) o URL directa, duración
  detectada en el navegador, edición y borrado.
- **Hosts:** personalidad, muletilla, horario, Voice ID, stability/style y
  botón **“Generar segmento de prueba”** por host.
- **Patrocinios:** negocio por bloque, mensaje, activar/desactivar.
- **Contexto local:** último contexto, refresco manual, métricas por artista.

---

## Variables de entorno

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Sí para `/admin` | Contraseña del panel (8+ caracteres) |
| `ADMIN_SESSION_SECRET` | Recomendada | Firma de la cookie de sesión |
| `SUPABASE_URL` | Para modo Supabase | `https://llhtwmbtpuzjuzijufnl.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Para modo Supabase | Solo servidor. Nunca `NEXT_PUBLIC_*` |
| `SUPABASE_VOICE_BUCKET` | No | Default `voice_segments` |
| `SUPABASE_MUSIC_BUCKET` | No | Default `songs` |
| `OPENAI_API_KEY` | No | Guiones con GPT-4o-mini |
| `OPENAI_MODEL` | No | Default `gpt-4o-mini` |
| `OPENAI_BASE_URL` | No | Default `https://api.openai.com/v1` |
| `LOCAL_LLM_URL` | No | LM Studio, ej. `http://localhost:1234/v1` |
| `LOCAL_LLM_MODEL` | No | Ej. `qwen3-8b` |
| `ELEVENLABS_API_KEY` | No | TTS real |
| `ELEVENLABS_MODEL` | No | Default `eleven_multilingual_v2` |
| `NEXT_PUBLIC_SITE_URL` | No | Metadata, robots, sitemap |
| `OPEN_METEO_URL`, `NEWS_RSS_URL` | No | Sobrescriben las fuentes |

Copia `.env.example` y complétalo. En Docker el archivo se llama `.env`.

---

## IA local con LM Studio (opcional)

1. Abre LM Studio y carga un modelo Qwen3.
2. Inicia el servidor local en el puerto 1234.
3. En `.env.local`:

   ```env
   LOCAL_LLM_URL=http://localhost:1234/v1
   LOCAL_LLM_MODEL=qwen3-8b
   ```

Si `OPENAI_API_KEY` existe, se usa primero. Si falla, se intenta LM Studio.
Si tampoco responde, se usa el generador demo local.

---

## Supabase

Todo el detalle está en **[docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md)**.

Resumen de lo que tienes que hacer tú (el proyecto ya está fijado):
`llhtwmbtpuzjuzijufnl`):

1. Copiar la **service_role key** a `SUPABASE_SERVICE_ROLE_KEY`.
2. Ejecutar `supabase/migrations/0001_init.sql` en el SQL Editor.
   - El acceso SQL automático falló con `28P01` (password de `postgres`), por
     eso el esquema no se aplicó desde aquí. Si el editor también falla,
     restablece la contraseña de la base primero.
3. Guardar `project_url` y `service_role_key` en Vault para el cron.
4. Desplegar las 4 edge functions con `--no-verify-jwt`.
5. Configurar `OPENAI_API_KEY` y `ELEVENLABS_API_KEY` como secretos de las
   funciones.
6. Poner los Voice IDs reales de los 4 hosts en `/admin`.

Funciones incluidas:

| Función | Auth | Qué hace |
| --- | --- | --- |
| `update_local_context` | Bearer service role | Clima + RSS con fallback |
| `generate_host_segment` | Bearer service role | Guion + TTS + Storage + DB |
| `get_now_playing` | Pública | Bloque, canción actual, patrocinador |
| `get_queue` | Pública | 3 bloques (9 canciones + 3 voces) |

La app Next.js no depende de estas funciones para funcionar: tiene su propia
capa (`src/lib/segment.ts`, `src/lib/local-context.ts`). Las funciones existen
para automatizar todo dentro de Supabase si más adelante quieres apagar el
servidor Node para la generación.

---

## Música

- **Demo:** `public/audio/*.wav`, generados con `pnpm audio:demo`.
- **Producción recomendada:** Cloudflare R2 con dominio propio. Pasos en
  **[docs/CLOUDFLARE-MUSICA.md](docs/CLOUDFLARE-MUSICA.md)**.
- **Alternativa:** bucket `songs` de Supabase Storage, subiendo desde `/admin`.

Ventaja de R2: egress gratis y CDN de Cloudflare. La app solo guarda la URL
pública en `songs.file_url`.

---

## Docker + Tailscale Serve

```bash
cp .env.example .env
# edita .env con ADMIN_PASSWORD, Supabase, OpenAI, ElevenLabs…
docker compose up -d --build
docker compose logs -f
```

El contenedor escucha solo en `127.0.0.1:3000`. Para publicarlo dentro de tu
tailnet:

```bash
tailscale serve --bg --https=443 http://127.0.0.1:3000
tailscale serve status
```

En versiones recientes de Tailscale también funciona:

```bash
tailscale serve --bg 3000
```

No uses `tailscale funnel` salvo que quieras exponer la radio a internet.
Tailscale Serve da HTTPS válido dentro de la tailnet, lo que ayuda al
reproducción en segundo plano en móvil (Media Session + `playsInline`).
No hay puertos abiertos en el router.

Persistencia en Docker:

- `frequencia-data` → `.data` (modo local)
- `frequencia-uploads` → `public/uploads`
- `frequencia-voice` → `public/voice`

Con Supabase configurado, la base y los audios viven en Supabase.

---

## API

| Ruta | Método | Uso |
| --- | --- | --- |
| `/api/queue` | GET | Cola de 3 bloques con semilla de 10 min |
| `/api/now-playing` | GET | Bloque, canción actual, contexto |
| `/api/segment` | POST | Genera guion + voz (`hostId`, `nextSongId`) |
| `/api/heartbeat` | POST | Sesión, play, pausa |
| `/api/artists` | GET | Artistas con plays y retención |
| `/api/admin/login` | POST | Login con contraseña |
| `/api/admin/logout` | POST | Cierra sesión |
| `/api/admin/data` | GET | Todo el panel |
| `/api/admin/artists` | POST | Crear artista |
| `/api/admin/artists/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/songs` | POST | Crear canción |
| `/api/admin/songs/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/upload` | POST | Subir audio (multipart) |
| `/api/admin/hosts/[id]` | PATCH | Personalidad / voz / horario |
| `/api/admin/sponsors` | POST | Crear patrocinador |
| `/api/admin/sponsors/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/context` | GET/POST | Leer / refrescar contexto |
| `/api/admin/segment` | POST | Segmento de prueba por host |

Todas las rutas de admin validan cookie y mismo origen. Las mutaciones usan
Zod para validar cuerpos.

---

## Estructura

```
src/
  app/                 páginas y route handlers
  components/          UI del reproductor, artistas y admin
  hooks/               motor de audio con crossfade
  lib/                 datos, prompts, IA, auth, storage
supabase/
  migrations/          esquema + RLS + storage + pg_cron
  functions/           edge functions Deno
scripts/               audio demo y reset local
docs/                  Supabase y Cloudflare paso a paso
```

---

## Criterios de aceptación

| Criterio | Estado |
| --- | --- |
| `pnpm install && pnpm dev` arranca sin claves | ✅ |
| Suena música y entra voz cada 3 canciones | ✅ (voz demo sin ElevenLabs) |
| El host cambia según el horario | ✅ |
| Editar personalidad aplica al siguiente segmento | ✅ (se lee de DB en cada llamada) |
| Falta de `bio_short` bloquea el segmento | ✅ (409 MISSING_BIO, se salta la voz) |
| Fallo de clima/RSS reutiliza el último contexto | ✅ |
| Cuatro voces distintas | ⚠️ requiere IDs reales de ElevenLabs por host |
| Reproducción en segundo plano en móvil | ✅ con HTTPS (Tailscale Serve) |
| Sin datos de artistas inventados | ✅ artistas ficticios locales marcados como demo |
| Sin TTS del navegador ni shows en vivo | ✅ |

---

## Seguridad

- Service role solo en servidor. Nunca en `NEXT_PUBLIC_*`.
- Cookie de admin HttpOnly, SameSite=Lax, Secure en producción, firmada con HMAC.
- Rate limit de login en memoria (8 intentos / 10 min / IP).
- Validación Zod en todas las mutaciones; límite de 200 KB por JSON.
- Uploads: extensión permitida, máximo 40 MB, nombre aleatorio.
- CSP, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy y Permissions-Policy
  en producción.
- RLS activo; escrituras solo por service role.
- `/admin` y `/api/*` fuera de robots.

---

## Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Next en desarrollo |
| `pnpm build` | Build de producción |
| `pnpm start` | Sirve el build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm audio:demo` | Genera los WAV demo (`--force` regenera) |
| `pnpm reset:local` | Borra `.data`, uploads y voces locales |

---

## Problemas comunes

**“Falta ADMIN_PASSWORD” en `/admin`.** Configura la variable y reinicia; el
panel se deshabilita a propósito si no hay contraseña.

**La etiqueta dice `Local` aunque puse Supabase.** Falta una de las dos
variables, hay espacios, o no reiniciaste el server.

**No suena la voz real.** El Voice ID sigue en `REEMPLAZAR_*`, falta
`ELEVENLABS_API_KEY`, o la cuenta no tiene crédito. El guion igual se genera y
se muestra en pantalla.

**El segmento se salta.** El artista no tiene `bio_short`. Completa la bio en
`/admin → Artistas`; es intencional para no inventar datos.

**El cron no actualiza el clima.** Faltan los secretos de Vault o la función no
está desplegada. Revisa `cron.job_run_details`.

**No se reproducen los WAV demo.** Ejecuta `pnpm audio:demo`; los archivos no se
versionan si el repo se clonó sin ellos.

---

## Licencia

MIT. Ver [LICENSE](LICENSE).

Hecho en Neza. 19.40° N, 98.99° O. 140.1 MHz imaginarios.
