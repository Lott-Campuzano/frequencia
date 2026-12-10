# Alojar la música en Cloudflare R2

Objetivo: servir los MP3 sin gastar el Storage de Supabase y sin pagar egress.
La app solo necesita una URL pública por canción; el reproductor la consume
directo con HTML5 Audio.

> Si no configuras R2, la app igual funciona: usa los WAV demo de
> `public/audio` o sube archivos al bucket `songs` de Supabase desde `/admin`.
> R2 es la opción recomendada para producción.

---

## 1. Crear el bucket

1. Entra a <https://dash.cloudflare.com> → **R2 Object Storage**.
2. **Create bucket** → nombre: `frequencia-music` → región automática.
3. No actives "Public access" por `r2.dev` para producción: es un dominio de
   pruebas con límite de peticiones. Usa un dominio propio.

## 2. Conectar un dominio público

1. En el bucket → **Settings → Public access → Custom Domains**.
2. **Connect domain** → `music.tudominio.com` (el dominio debe estar en la
   misma cuenta de Cloudflare).
3. Espera el certificado (1–2 minutos).

Resultado: cada objeto queda en

```
https://music.tudominio.com/<archivo>.mp3
```

## 3. CORS (solo si usas Web Audio con análisis)

El reproductor usa `crossOrigin="anonymous"` únicamente cuando el audio viene
de otro origen, así que R2 debe responder CORS:

```json
[
  {
    "AllowedOrigins": [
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

En el dashboard: bucket → **Settings → CORS Policy** → pega el JSON.

## 4. Subir canciones

### Opción A: dashboard

1. Bucket → **Upload**.
2. Nombres sugeridos: `artista-titulo.mp3` en minúsculas, sin acentos ni
   espacios. Ejemplo: `kanto-reyes-prestada.mp3`.
3. Metadata recomendada:
   - `Content-Type`: `audio/mpeg`
   - `Cache-Control`: `public, max-age=31536000, immutable`

### Opción B: Wrangler (CLI)

```bash
npm install -g wrangler
wrangler login

# Subida individual
wrangler r2 object put frequencia-music/kanto-reyes-prestada.mp3 \
  --file="./Kanto Reyes - Prestada.mp3" \
  --content-type="audio/mpeg" \
  --cache-control="public, max-age=31536000, immutable"

# Carpeta completa
wrangler r2 object put frequencia-music/ --file=./canciones --recursive
```

### Opción C: cualquier cliente S3

R2 es compatible con S3. Endpoint:

```
https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

Variables típicas:

```env
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_ENDPOINT_URL=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
```

No hace falta configurar esto en la app: la app no sube a R2, solo lee URLs.
Si quieres automatizar subidas desde el panel, se puede agregar después con
`@aws-sdk/client-s3` y estas credenciales solo en el servidor.

## 5. Registrar la canción en FREQUENCIA

1. Entra a `/admin` → pestaña **Canciones**.
2. Elige artista, título, género y duración.
3. En **O URL directa del audio**, pega:

   ```
   https://music.tudominio.com/kanto-reyes-prestada.mp3
   ```

4. Guarda. La siguiente carga de la cola ya puede incluirla.

La duración se puede calcular automáticamente subiendo el archivo local una
vez (aunque después uses la URL de R2). Si la dejas mal, el crossfade arranca
antes o después; el `ended` del elemento sigue funcionando como respaldo.

## 6. Verificación

```bash
curl -I https://music.tudominio.com/kanto-reyes-prestada.mp3
```

Debe responder `200`, `Content-Type: audio/mpeg` y `Accept-Ranges: bytes`.
Abre la URL en el móvil: si suena y permite buscar dentro del audio, R2 está
listo para streaming.

## 7. Costos y límites

- R2 Free tier: 10 GB de almacenamiento, 1 millón de operaciones Clase A y
  10 millones Clase B al mes.
- Egress: **$0**.
- Para una radio con ~200 canciones en MP3 320 kbps (~10 MB cada una) son
  ~2 GB: entra en el free tier.
- Cloudflare CDN cachea los objetos automáticamente; con
  `Cache-Control: immutable` no se revalida en cada play.

## 8. Errores comunes

| Error | Causa | Solución |
| --- | --- | --- |
| `403` al abrir la URL | Bucket sin dominio público | Conecta el custom domain |
| El audio no suena en Safari | Content-Type incorrecto | Vuelve a subir con `audio/mpeg` |
| CORS bloquea `crossOrigin` | Falta política CORS | Pega el JSON del paso 3 |
| `Range` no soportado | Proxy intermedio | Sirve directo desde R2, no desde un proxy |
| La canción no aparece en la cola | Artista sin `bio_short` o inactivo | Completa la bio en `/admin` |
