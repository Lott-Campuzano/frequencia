# Desplegar La Frequencia en Vercel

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
2. Las migraciones `0001_init.sql` a `0005_covers_and_photos.sql` ya están aplicadas en el proyecto `llhtwmbtpuzjuzijufnl` (si levantas una base nueva, ejecútalas en orden siguiendo [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md)).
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
| `NEXT_PUBLIC_CONTACT_EMAIL` | tu correo público | Production |
| `RESEND_API_KEY` | `re_...` | Production |
| `SUBMISSIONS_EMAIL` | donde quieres recibir solicitudes | Production |
| `SUBMISSIONS_FROM` | remitente verificado en Resend | Production |
| `OPENAI_API_KEY` | opcional, para guiones reales | Production |
| `OPENAI_MODEL` | `gpt-4o-mini` (opcional) | Production |
| `ELEVENLABS_API_KEY` | opcional, para voces reales | Production |
| `ELEVENLABS_MODEL` | `eleven_multilingual_v2` (opcional) | Production |
| `VOICE_ID_LOCUTOR_1` | Voice ID de Xander | Production |
| `VOICE_ID_LOCUTOR_2` | Voice ID de Sari | Production |
| `VOICE_ID_LOCUTOR_3` | Voice ID de Jai (opcional) | Production |
| `VOICE_ID_LOCUTOR_4` | Voice ID de Bry (opcional) | Production |

Notas:

- **Nunca** pongas la service role en una variable `NEXT_PUBLIC_*`.
- `NEXT_PUBLIC_SITE_URL` debe ser el dominio final, sin barra al final. Se usa
  para metadata, `robots.txt` y `sitemap.xml`.
- `SUBMISSIONS_FROM` debe ser un remitente verificado en Resend. Si solo estás
  probando, puedes dejar `La Frequencia <onboarding@resend.dev>` y enviar a tu
  propio correo.
- Para el diálogo de dos voces necesitas `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`,
  `VOICE_ID_LOCUTOR_1` y `VOICE_ID_LOCUTOR_2`. Los Voice IDs 3 y 4 son
  opcionales: si faltan, se usa el Voice ID guardado en el host Jai/Bry.
- Si el diálogo no está configurado, la radio sigue funcionando con el segmento
  de un solo host. La ruta pública responde 503 y el motor hace fallback.

---

## 4. Desplegar

1. Pulsa **Deploy**. El primer build tarda unos minutos.
2. Cuando termine, abre la URL `.vercel.app`.
3. Verifica:
   - La portada carga y el reproductor suena (los WAV demo no están en el repo;
     en producción sube música real desde `/admin → Canciones` o usa R2).
   - `/admin` pide contraseña.
   - `/participa` y `/patrocinios` muestran el formulario.
   - `/historia` y `/legal` cargan.
   - `/api/health` responde con el modo de datos.

> **Importante:** los WAV demo están en `.gitignore`. Un deploy limpio no los
> tiene. Para que la radio suene en producción necesitas subir audio real al
> bucket `songs`, a R2, o ejecutar `pnpm audio:demo` y subir los archivos
> manualmente. La app no inventa canciones.

---

## 5. Dominio propio

1. **Project → Settings → Domains → Add**.
2. Sigue las instrucciones de DNS (registro `A` o `CNAME`).
3. Espera la propagación y el certificado HTTPS.
4. Actualiza `NEXT_PUBLIC_SITE_URL` con el dominio final y vuelve a desplegar
   (Deployments → Redeploy) para que metadata y sitemap apunten bien.

---

## 6. Después del primer deploy

1. Entra a `/admin` y configura:
   - Personalidad y Voice ID de cada locutor.
   - Al menos un artista con `bio_short` y una canción.
   - Un patrocinador por bloque si aplica.
2. Prueba **Generar segmento de prueba** por locutor y, en **Locutores IA**,
   genera un corte de `rutina_libre` y uno de `interrupcion_cambio`.
3. Manda una solicitud de prueba desde `/participa` y confirma que:
   - Aparece en `/admin → Solicitudes`.
   - Llega el correo (si Resend está configurado).
4. Manda una dedicatoria desde la portada y confirma que aparece en
   `/admin → Dedicatorias` (requiere `0004_messages.sql`).
5. Revisa **Resumen → Actividad del panel** para confirmar que la auditoría
   escribe (requiere `0002_hardening.sql`).
6. Revisa **Resumen → Recalcular métricas** (requiere la función de `0002`).

---

## 7. Diagnóstico rápido

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app dice `Local` | Faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` | Agrégalas y redeploy |
| `/admin` responde “no configurado” | Falta `ADMIN_PASSWORD` | Agrega la variable y redeploy |
| Las solicitudes no llegan por correo | Falta Resend o remitente no verificado | Revisa `RESEND_API_KEY`, `SUBMISSIONS_EMAIL`, `SUBMISSIONS_FROM` |
| Las solicitudes no aparecen en el panel | Falta `0003_submissions.sql` | Ejecuta la migración |
| Las dedicatorias no aparecen en el panel | Falta `0004_messages.sql` | Ejecuta la migración |
| El diálogo siempre cae a demo | Faltan OpenAI, ElevenLabs o Voice IDs | Revisa `/admin → Locutores IA` |
| La auditoría está vacía | Falta `0002_hardening.sql` | Ejecuta la migración |
| No suena música | No hay audio cargado | Sube canciones o usa R2 |
| Error 500 al subir audio | Archivo > 40 MB o formato no permitido | Convierte a MP3/WAV y reduce tamaño |

Los logs están en **Vercel → Project → Logs**. Ahí aparecen los errores de los
route handlers y de Resend.
