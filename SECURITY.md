# Seguridad en La Freqüencia (v3.0.0)

Tomamos la seguridad con rigor de estándar **ISO/IEC 27001** incluso siendo un proyecto Open Source comunitario. Aquí documentamos el blindaje de frontend, backend, base de datos, dependencias, ingesta multimedia y los umbrales exactos de bloqueo por IP.

---

## 1. Umbrales exactos de bloqueo por IP y protección DDoS (`src/lib/rate-limit.ts`)

Todos los límites se aplican por dirección IP combinando caché acotada en memoria (`MAX_BUCKETS = 8000` para evitar OOM bajo DDoS) con persistencia distribuida en PostgreSQL (`public.ip_rate_limits` vía `rateLimitPersistent()`):

| Ruta / Operación | Umbral permitido antes del bloqueo | Ventana | Acción al exceder |
|---|---|---|---|
| **Login de administración (`POST /api/admin/login`)** | **5 intentos fallidos** | **15 minutos** | **Bloqueo temporal de la IP por 15 minutos** (`HTTP 429` + `Retry-After`) |
| **Ingesta multimedia (`/api/admin/upload`, `/api/admin/upload-image`, `/api/admin/ingest`)** | **1 archivo / enlace** | **1 minuto** | Rechazo `HTTP 429` (y `HTTP 413` si excede 200 MB en audio o 10 MB en portada) |
| **Lectura pública de APIs (`/api/queue`, `/api/now-playing`, `/api/artists`, `/api/announcements`)** | **120 peticiones** | **1 minuto** | `HTTP 429` |
| **Formularios públicos (`/api/messages`, `/api/submissions`)** | **6 envíos** | **10 minutos** | `HTTP 429` + honeypot silencioso + bot de moderación |
| **Generación de segmentos/diálogos (`/api/segment`, `/api/dialogue`)** | **4 peticiones** | **1 minuto** | `HTTP 429` |
| **Métricas Rewind (`/api/rewind`)** | **30 peticiones** | **1 minuto** | `HTTP 429` |
| **Heartbeat de escucha (`/api/heartbeat`)** | **20 peticiones** | **1 minuto** | `HTTP 429` |
| **Auto-curación de duración (`/api/songs/duration`)** | **20 peticiones** | **1 minuto** | `HTTP 429` |

---

## 2. Blindaje por capa

1. **Sanitización integral (`src/lib/sanitize.ts` y `src/lib/schemas.ts`):**
   - Todas las entradas de usuario (dedicatorias, anuncios, locutores, canciones, parámetros de URL y formularios) pasan por esquemas **Zod** estrictos y `sanitizePlainText()` / `sanitizeSafeUrl()`.
   - Previene XSS (*Cross-Site Scripting*), inyección HTML/script, *path traversal* (`../`), caracteres bidireccionales engañosos (BiDi / *Trojan Source*), credenciales embebidas en URL (`user:pass@host`) y homógrafos IDN/punycode (`xn--`).
2. **Separación de credenciales y autenticación de `/admin` (`src/lib/auth.ts`):**
   - `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `RESEND_API_KEY`, `GOOGLE_MAPS_API_KEY`, `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` existen **exclusivamente** en servidor (cero prefijo `NEXT_PUBLIC_`).
   - Contraseña comparada con `timingSafeEqual` sobre hash SHA-256.
   - Cookie de sesión `HttpOnly`, `SameSite=Lax`, `Secure`, firmada con HMAC-SHA256 y prefijo `__Host-fq_admin` en producción.
   - Validación CSRF (`sameOrigin`) en mutaciones y control de acceso en todas las rutas `/api/admin/*`.
   - Manejo seguro de errores: las respuestas públicas nunca filtran trazas internas ni secretos.
3. **Protección contra inyección SQL y Row Level Security (RLS) en Supabase:**
   - Uso exclusivo de consultas parametrizadas mediante el SDK oficial de Supabase (cero concatenación SQL).
   - **RLS habilitado en el 100 % de las tablas** con políticas explícitas *fail-closed* (`deny_public_access` para tablas privadas) verificadas con Supabase Security Advisors.
   - Lectura pública restringida únicamente a catálogos públicos (`locutores` activos sin columnas privadas, `artists` activos, `songs`, `announcements` activos, `local_context`, `artist_stats`, `sponsors` activos).
   - Tablas privadas (exclusivas de `service_role`): `submissions`, `messages`, `listening_sessions`, `voice_segments`, `admin_audit`, `locutor_topics`, `moderation_terms`, `moderation_logs`, `rewind_events`, `media_security_logs`, `media_ingest_jobs`, `ip_rate_limits`, `emergency_state`.
   - Funciones RPC revocadas de `public`, `anon` y `authenticated`.
   - **Privacidad en Rewind (`/rewind`):** las métricas de escucha por IP se almacenan únicamente como **HMAC-SHA256 truncado**, sin guardar datos personales ni exigir cuentas.
4. **Seguridad Anti-Malware, Cuarentena y Anti-SSRF (`src/lib/media-security.ts` y `src/lib/media-pipeline.ts`):**
   - Validación estricta por **Magic Bytes** (primeros 16 bytes reales) para `.mp3`, `.wav`, `.ogg`, `.flac`, `.jpg`, `.jpeg`, `.png`, `.webp`.
   - Rechazo inmediato de dobles extensiones (`.mp3.exe`, `.jpg.html`, `.png.php`), firmas peligrosas (`MZ`, `\x7fELF`, `<html`, `<?php`, `#!/bin`, `<script`, `%PDF`) y bloqueo absoluto de `.svg` en subidas de usuarios.
   - Cuarentena aislada (`/uploads/quarantine/`), maestros privados (`/storage/masters/`, bucket `masters_private`) y transcodificación obligatoria desde cero (`ffmpeg` con `-vn -dn -sn -map_metadata -1 -map_chapters -1` y watchdog `120 s` + `SIGKILL`).
   - Protección **Anti-SSRF** en ingesta de enlaces externos y proxy `/api/audio-proxy`: solo `http`/`https`, máximo 3 redirecciones revalidadas, bloqueo de `localhost`, `127.0.0.1`, `10.x`, `192.168.x`, `172.16.x–31.x`, `169.254.169.254`, `metadata.google.internal` y `.internal`.
   - Auditoría persistente en `public.media_security_logs` (IP, SHA-256, tipo, resultado y motivo de rechazo); los binarios rechazados se destruyen al instante.
5. **Seguridad de la cadena de suministro (*Supply Chain* y 0 CVE):**
   - Dependencias fijadas con hashes exactos en `pnpm-lock.yaml` e instaladas con `--frozen-lockfile`.
   - Prohibición verificada automáticamente de hooks `preinstall`/`postinstall`/`install` en `package.json` y de binarios ejecutables en `public/`.
   - Compuerta obligatoria `pnpm audit --audit-level=high` en la rama `test` exigiendo **cero vulnerabilidades críticas o altas CVE** antes de pasar a producción.
6. **Cabeceras HTTP de seguridad (`next.config.ts`):**
   - `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Accept-Ranges: bytes` y `Content-Disposition: inline` para recursos multimedia.
7. **Bot de moderación:**
   - Moderación automática de dedicatorias y anuncios de negocios integrada con API de moderación y lista negra administrable en tiempo real desde `/admin → Moderación`.

---

## 3. Cómo auditar la seguridad localmente

```bash
pnpm test:all                  # 10 pruebas unitarias + 13 dominios ISO 25010 & 27001
pnpm audit --audit-level=high  # Auditoría CVE de dependencias
```

El programa completo y reutilizable de auditoría también está disponible en [`Lott-Campuzano/frequencia-security-qa`](https://github.com/Lott-Campuzano/frequencia-security-qa).

---

## 4. Reportar una vulnerabilidad

Si detectas un problema de seguridad, no lo publiques en un issue abierto con pasos explotables. Abre un *Security Advisory* privado en GitHub (`Security -> Advisories`) para coordinar la corrección antes de su divulgación pública.
