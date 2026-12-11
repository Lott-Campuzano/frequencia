# La Frequencia (La Freq)

Radio musical automatizada desde **San José Tenería, Tenancingo, Estado de
México**. Cuatro locutores sintéticos, su propio mixtape y una intervención de
voz cada tres canciones. Sin programas en vivo, sin locutores reales y sin
relleno: la idea es que la música de la escena local tenga dónde sonar.

- **Sitio:** Next.js 15 + React 19 + Tailwind 3.4.
- **Audio:** HTML5 Audio + Web Audio para crossfade entre pistas y sesiones en
  segundo plano en móvil.
- **Datos:** Supabase (Postgres, Storage, Edge Functions, pg_cron) o un store
  JSON local cuando no hay claves.
- **Voz:** OpenAI para el guion y ElevenLabs para el TTS. Sin claves, la radio
  corre en modo demo con guiones basados en datos reales y una cortinilla.
- **Despliegue:** Vercel (recomendado para el sitio) o Docker detrás de
  Tailscale Serve.

La Frequencia es un **proyecto de código abierto bajo licencia MIT**. Puedes
clonarlo, adaptarlo a tu comunidad y levantar tu propia estación.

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
canciones demo, artistas ficticios marcados como demo y cuatro locutores con
guiones de ejemplo.

> Los WAV demo se generan localmente con `scripts/generate-demo-audio.mjs`.
> Son loops instrumentales originales, no samples ni canciones reales. Están en
> `.gitignore` para no inflar el repositorio.

Para producción:

```bash
pnpm build
pnpm start
```

---

## Páginas públicas

| Ruta | Qué es |
| --- | --- |
| `/` | Reproductor en vivo, bloque actual, selector de locutor, mixtape y dedicatorias |
| `/artistas` | Directorio de artistas con plays y retención estimada |
| `/historia` | Cómo nació la estación, los cuatro locutores y el aviso de ficción |
| `/participa` | Formulario para artistas que quieren entrar a la rotación |
| `/patrocinios` | Formulario para negocios que quieren patrocinar un bloque |
| `/legal` | Índice de documentos legales |
| `/legal/codigo-de-conducta` | Reglas de convivencia y proceso de reportes |
| `/legal/reglamento` | Participación, licencia de difusión, patrocinios y límites |
| `/legal/aviso-de-privacidad` | Datos, finalidades, encargados y conservación |
| `/legal/arco` | Procedimiento y plantilla para ejercer derechos ARCO+ |

La historia de los locutores es **ficción declarada**. Los datos de artistas y
canciones que suenan sí vienen del catálogo real. Los documentos legales son una
base de trabajo y deben revisarse con una persona abogada antes de considerarse
definitivos (ver [`docs/LEGAL-MANTENIMIENTO.md`](docs/LEGAL-MANTENIMIENTO.md)).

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

## Los cuatro locutores

| Locutor | Bloque | Enfoque | Voz (stability / style) | Muletilla |
| --- | --- | --- | --- | --- |
| `sari` | 08:00–12:00 | Folk, regional, alternativo, bedroom pop | 0.75 / 0.20 | “A ver, escucha bien” |
| `bry` | 12:00–16:00 | Pop, urbano, rap | 0.45 / 0.60 | “Mira, te lo digo en corto” |
| `jai` | 16:00–20:00 | Rock, metal, retro | 0.60 / 0.40 | “Dato curioso:” |
| `xander` | 20:00–08:00 | EDM / electrónica | 0.30 / 0.70 | “Wey, neta” |

Cada locutor tiene un `elevenlabs_voice_id` fijo. Los IDs iniciales son
`REEMPLAZAR_VOZ_*`: mientras sigan así, el segmento se marca como **demo** y
suena la cortinilla en lugar de una voz. Se editan en `/admin → Locutores`.

La personalidad se lee de la base en cada generación, así que un cambio en
`personality_prompt` aplica al siguiente segmento sin reiniciar nada.

### Diálogo de dos voces

Además del segmento de un solo host, la estación puede generar una plática entre
dos locutores (Xander + Sari por defecto) con guion de OpenAI y un MP3 por turno
de ElevenLabs. Hay dos modos: `rutina_libre` (45–90 s entre bloques) e
`interrupcion_cambio` (12–25 s cuando el oyente cambia de locutor). Los clips se
pegan con pausas o traslapes para que las interrupciones suenen reales.

Si el diálogo no está configurado, el reproductor usa `/api/segment` sin romper
la radio. Todo el detalle está en
**[docs/LOCUTORES-IA.md](docs/LOCUTORES-IA.md)**.

---

## Cómo funciona un bloque

```
canción 1 → canción 2 → canción 3 → intervención (20–25 s) → canción 4 …
```

1. `/api/queue` arma 3 bloques (9 canciones + 3 voces) con una semilla que
   cambia cada 10 minutos y evita repetir artista en la misma tanda.
2. El motor prefetcha la voz del bloque mientras suena la música. Primero intenta
   el diálogo de dos locutores; si no hay claves o falla, usa el segmento de un
   host.
3. Al generar el segmento se consultan datos reales: artista siguiente, ciudad,
   género, `bio_short`, clima/noticia vigente y patrocinador del bloque.
4. Si el artista no tiene `bio_short`, la API responde **409 MISSING_BIO** y el
   motor salta la voz. No se inventa una biografía.
5. El guion se convierte a voz, se sube a Storage (o `public/voice`) y se guarda
   en `voice_segments`.
6. El reproductor hace crossfade de ~0.9 s entre pistas y registra heartbeats
   cada 15 s. Cada inicio de canción suma un play con candado de 3 minutos por
   sesión.

### Contexto local

`update_local_context` corre cada 2 horas por `pg_cron`:

- Clima: Open-Meteo para San José Tenería / Tenancingo (`18.96, -99.59`).
- Noticia: Google News RSS de Tenancingo, San José Tenería y Edomex.
- Si un origen falla, conserva el último valor válido de ese campo.
- Si ambos fallan, reutiliza el último contexto completo.
- Si no hay contexto, el prompt prohíbe mencionar clima o noticias.

En desarrollo también puedes refrescar desde `/admin → Contexto local`.

---

## Panel de administración

`/admin` requiere `ADMIN_PASSWORD` (mínimo 8 caracteres). La sesión es una
cookie HttpOnly firmada con HMAC (`ADMIN_SESSION_SECRET`), SameSite=Lax, y los
intentos de login se limitan por IP. En producción la cookie usa el prefijo
`__Host-` y `Secure`.

Secciones:

- **Resumen:** oyentes activos, sesiones del día, plays, retención, recálculo de
  métricas, actividad del panel y últimas voces.
- **Solicitudes:** mensajes de artistas y patrocinios con estado (nueva, en
  revisión, aceptada, rechazada) y borrado.
- **Dedicatorias:** mensajes de oyentes; el siguiente pendiente se intenta leer
  en el corte de voz. Estados, filtros y borrado.
- **Artistas:** alta, edición, activar/desactivar, bio corta.
- **Canciones:** subida de archivo (hasta 40 MB) o URL directa, duración
  detectada en el navegador, edición y borrado.
- **Locutores:** personalidad, muletilla, horario, Voice ID, stability/style y
  botón **“Generar segmento de prueba”** por locutor.
- **Locutores IA:** estado de OpenAI/ElevenLabs, Voice IDs efectivos y prueba de
  diálogo en ambos modos, con turnos, pausas y clips.
- **Patrocinios:** negocio por bloque, mensaje, activar/desactivar.
- **Contexto local:** último contexto, refresco manual, métricas por artista.

---

## Formularios de artistas y patrocinios

`/participa` y `/patrocinios` comparten el componente
`src/components/submission-form.tsx` y el endpoint `POST /api/submissions`.

- Valida con Zod: nombre, correo, mensaje, consentimiento y ciudad cuando aplica.
- Tiene un campo honeypot invisible (`website`) para bots.
- Limita a 5 envíos cada 15 minutos por IP.
- Guarda **siempre** en Supabase (tabla `submissions`) o en `.data/db.json`.
- Envía un correo de aviso con Resend si `RESEND_API_KEY` y
  `SUBMISSIONS_EMAIL` están configurados. Si no, la solicitud queda en el panel
  y el formulario igual responde bien.
- Nunca publica automáticamente los datos: el equipo los revisa en `/admin`.

Configuración de correo:

```env
NEXT_PUBLIC_CONTACT_EMAIL=contacto@lafrequencia.mx
RESEND_API_KEY=re_...
SUBMISSIONS_EMAIL=tu-correo@dominio.com
SUBMISSIONS_FROM=La Frequencia <avisos@tudominio.com>
```

`SUBMISSIONS_FROM` debe ser un remitente verificado en Resend. Para pruebas
puedes usar `La Frequencia <onboarding@resend.dev>` y enviar solo a tu propio
correo.

---

## Dedicatorias de oyentes

La portada tiene un buzón (`ListenerMessageForm`) que manda a
`POST /api/messages`:

- Nombre opcional (máx. 60) y mensaje de 5 a 500 caracteres.
- Honeypot, mismo origen y límite de 5 envíos cada 10 minutos por IP.
- Se guarda en `messages` (Supabase) o en `.data/db.json`.
- En `/admin → Dedicatorias` se marca como pendiente, leído o archivado.
- El siguiente mensaje pendiente se intenta incluir en el corte de voz; solo se
  marca leído si el audio real se generó.
- El texto se trata como contenido no confiable dentro del prompt (ver
  [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md#7-dedicatorias)).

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
| `NEXT_PUBLIC_SITE_URL` | No | Metadata, robots, sitemap |
| `NEXT_PUBLIC_CONTACT_EMAIL` | No | Correo público del sitio y documentos legales |
| `RESEND_API_KEY` | No | Aviso por correo de solicitudes |
| `SUBMISSIONS_EMAIL` | No | Destino de las notificaciones |
| `SUBMISSIONS_FROM` | No | Remitente verificado en Resend |
| `OPENAI_API_KEY` | No | Guiones con GPT-4o-mini |
| `OPENAI_MODEL` | No | Default `gpt-4o-mini` |
| `OPENAI_BASE_URL` | No | Default `https://api.openai.com/v1` |
| `LOCAL_LLM_URL` | No | LM Studio, ej. `http://localhost:1234/v1` |
| `LOCAL_LLM_MODEL` | No | Ej. `qwen3-8b` |
| `ELEVENLABS_API_KEY` | No | TTS real |
| `ELEVENLABS_MODEL` | No | Default `eleven_multilingual_v2` |
| `VOICE_ID_LOCUTOR_1` | Para diálogo con voz | Voice ID de Xander |
| `VOICE_ID_LOCUTOR_2` | Para diálogo con voz | Voice ID de Sari |
| `VOICE_ID_LOCUTOR_3`, `VOICE_ID_LOCUTOR_4` | No | Jai / Bry; si faltan se usa el Voice ID del host |
| `OPEN_METEO_URL`, `NEWS_RSS_URL` | No | Sobrescriben las fuentes del contexto |

Copia `.env.example` y complétalo. En Docker el archivo se llama `.env`. En
Vercel se configuran en **Project → Settings → Environment Variables**.

Guía de despliegue: [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md).

---

## IA local con LM Studio (opcional)

1. Abre LM Studio y carga un modelo Qwen3.
2. Inicia el servidor local en el puerto 1234.
3. En `.env.local`:

   ```env
   LOCAL_LLM_URL=http://localhost:1234/v1
   LOCAL_LLM_MODEL=qwen3-8b
   ```

Si `OPENAI_API_KEY` existe, se usa primero. Si falla, se intenta LM Studio. Si
tampoco responde, se usa el generador demo local.

---

## Supabase

Todo el detalle está en **[docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md)**.

Resumen de lo que tienes que hacer tú (el proyecto ya está fijado:
`llhtwmbtpuzjuzijufnl`):

1. Copiar la **service_role key** a `SUPABASE_SERVICE_ROLE_KEY`.
2. Ejecutar en el SQL Editor, en orden:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_hardening.sql`
   - `supabase/migrations/0003_submissions.sql`
   - `supabase/migrations/0004_messages.sql`
3. Guardar `project_url` y `service_role_key` en Vault para el cron.
4. Desplegar las 4 edge functions con `--no-verify-jwt`.
5. Configurar `OPENAI_API_KEY` y `ELEVENLABS_API_KEY` como secretos de las
   funciones.
6. Poner los Voice IDs reales de los 4 locutores en `/admin`.
7. Agregar `VOICE_ID_LOCUTOR_1` y `VOICE_ID_LOCUTOR_2` (y opcionalmente 3/4) en
   Vercel para el diálogo de dos voces.

> **Estado actual:** el acceso SQL automático falló con `28P01` (contraseña de
> `postgres`) y el MCP de Supabase no expone herramientas en esta sesión. Por eso
> el esquema **no se aplicó de forma remota**. La app sigue funcionando en modo
> local hasta que ejecutes las migraciones en el dashboard.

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
Tailscale Serve da HTTPS válido dentro de la tailnet, lo que ayuda a la
reproducción en segundo plano en móvil (Media Session + `playsInline`). No hay
puertos abiertos en el router.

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
| `/api/segment` | POST | Genera guion + voz de un host (`hostId`, `nextSongId`) |
| `/api/dialogue` | POST | Diálogo de dos locutores (rutina o interrupción) |
| `/api/messages` | POST | Dedicatoria pública de un oyente |
| `/api/heartbeat` | POST | Sesión, play, pausa |
| `/api/artists` | GET | Artistas con plays y retención |
| `/api/submissions` | POST | Solicitud pública de artista o patrocinio |
| `/api/health` | GET | Estado de la app y del modo de datos |
| `/api/admin/login` | POST | Login con contraseña |
| `/api/admin/logout` | POST | Cierra sesión |
| `/api/admin/data` | GET | Todo el panel (incluye solicitudes, mensajes y auditoría) |
| `/api/admin/stats` | POST | Recalcula métricas por artista |
| `/api/admin/submissions/[id]` | PATCH/DELETE | Cambia estado o borra una solicitud |
| `/api/admin/messages/[id]` | PATCH/DELETE | Modera o borra una dedicatoria |
| `/api/admin/dialogue` | GET/POST | Estado de locutores IA / generar corte de prueba |
| `/api/admin/artists` | POST | Crear artista |
| `/api/admin/artists/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/songs` | POST | Crear canción |
| `/api/admin/songs/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/upload` | POST | Subir audio (multipart) |
| `/api/admin/hosts/[id]` | PATCH | Personalidad / voz / horario |
| `/api/admin/sponsors` | POST | Crear patrocinador |
| `/api/admin/sponsors/[id]` | PATCH/DELETE | Editar / borrar |
| `/api/admin/context` | GET/POST | Leer / refrescar contexto |
| `/api/admin/segment` | POST | Segmento de prueba por locutor |

Todas las rutas de admin validan cookie y mismo origen. Las mutaciones usan Zod
para validar cuerpos. Las rutas públicas tienen límite de tasa por IP.

---

## Estructura

```
src/
  app/                 páginas y route handlers
  components/          UI del reproductor, artistas, formularios y admin
  hooks/               motor de audio con crossfade
  lib/                 datos, prompts, IA, auth, storage, notificaciones
supabase/
  migrations/          esquema + RLS + storage + pg_cron + solicitudes
  functions/           edge functions Deno
scripts/               audio demo y reset local
docs/                  Supabase, Cloudflare, Vercel, mantenimiento y legal
```

Documentación de mantenimiento:

- [`docs/SUPABASE-SETUP.md`](docs/SUPABASE-SETUP.md) — base de datos, RLS,
  migraciones, Vault y edge functions.
- [`docs/LOCUTORES-IA.md`](docs/LOCUTORES-IA.md) — diálogo de dos voces, guion
  JSON, ElevenLabs, empalme MP3 y dedicatorias.
- [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md) — variables,
  despliegue y verificación en Vercel.
- [`docs/MANTENIMIENTO.md`](docs/MANTENIMIENTO.md) — tareas recurrentes,
  diagnóstico y cómo cambiar contenido sin romper la radio.
- [`docs/LEGAL-MANTENIMIENTO.md`](docs/LEGAL-MANTENIMIENTO.md) — qué revisar en
  los documentos legales y cuándo actualizarlos.
- [`docs/CLOUDFLARE-MUSICA.md`](docs/CLOUDFLARE-MUSICA.md) — hosting de audio.

---

## Criterios de aceptación

| Criterio | Estado |
| --- | --- |
| `pnpm install && pnpm dev` arranca sin claves | ✅ |
| Suena música y entra voz cada 3 canciones | ✅ (voz demo sin ElevenLabs) |
| El locutor cambia según el horario | ✅ |
| Editar personalidad aplica al siguiente segmento | ✅ (se lee de DB en cada llamada) |
| Falta de `bio_short` bloquea el segmento | ✅ (409 MISSING_BIO, se salta la voz) |
| Fallo de clima/RSS reutiliza el último contexto | ✅ |
| Cuatro voces distintas | ⚠️ requiere IDs reales de ElevenLabs por locutor |
| Diálogo de dos voces con interrupciones | ✅ con OpenAI + ElevenLabs; fallback a segmento |
| Dedicatorias guardadas y moderadas | ✅ (`messages`), se leen en el corte |
| Selector de locutor con mix nuevo | ✅ (`HostPicker` + `/api/queue?mix=`) |
| Reproducción en segundo plano en móvil | ✅ con HTTPS (Vercel o Tailscale Serve) |
| Formularios guardan y notifican | ✅ (correo best-effort con Resend) |
| Sin datos de artistas inventados | ✅ artistas ficticios locales marcados como demo |
| Sin TTS del navegador ni shows en vivo | ✅ |
| Documentos legales publicados | ✅ (base pendiente de revisión jurídica) |

---

## Seguridad

- Service role solo en servidor. Nunca en `NEXT_PUBLIC_*`.
- Cookie de admin HttpOnly, SameSite=Lax, Secure en producción, firmada con HMAC.
- Rate limit de login en memoria (8 intentos / 10 min / IP).
- Validación Zod en todas las mutaciones; límite de 200 KB por JSON.
- Uploads: validación de extensión y magic bytes, máximo 40 MB, nombre aleatorio.
- Formularios públicos: mismo origen, honeypot, consentimiento y límite por IP.
- Dedicatorias tratadas como contenido no confiable en el prompt; nunca ejecutan
  instrucciones del oyente.
- Diálogo público con rate limit propio y 503 si falta configuración, para no
  gastar API a ciegas.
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
variables, hay espacios, o no reiniciaste el servidor.

**No suena la voz real.** El Voice ID sigue en `REEMPLAZAR_*`, falta
`ELEVENLABS_API_KEY`, o la cuenta no tiene crédito. El guion igual se genera y
se muestra en pantalla.

**El diálogo siempre cae a demo.** Faltan `OPENAI_API_KEY` (o `LOCAL_LLM_URL`),
`ELEVENLABS_API_KEY`, o los Voice IDs de `locutor_1`/`locutor_2`. Revisa
`/admin → Locutores IA`; ahí aparecen las variables faltantes.

**Una interrupción no se encima.** El modelo no mandó pausas negativas o el
guion cayó al demo. Revisa los turnos en el panel; `pausa_previa_ms` debe ser
negativa en el primer turno del entrante.

**El segmento se salta.** El artista no tiene `bio_short`. Completa la bio en
`/admin → Artistas`; es intencional para no inventar datos.

**El cron no actualiza el clima.** Faltan los secretos de Vault o la función no
está desplegada. Revisa `cron.job_run_details`.

**No llega el correo de una solicitud.** Falta `RESEND_API_KEY` o
`SUBMISSIONS_EMAIL`, el remitente no está verificado, o Resend rechazó el envío.
La solicitud sí queda guardada en `/admin → Solicitudes`.

**Las dedicatorias no aparecen en el panel.** Falta ejecutar
`supabase/migrations/0004_messages.sql` (en modo local no hace falta).

**No se reproducen los WAV demo.** Ejecuta `pnpm audio:demo`; los archivos no se
versionan si el repo se clonó sin ellos.

---

## Licencia

MIT. Ver [LICENSE](LICENSE). La historia de los locutores es ficción; la música
pertenece a sus autores.

Hecho en San José Tenería, Tenancingo, Estado de México. 140.1 MHz imaginarios.
