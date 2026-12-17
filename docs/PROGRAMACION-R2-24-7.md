# Programación 24/7, Intervenciones cada 6 Canciones, Sesiones Activas y Reciclaje en Cloudflare R2 (v3.1.0)

Esta guía documenta la arquitectura operativa incorporada en **La Freqüencia v3.1.0** para transmitir música continua las 24 horas del día, reducir drásticamente el consumo de APIs de IA/voz y mantener un almacenamiento controlado bajo un tope estricto de **3 GB**.

---

## 1. Bloques continuos 24/7 (4 turnos exactos de 6 horas)

Definidos en [`src/lib/radio.ts`](../src/lib/radio.ts), [`supabase/functions/_shared/radio.ts`](../supabase/functions/_shared/radio.ts) y migración [`0009_v31_r2_clips_sessions_247.sql`](../supabase/migrations/0009_v31_r2_clips_sessions_247.sql) sobre zona horaria `America/Mexico_City`:

| Locutor | Turno | Horario (CDMX) | Géneros principales |
|---|---|---|---|
| **Xander** | Madrugada | `00:00 – 06:00` | EDM, Electrónica, Glitch |
| **Sari** | Mañana | `06:00 – 12:00` | Folk, Regional Mexicano, Bedroom Pop |
| **Bry** | Tarde | `12:00 – 18:00` | Pop, Urbano, Rap |
| **Jai** | Noche | `18:00 – 00:00` | Rock, Metal, Retro |

La música se reproduce de forma continua en cada bloque sin huecos horarios.

---

## 2. Cadencia de intervenciones: de 3 a 6 canciones

- La constante `SONGS_PER_INTERVENTION = 6` (`src/lib/radio.ts` y `supabase/functions/_shared/radio.ts`) controla tanto `/api/queue`, la carga inicial SSR en `/` y la Edge Function `get_queue`.
- Cada bloque de reproducción intercala **6 canciones consecutivas** antes de programar 1 intervención o diálogo entre locutores, logrando un ritmo más musical y reduciendo a la mitad el volumen de síntesis de voz.

---

## 3. Puerta estricta de sesiones activas y prevención de "sesiones fantasma"

Implementada en [`src/lib/active-sessions.ts`](../src/lib/active-sessions.ts), [`src/app/api/heartbeat/route.ts`](../src/app/api/heartbeat/route.ts) y [`src/hooks/use-radio-engine.ts`](../src/hooks/use-radio-engine.ts):

1. **Si NO hay sesiones activas de oyentes (`activeListeners === 0`):**
   - `generateSegment` (`src/lib/segment.ts`) y `generateDialogue` (`src/lib/dialogue.ts`) devuelven `{ pausedIdle: true, audioUrl: null }` **antes** de invocar a OpenAI o ElevenLabs.
   - En el cliente, los visitantes que aún no inician reproducción no pre-disparan síntesis de voz.
2. **Cuando un oyente inicia reproducción:**
   - El motor envía un latido (`heartbeat`) inmediato y lo renueva cada **15 segundos** mientras suena (incluyendo móvil con pantalla bloqueada).
   - La ventana de sesión activa es **`ACTIVE_SESSION_TTL_MS = 45 s`**.
3. **Cero sesiones fantasma:**
   - Al cerrar definitivamente la pestaña o la app del navegador (`pagehide` no persistido / `beforeunload`), el navegador envía `navigator.sendBeacon("/api/heartbeat", { event: "session_end", state: "ended" })` eliminando la sesión al instante.
   - Adicionalmente, un job `pg_cron` en Supabase (`cleanup-v31-ghost-sessions`, cada 10 minutos) elimina filas inactivas mayores a 3 minutos.
   - Los administradores en `/admin` conservan `bypassSessionCheck: true` exclusivamente en `/api/admin/segment` y `/api/admin/dialogue` para probar voces aunque no haya oyentes conectados.

---

## 4. Pool de clips en Cloudflare R2: reciclaje aleatorio, TTL y tope de `3 GB`

Implementado en [`src/lib/r2-clips.ts`](../src/lib/r2-clips.ts) y tabla privada `public.voice_clip_pool` (RLS *fail-closed*):

- **Bucket público de entrega:** `https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev` (configurable vía `R2_PUBLIC_URL`).
- **Cliente S3 sin dependencias externas (0 CVE):** firma cada operación `PUT` y `DELETE` con **AWS Signature Version 4** usando únicamente `node:crypto`. Si no existen credenciales de escritura (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`), el sistema degrada automáticamente a Supabase Storage o almacenamiento local sin romper la radio.
- **Reciclaje aleatorio de clips y guiones:**
  - Cada cortina, transición o intervención se genera **una vez**, se sube al pool R2 y se **recicla aleatoriamente** (ponderando hacia los clips menos reproducidos para mantener variedad) entre las sesiones de oyentes.
  - Cuando aún no se alcanza el mínimo de clips para reciclar audio, `pickRecycledScript` reutiliza guiones editoriales vigentes para ahorrar tokens de OpenAI.
- **Política de vigencia (TTL):**
  - **Clips reutilizables** (`reusable`, `transition`, `curtain`): vigencia mínima de **30 días** (`REUSABLE_CLIP_TTL_DAYS = 30`). Al vencer se eliminan de R2 y de la tabla para refrescar material.
  - **Clips de noticias** (`news`): vigencia estricta de **24 horas** (`NEWS_CLIP_TTL_HOURS = 24`). Al vencer se eliminan automáticamente para generar noticias nuevas del día.
- **Tope máximo estricto de `3 GB` (`R2_MAX_POOL_BYTES = 3 GiB`):**
  - Antes de subir cualquier clip nuevo (`enforceR2QuotaAndTtl`), el motor elimina primero todos los clips expirados por TTL.
  - Si el tamaño acumulado + el nuevo archivo supera `3 GB`, depura automáticamente los clips más antiguos y menos reproducidos (`last_played_at ASC, play_count ASC, created_at ASC`) hasta bajar por debajo del **90 % (`2.7 GB`)**.
- **Monitoreo y depuración manual en `/admin`:**
  - Disponible en `/admin → Emergencia` y vía `GET / POST /api/admin/r2-cleanup`.
