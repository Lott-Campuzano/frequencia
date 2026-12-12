# Desplegar La Freqüencia en Vercel

Vercel es la forma más rápida de publicar la app Next.js sin administrar servidores: ejecuta las páginas y los route handlers (`/api/*`), mientras la base de datos y el almacenamiento viven en Supabase (y la música en Cloudflare R2 o el proveedor de enlaces externos que prefieras). Si prefieres hospedar todo por tu cuenta, usa `docker-compose.yml` + Tailscale (ver [`README.md`](../README.md)).

> **Cuándo funciona sin configurar nada:** si despliegas el repositorio sin variables de entorno, la app arranca en modo demo local (`.data/db.json`). Para una instancia real en producción necesitas al menos `ADMIN_PASSWORD`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.

---

## 1. Requisitos previos

1. Un *fork* o copia del repositorio en GitHub (`Lott-Campuzano/frequencia`).
2. Un proyecto propio en Supabase con las **7 migraciones** (`0001_init.sql` a `0007_host_topics.sql`) ejecutadas en orden — ver [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md).
3. Tu clave `service_role` de Supabase (solo para el servidor).
4. *(Opcional)* Una cuenta de [Resend](https://resend.com) si quieres recibir notificaciones por correo cuando lleguen solicitudes desde `/participa`, `/patrocinios` o `/anuncios`.

---

## 2. Importar el proyecto en Vercel

1. Entra a <https://vercel.com/new> e importa el repositorio desde GitHub.
2. **Framework Preset:** selecciona **Next.js**.
   > **Por qué existe [`vercel.json`](../vercel.json):** fija `"framework": "nextjs"` de manera explícita para evitar el error `No entrypoint found in "/vercel/build"` cuando se migra un proyecto que antes corría la versión `v1` (Node estático). Si tu proyecto tenía un *Output Directory* personalizado, déjalo vacío (por defecto).
3. **Root Directory:** `./` (`package.json` está en la raíz).
4. **Build Command:** `pnpm build` (Vercel detecta `pnpm` automáticamente).

---

## 3. Variables de entorno

En **Project → Settings → Environment Variables**, agrega las variables necesarias (marca **Production** y, si quieres probar en ramas, **Preview**):

| Variable | Valor de ejemplo | Cuándo hace falta |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://tu-radio.vercel.app` | Siempre en producción (sin barra final; usada en metadata, `robots.txt` y `sitemap.xml`) |
| `ADMIN_PASSWORD` | contraseña larga (8+ caracteres) | Para habilitar `/admin` |
| `ADMIN_SESSION_SECRET` | cadena aleatoria de 32+ caracteres | Recomendada para firmar la cookie de sesión |
| `SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` | Para conectar PostgreSQL y Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | llave secreta `service_role` | Solo servidor (nunca `NEXT_PUBLIC_*`) |
| `SUPABASE_VOICE_BUCKET` | `voice_segments` | Opcional (valor por defecto) |
| `SUPABASE_MUSIC_BUCKET` | `songs` | Opcional (valor por defecto) |
| `SUPABASE_MEDIA_BUCKET` | `media` | Opcional (valor por defecto) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | correo público del proyecto | Aparece en páginas legales y contacto |
| `OPENAI_API_KEY` | `sk-...` | Opcional: guiones con IA en vivo |
| `OPENAI_MODEL` | `gpt-4o-mini` | Opcional (valor por defecto) |
| `ELEVENLABS_API_KEY` | clave de ElevenLabs | Opcional: síntesis de voces reales |
| `ELEVENLABS_MODEL` | `eleven_multilingual_v2` o `eleven_v3` | Opcional (`eleven_v3` habilita audio tags nativos como `[scoffs]` y `[chuckles]`) |
| `GOOGLE_MAPS_API_KEY` | llave Places API | Opcional (si falta, usa OpenStreetMap gratis) |
| `RESEND_API_KEY` | `re_...` | Opcional: correos al recibir solicitudes |
| `SUBMISSIONS_EMAIL` | correo receptor de solicitudes | Opcional (requiere Resend) |
| `SUBMISSIONS_FROM` | remitente verificado en Resend | Opcional (requiere Resend) |
| `VOICE_ID_LOCUTOR_1..4` | Voice IDs de respaldo | Opcionales: `/admin → Locutores` siempre tiene prioridad |

**Cómo funcionan las prioridades:**
- **Nunca** pongas `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY` ni `ELEVENLABS_API_KEY` en variables `NEXT_PUBLIC_*`.
- Los Voice IDs y los **5 parámetros de voz** (`stability`, `style_exaggeration`, `similarity_boost`, `speed`, `use_speaker_boost`) se editan directamente en `/admin → Locutores` y tienen prioridad sobre las variables `VOICE_ID_LOCUTOR_*`.

---

## 4. Desplegar y verificar en 1 clic

1. Cada push o PR a `main` dispara automáticamente el build de Vercel (`pnpm build`).
2. Una vez arriba, entra a `/admin` → **Locutores IA** y pulsa **"Probar APIs en vivo"** (`POST /api/admin/ai-test`) para validar en segundos:
   - **OpenAI:** conectividad y respuesta real del modelo.
   - **ElevenLabs:** cuota de suscripción y síntesis real de las **4 voces**.
   - **Supabase Storage:** subida real con `Buffer` al bucket `voice_segments` (con reproductor de prueba ahí mismo).
   - **Canciones externas:** estado `HEAD`, `Content-Type` y CORS de los enlaces registrados.
3. En `/admin` → **Locutores**, ajusta los controles o aplica el preset **"Compas natural"** y prueba **Generar segmento de prueba**.
4. En `/admin` → **Canciones**, pega un enlace (Cloudflare R2, Google Drive público, Dropbox, OneDrive o GitHub) para comprobar que detecta la duración solo, o pulsa **"Sincronizar duraciones"** si migraste canciones antiguas.
5. Confirma que `/`, `/artistas`, `/historia`, `/anuncios`, `/participa`, `/patrocinios` y `/api/health` respondan sin errores.

---

## 5. Diagnóstico rápido

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app indica `Local` | Faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` (o tienen espacios) | Revisa las variables y haz Redeploy |
| `/admin` dice "no configurado" | Falta `ADMIN_PASSWORD` (mínimo 8 caracteres) | Agrégala y haz Redeploy |
| ElevenLabs responde `HTTP 402` | Algún Voice ID pertenece a *Voice Library* de pago en un plan gratuito | Pulsa **Probar APIs en vivo** para ver qué voz falló y cámbiala en `/admin → Locutores` |
| Voz teatral o exagerada en `v2` | `style_exaggeration` > `0.35` o `stability` < `0.40` | Aplica el preset **"Compas natural"** en `/admin → Locutores` |
| Enlace de Drive devuelve `HTTP 422` | El archivo no es público | Cambia el permiso en Google Drive a *"Cualquier persona con el enlace"* |
| Canciones antiguas marcan `0:30` | Registradas antes de la detección automática de `v2.4.0` | Pulsa **"Sincronizar duraciones"** en `/admin → Canciones` |

Para revisar errores del servidor en vivo, abre **Vercel → Project → Logs**.
