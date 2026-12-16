# Pipeline de Audio Ultrarrápido (`<800 ms`), Portadas y Seguridad Anti-Malware

La Freqüencia v3.0.0 implementa una arquitectura de ingesta, sanitización binaria, transcodificación y reproducción progresiva diseñada para lograr arranques de audio **menores a 800 ms** (nivel Spotify) sin depender de servicios de pago y respetando una regla inviolable: **el reproductor jamás recibe ni sirve el archivo original subido por el administrador**.

---

## 1. Reglas de formatos permitidos y rechazo estricto

### Audios
- **Subida directa permitida únicamente:** `.mp3`, `.wav`, `.ogg`, `.flac` (máximo **200 MB**).
- **Rechazo inmediato:** `.mp4`, `.webm`, `.exe`, `.zip`, `.sh`, `.php`, dobles extensiones (`.mp3.exe`, `.wav.html`, etc.) o cualquier archivo cuya firma binaria no coincida con su extensión.
- **Enlaces externos soportados (con resolución obligatoria previa):**
  - **Google Drive público:** convierte `/file/d/<ID>/view` y `/open?id=<ID>` a `https://drive.google.com/uc?export=download&id=<ID>`. Si responde HTML o pide login, devuelve `"El Drive no es público"`.
  - **OneDrive público:** convierte enlaces compartidos `onedrive.live.com` añadiendo `?download=1` / `/download`. Si exige login, rechaza con `"El link no es público"`.
  - **GitHub público:** traduce `/blob/<branch>/<path>` a `https://raw.githubusercontent.com/...` y acepta enlaces directos de `/releases/download/...`. Si es privado o 404, rechaza.
  - **Cloudflare R2:** acepta `https://*.r2.dev/*` y dominios personalizados descargando con **Range Requests**.
  - **URL directa genérica:** solo se acepta si responde con `Content-Type: audio/*` y `Content-Length < 200 MB`.
  - **Regla de fallo:** si un enlace no resuelve a un archivo de audio directo y válido, el sistema lo rechaza y **nunca** intenta pasarlo al reproductor.

### Portadas e imágenes
- **Subida directa permitida únicamente:** `.jpg`, `.jpeg`, `.png`, `.webp` (máximo **10 MB**, máximo `5000×5000 px`).
- **Prohibición estricta:** `.svg`, `.gif`, `.bmp` o ejecutables renombrados a `.jpg`. El formato `.svg` está bloqueado en toda subida de usuario para prevenir XSS almacenado (`<script>` embebido). *(El único SVG del sitio es el favicon estático oficial `gemini.svg.svg` auditado en el repositorio).*

---

## 2. Seguridad Anti-Malware y Cuarentena (`src/lib/media-security.ts`)

1. **Validación por Magic Bytes (primeros 16 bytes reales):**
   - `MP3`: `ID3` o sincronía MPEG `FF FB` / `FF F3` / `FF F2` / `FF FA`
   - `WAV`: `RIFF....WAVE`
   - `FLAC`: `fLaC`
   - `OGG`: `OggS`
   - `JPG`: `FF D8 FF`
   - `PNG`: `89 50 4E 47`
   - `WEBP`: `RIFF....WEBP`
   - Rechazo inmediato ante firmas peligrosas: `MZ`, `\x7fELF`, `<html`, `<!doctype`, `<?php`, `#!/bin`, `<script`, `<svg`, `%PDF`.
2. **Cuarentena aislada:**
   - Todo binario recibido entra primero a `/uploads/quarantine/` (fuera de `public/`, inaccesible por URL).
   - Solo tras aprobar validación y reconstrucción limpia con `ffmpeg` se publica el archivo **nuevo** en `/public/audio/` o `/public/covers/` (o buckets públicos `audio_public` / `covers_public` de Supabase Storage).
   - El original validado se guarda en `/storage/masters/` (bucket privado `masters_private`, jamás servible por URL pública).
3. **Transcodificación como sanitización activa:**
   - El proceso `ffmpeg` reconstruye cada audio desde cero eliminando pistas de video, datos, subtítulos, metadatos y capítulos (`-vn -dn -sn -map_metadata -1 -map_chapters -1`).
   - Watchdog estricto de **120 segundos**: si `ffmpeg` se cuelga o falla, recibe `SIGKILL`, se borra el archivo de cuarentena y el incidente queda registrado en `public.media_security_logs` como malicioso/rechazado.
4. **Protección Anti-SSRF en enlaces externos:**
   - Ejecución aislada (`fetchIsolatedMedia`) restringida a `http://` y `https://`, máximo **3 redirecciones** (revalidando cada destino).
   - Bloqueo total de `localhost`, `127.0.0.1`, `0.0.0.0`, `::1`, `10.0.0.0/8`, `192.168.0.0/16`, `172.16.0.0/12`, `169.254.169.254`, `metadata.google.internal` y `.internal`.
5. **Rate Limit de ingesta:** máximo **1 archivo por minuto por IP** (responde `HTTP 429` o `HTTP 413` si supera tamaño).
6. **Auditoría:** cada intento registra IP, **SHA-256 del original**, tipo, resultado y motivo de rechazo en `media_security_logs`, eliminando al instante cualquier archivo rechazado.

---

## 3. Pipeline de Transcodificación y Reproducción `<800 ms` (`src/lib/media-pipeline.ts`)

### Comandos ejecutados por el pipeline
- **OPUS 128k VBR (web estándar, normalizado a `-14 LUFS`):**
  ```bash
  ffmpeg -i input -vn -dn -sn -map_metadata -1 -map_chapters -1 \
    -af loudnorm=I=-14:TP=-1:LRA=11 \
    -c:a libopus -b:a 128k -vbr on -application audio output.opus
  ```
- **OPUS 96k (red móvil / lenta, normalizado a `-14 LUFS`):**
  ```bash
  ffmpeg -i input -vn -dn -sn -map_metadata -1 -map_chapters -1 \
    -af loudnorm=I=-14:TP=-1:LRA=11 \
    -c:a libopus -b:a 96k output-96.opus
  ```
- **HLS AAC 128k (Safari / iOS — primer segmento de `2 s`, resto de `6 s`):**
  ```bash
  ffmpeg -i input -vn -dn -sn -map_metadata -1 \
    -c:a aac -b:a 128k -f hls -hls_init_time 2 -hls_time 6 \
    -hls_playlist_type vod -hls_segment_filename segment_%03d.ts output.m3u8
  ```
- **Espectrómetro ligero (`waveform.json`):** calcula 96 picos normalizados en servidor (PCM 8 kHz mono) para dibujar el espectrómetro de inmediato sin descargar ni decodificar el audio completo en el cliente.
- **Portadas WebP sin EXIF (`cover-800.webp` y `cover-200.webp`):**
  ```bash
  ffmpeg -i input -vf "format=rgba,scale=800:800:force_original_aspect_ratio=decrease,pad=800:800:(ow-iw)/2:(oh-ih)/2:color=#141414" \
    -c:v libwebp -q:v 82 -map_metadata -1 -frames:v 1 cover-800.webp
  ```

### Arquitectura de streaming y precarga Gapless (`src/hooks/use-radio-engine.ts`)
- **Adaptive Bitrate:** consulta `navigator.connection` (`effectiveType` / `saveData`); en redes `2g`/`3g` o ahorro de datos elige `opus_96_url`, en escritorio/4G elige `opus_128_url` y en Safari/iOS selecciona `hls_url` (`.m3u8`).
- **`preload="metadata"` + precarga de primer chunk:** precarga en segundo plano los primeros bytes (`Range: bytes=0-32767`) de la siguiente canción para lograr transiciones **gapless** sin cortes.
- **Cabeceras HTTP fijas (`next.config.ts`):**
  - `Content-Type` estricto (`audio/ogg`, `application/vnd.apple.mpegurl`, `image/webp`)
  - `Accept-Ranges: bytes`
  - `Cache-Control: public, max-age=31536000, immutable`
  - `X-Content-Type-Options: nosniff`
  - `Content-Disposition: inline`

---

## 4. Resultados medidos del Benchmark (`scripts/media-benchmark.mjs`)

> Medición real ejecutada en la compuerta CI de la rama `test` (Run [`#49894886052`](https://github.com/Lott-Campuzano/frequencia/actions/runs/49894886052), 2026-12-16, Ubuntu + `ffmpeg` real + servidor HTTP Range `206`).

<!-- BENCHMARK_TABLE_START -->
| Caso de prueba | Peso original | Peso servido (OPUS 128k / WebP 800) | Reducción | Primer chunk (`2 s` / WebP) | Inicio antes (4G 10 Mbps) | Inicio después (`<800 ms`) | Inicio local (antes → después) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **1. Archivo WAV 80 MB** | 80.08 MB (`83,966,478 B`) | 7.93 MB (`8,320,006 B`) | **-90.1 %** | 34.7 KB | 64,061 ms | **92 ms** | 359 ms → **9 ms** |
| **2. Imagen PNG 5 MB** | 5.04 MB (`5,284,687 B`) | 141.2 KB (`144,618 B`) | **-97.3 %** | 141.2 KB | 4,032 ms | **155 ms** | 21 ms → **3 ms** |
| **3. Enlace público GitHub (`blob -> raw`)** | 750.0 KB (`768,044 B`) | 599.2 KB (`613,578 B`) | **-20.1 %** | 22.9 KB | 586 ms | **83 ms** | 6 ms → **2 ms** |
| **4. Enlace público Google Drive** | 11.78 MB (`12,348,078 B`) | 1.16 MB (`1,211,925 B`) | **-90.2 %** | 34.7 KB | 9,421 ms | **92 ms** | 43 ms → **8 ms** |
<!-- BENCHMARK_TABLE_END -->
