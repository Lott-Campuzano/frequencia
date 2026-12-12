# Desplegar La Freqüencia en Vercel

Vercel es la opción más simple para el sitio Next.js. La base de datos y el
almacenamiento viven en Supabase; Vercel solo ejecuta la app y las funciones del
servidor. Si prefieres no depender de un servicio externo, usa Docker +
Tailscale (ver el README).

> La app funciona sin configurar nada: arranca en modo local. Para producción de
> verdad necesitas al menos `ADMIN_PASSWORD`, `SUPABASE_URL` y
> `SUPABASE_SERVICE_ROLE_KEY`.

---

## 1. Antes de desplegar

1. Ten el repositorio en GitHub: `Lott-Campuzano/frequencia`.
2. Las 7 migraciones (`0001_init.sql` a `0007_host_topics.sql`) ya están aplicadas en el proyecto `llhtwmbtpuzjuzijufnl` (si levantas una base nueva, ejecútalas en orden siguiendo [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md)).
3. Ten a mano la **service_role key** de Supabase.
4. Si quieres correo de solicitudes, crea una cuenta en [Resend](https://resend.com)
   y verifica un dominio o usa el remitente de pruebas.

---

## 2. Importar o actualizar el proyecto

1. Entra a <https://vercel.com/new> (o abre tu proyecto existente `java-radio`).
2. Conecta tu cuenta de GitHub y elige `Lott-Campuzano/frequencia`.
3. **Framework Preset:** debe estar en **Next.js**.
   > El repo ya incluye [`vercel.json`](../vercel.json) con `"framework": "nextjs"` para evitar el error `No entrypoint found in "/vercel/build"` en proyectos creados desde la versión v1 (`server.js`). Si en **Settings → General → Build & Development Settings** tenías algún *Output Directory* personalizado, déjalo vacío (default).
4. Root directory: `./` (el `package.json` está en la raíz del repo).
5. Build command: `pnpm build` (Vercel detecta `pnpm` automáticamente).

---

## 3. Variables de entorno

En **Project → Settings → Environment Variables**, agrega (marca Production y
Preview según corresponda):

| Variable | Valor | Entorno |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://tu-dominio.com` | Production |
| `ADMIN_PASSWORD` | una contraseña larga y única | Production |
| `ADMIN_SESSION_SECRET` | 32+ caracteres aleatorios | Production |
| `SUPABASE_URL` | `https://llhtwmbtpuzjuzijufnl.supabase.co` | Production |
| `SUPABASE_SERVICE_ROLE_KEY` | la service role (secreta) | Production |
| `SUPABASE_VOICE_BUCKET` | `voice_segments` | Production |
| `SUPABASE_MUSIC_BUCKET` | `songs` | Production |
| `SUPABASE_MEDIA_BUCKET` | `media` | Production |
| `NEXT_PUBLIC_CONTACT_EMAIL` | tu correo público | Production |
| `RESEND_API_KEY` | `re_...` (opcional) | Production |
| `SUBMISSIONS_EMAIL` | donde quieres recibir solicitudes (opcional) | Production |
| `SUBMISSIONS_FROM` | remitente verificado en Resend (opcional) | Production |
| `OPENAI_API_KEY` | opcional, para guiones reales | Production |
| `OPENAI_MODEL` | `gpt-4o-mini` (opcional) | Production |
| `ELEVENLABS_API_KEY` | opcional, para voces reales | Production |
| `ELEVENLABS_MODEL` | `eleven_multilingual_v2` (opcional) | Production |
| `GOOGLE_MAPS_API_KEY` | opcional, lugares por pueblo (si falta usa OpenStreetMap) | Production |
| `VOICE_ID_LOCUTOR_1..4` | opcionales; se priorizan los Voice IDs guardados en `/admin → Locutores` | Production |

Notas:

- **Nunca** pongas la service role en una variable `NEXT_PUBLIC_*`.
- `NEXT_PUBLIC_SITE_URL` debe ser el dominio final, sin barra al final. Se usa
  para metadata, `robots.txt` y `sitemap.xml`.
- Desde `v2.4.0`, los Voice IDs y los **5 parámetros de voz** (`stability`, `style_exaggeration`, `similarity_boost`, `speed`, `use_speaker_boost`) se editan directo en `/admin → Locutores` y tienen prioridad sobre variables `VOICE_ID_LOCUTOR_*`.

---

## 4. Desplegar y verificar en 1 clic

1. Cada push o PR a `main` dispara automáticamente el build de Vercel (`pnpm build`).
2. Entra a `/admin` → **Locutores IA** y pulsa **"Probar APIs en vivo"** (`POST /api/admin/ai-test`) para confirmar en verde:
   - **OpenAI** (respuesta real del modelo).
   - **ElevenLabs** (suscripción + síntesis real de las **4 voces**).
   - **Supabase Storage** (subida con `Buffer` al bucket `voice_segments` + reproductor `<audio>`).
   - **Canciones (R2 / CDN)** (verificación `HEAD` y CORS).
3. En `/admin` → **Locutores**, ajusta los sliders (o usa el preset **"Compas natural"**) y prueba **Generar segmento de prueba**.
4. En `/admin` → **Canciones**, pega cualquier enlace (Cloudflare R2, Google Drive público, Dropbox, OneDrive, GitHub) para que detecte la duración solo, o pulsa **"Sincronizar duraciones"** para actualizar todo tu catálogo.
5. Verifica que `/anuncios`, `/participa`, `/patrocinios`, `/historia`, `/artistas` y `/api/health` carguen sin errores.

---

## 5. Diagnóstico rápido

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app dice `Local` | Faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` | Agrégalas y redeploy |
| `/admin` responde “no configurado” | Falta `ADMIN_PASSWORD` | Agrega la variable y redeploy |
| ElevenLabs devuelve `HTTP 402` | Algún Voice ID pertenece a *Voice Library* de pago en plan Free | Pulsa **Probar APIs en vivo** para ver cuál voz falló y cámbiala en `/admin → Locutores` |
| Voz robótica o exagerada | `style_exaggeration` > `0.35` o `stability` < `0.40` | Usa el preset **"Compas natural"** en `/admin → Locutores` y guarda |
| Canción en Drive devuelve `HTTP 422` | El archivo no es público | Activa *"Cualquier persona con el enlace"* en Google Drive |
| Duración en `0:30` | Canción agregada antes de `v2.4.0` | Pulsa **"Sincronizar duraciones"** en `/admin → Canciones` |

Los logs están en **Vercel → Project → Logs**.
