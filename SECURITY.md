# Seguridad en La Freqüencia

Tomamos la seguridad en serio incluso siendo un proyecto comunitario pequeño. Aquí resumimos cómo está protegida la app y cómo reportar un fallo.

## Medidas implementadas

1. **Separación de credenciales:** `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `RESEND_API_KEY`, `GOOGLE_MAPS_API_KEY` y `ADMIN_PASSWORD` solo existen en el servidor. Ninguna usa el prefijo `NEXT_PUBLIC_`.
2. **Row Level Security (RLS) en Supabase:** las 12 tablas de `public` tienen RLS habilitado.
   - Tablas públicas de solo lectura: `hosts`, `artists` (activos), `songs`, `local_context`, `artist_stats`, `sponsors` (activos).
   - Tablas privadas (solo `service_role`): `submissions`, `messages`, `listening_sessions`, `voice_segments`, `admin_audit`, `host_topics`.
   - Funciones RPC (`increment_song_plays`, `refresh_artist_stats`): revocadas de `public`, `anon` y `authenticated`; solo `service_role` puede ejecutarlas.
3. **Autenticación de `/admin`:** contraseña comparada con `timingSafeEqual` sobre hash SHA-256, cookie `HttpOnly`, `SameSite=Lax`, `Secure` + prefijo `__Host-` en producción, firmada con HMAC-SHA256 y límite de intentos por IP.
4. **Protección CSRF y anti-spam:**
   - Validación `sameOrigin` en mutaciones `POST`/`PATCH`/`DELETE`.
   - Rate limit por IP en formularios, heartbeats, auto-curación de duración y generación de voz.
   - Campo honeypot silencioso en `/api/messages` y `/api/submissions`.
5. **Protección SSRF en proxy y lector de enlaces externos:**
   - `/api/audio-proxy` solo reproduce canciones registradas por UUID en la base de datos (no acepta URLs arbitrarias en la query).
   - [`isSafePublicAudioUrl`](src/lib/audio-meta.ts) bloquea loopback (`127.0.0.0/8`, `::1`, `localhost`), rangos privados (`10/8`, `172.16/12`, `192.168/16`, `100.64/10`, `fc00::/7`, `fe80::/10`), metadata cloud (`169.254.169.254`) y valida también la URL destino tras redirecciones HTTP.
   - `/api/songs/duration` nunca confía en duraciones enviadas por el navegador: solo recibe `songId` y consulta el archivo directamente desde el servidor.
6. **Validación estricta de entradas y archivos:**
   - Todos los JSON pasan por esquemas Zod (`src/lib/schemas.ts`), bloqueando URLs peligrosas (`javascript:`, `data:`).
   - Las subidas de audio e imagen verifican *magic bytes* reales del archivo (no confían en la extensión ni en el MIME del navegador) y rechazan SVG subidos por usuarios para evitar XSS almacenado.
7. **Cabeceras HTTP:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS y `Content-Security-Policy` en producción.

## Cómo probar la seguridad localmente

```bash
pnpm build && pnpm start
# En otra terminal:
pnpm test:security
```

## Reportar una vulnerabilidad

Si encuentras un problema de seguridad, por favor no lo publiques en un issue abierto con pasos explotables. Escribe al correo de contacto del proyecto o abre un *Security Advisory* privado en GitHub (`Security -> Advisories`).
