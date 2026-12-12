# Música externa: Cloudflare R2, Google Drive, Dropbox y detección automática de duración

**Por qué separar la música de la base de datos:** el plan gratuito de Supabase Storage incluye 1 GB y cobra/limita *egress* cuando varios oyentes escuchan al mismo tiempo. Para una radio comunitaria u Open Source sin presupuesto, conviene alojar los MP3 en **Cloudflare R2** (sin costo de *egress*, recomendado para producción) o, para pruebas rápidas, en **Google Drive**, **Dropbox**, **OneDrive / SharePoint**, **GitHub**, **Amazon S3**, **Internet Archive** o cualquier URL pública directa.

**Cómo y cuándo funciona el soporte universal (desde `v2.4.0`):**
1. **Normalización automática de enlaces compartidos (`src/lib/audio-meta.ts`):** traduce enlaces de visualización de Drive, Dropbox, OneDrive y GitHub a descargas directas al pegar la URL en `/admin → Canciones` o al pasar por el proxy.
2. **Proxy *same-origin* seguro (`/api/audio-proxy?songId=<uuid>`):** resuelve bloqueos de CORS cuando el reproductor conecta `<audio crossOrigin="anonymous">` al espectrograma Web Audio, preservando `Range`/`206` y validando contra SSRF (solo reproduce UUIDs registrados en la DB).
3. **Detección y precarga automática de duración sin `ffmpeg`:** en vez de bajar 10 MB por canción, pide solo los primeros 128 KB vía **HTTP Range** y lee las cabeceras binarias de **MP3 CBR/VBR** (saltando carátulas **ID3v2 grandes >131 KB**), **WAV**, **FLAC**, **M4A/MP4** y **OGG (Vorbis/Opus)**. Se ejecuta al registrar una canción, al sincronizar en lote en `/admin` y al cargar la portada (`POST /api/songs/duration`).

---

## 1. Proveedores soportados y cómo pegar los enlaces

| Servicio | Qué enlace puedes pegar en `/admin → Canciones` | Qué hace La Freqüencia automáticamente |
| --- | --- | --- |
| **Cloudflare R2** | `https://pub-xxx.r2.dev/rola.mp3` o `https://music.tudominio.com/rola.mp3` | Detecta duración vía Range; reproduce directo si hay CORS o por `/api/audio-proxy` si falta CORS. |
| **Google Drive** | `https://drive.google.com/file/d/<ID>/view?usp=sharing` o `/open?id=<ID>` | Lo convierte a descarga directa (`drive.usercontent.google.com`), valida que no devuelva HTML privado y lo sirve vía proxy. **El archivo debe estar en "Cualquier persona con el enlace".** |
| **Dropbox** | `https://www.dropbox.com/scl/fi/.../rola.mp3?rlkey=...&dl=0` | Cambia `dl=0` por `raw=1` conservando `rlkey`, detecta duración y lo sirve vía proxy. |
| **OneDrive / SharePoint** | Enlace compartido público | Agrega `download=1` / `/download` y lo sirve vía proxy. |
| **GitHub** | `https://github.com/usuario/repo/blob/main/audio.mp3` | Lo convierte a `raw.githubusercontent.com`. |
| **URL directa / S3 / Supabase** | `https://.../cancion.mp3` (`.wav`, `.m4a`, `.ogg`, `.flac`) | Detecta duración real y reproduce con fallback automático a proxy. |

---

## 2. Configurar Cloudflare R2 (recomendado para producción)

### Crear el bucket y acceso público
1. Entra a <https://dash.cloudflare.com> → **R2 Object Storage** → **Create bucket** (ej. `frequencia-music`).
2. Para pruebas rápidas puedes activar **Public Development URL** (`https://pub-xxx.r2.dev`). Para tráfico real se recomienda conectar un **Custom Domain** (`music.tudominio.com`) en **Settings → Public access → Custom Domains**.

### Política CORS recomendada (para reproducción directa sin pasar por el proxy)
Aunque `/api/audio-proxy` sirve de respaldo automático si falta CORS, configurar CORS en R2 hace que el audio salga directo del borde de Cloudflare con menor latencia:

```json
[
  {
    "AllowedOrigins": [
      "https://tu-dominio.vercel.app",
      "https://radio.tudominio.com",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges"],
    "MaxAgeSeconds": 86400
  }
]
```

En el dashboard de R2: bucket → **Settings → CORS Policy** → pega el JSON.

### Subir archivos (dashboard o Wrangler CLI)
Nombres sugeridos en minúsculas sin acentos (por ejemplo `oyexino-saturno.mp3`) con `Content-Type: audio/mpeg` y `Cache-Control: public, max-age=31536000, immutable`:

```bash
wrangler r2 object put frequencia-music/oyexino-saturno.mp3 \
  --file="./Saturno.mp3" \
  --content-type="audio/mpeg" \
  --cache-control="public, max-age=31536000, immutable"
```

---

## 3. Registrar canciones y sincronizar duraciones en `/admin`

1. Entra a `/admin` → pestaña **Canciones**.
2. Elige artista, título y género.
3. Pega el enlace en **O URL directa / compartida del audio** (o sube un archivo local):
   - En ~0.6 s se ejecuta automáticamente `POST /api/admin/probe-audio` (también puedes pulsar **Detectar**): normaliza el enlace si es Drive/Dropbox/GitHub, verifica que sea audio real y llena el campo **Duración (segundos)** automáticamente.
   - Si guardas de inmediato dejando la duración vacía, el servidor también la detecta automáticamente antes de guardar en Supabase.
4. Para canciones ya cargadas anteriormente con duración `0:30`:
   - Pulsa **"Sincronizar duraciones"** en la tabla de **Canciones** (`POST /api/admin/songs/sync-durations`), o abre la portada de la radio (el reproductor precarga y auto-cura las duraciones vía `POST /api/songs/duration`).

---

## 4. Errores comunes y diagnóstico

| Síntoma / Error | Causa | Solución |
| --- | --- | --- |
| `HTTP 404` | El nombre del archivo en la URL no coincide con el objeto en R2 | Copia la URL exacta del objeto en Cloudflare R2 (respeta mayúsculas y espacios `%20`) |
| `HTTP 403` | Bucket privado o sin acceso público | Activa Public access / Custom Domain en R2 o haz público el archivo |
| `HTTP 422` ("devolvió HTML") | Archivo privado en Google Drive o enlace de carpeta en vez de archivo | En Drive cambia el permiso a **"Cualquier persona con el enlace"** y pega el enlace directo al archivo |
| Duración aparecía en `0:30` | Canción registrada antes de `v2.4.0` | Pulsa **"Sincronizar duraciones"** en `/admin → Canciones` |
| La canción no sale en la cola | El artista está inactivo o no tiene `bio_short` | Completa la biografía real en `/admin → Artistas` |
