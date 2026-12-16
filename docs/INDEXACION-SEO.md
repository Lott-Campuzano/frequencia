# Indexación en Buscadores (SEO) y Vista Previa en Redes Sociales

La Freqüencia v3.0.0 incluye toda la base técnica para ser descubierta por buscadores (Google, Bing, DuckDuckGo) y mostrar una tarjeta limpia con el nombre **La Freqüencia** y el icono oficial (`gemini.svg.svg`) al compartirse en redes sociales.

---

## 1. Configuración técnica ya implementada en el proyecto

- **Metadatos y tarjetas sociales ([`src/app/layout.tsx`](../src/app/layout.tsx)):**
  - `title`, `description`, `canonical` (`metadataBase`), `robots: { index: true, follow: true }`.
  - **Open Graph (`og:title`, `og:description`, `og:image`, `og:type`)** y **Twitter Cards (`summary_large_image`)** apuntando a [`/og-image.png`](../public/og-image.png) (1200×630 px con el nombre de la estación y el icono oficial `gemini.svg.svg`, reemplazando la fotografía anterior de Jai).
  - **Favicon oficial:** [`/favicon.svg`](../public/favicon.svg), [`/gemini.svg.svg`](../public/gemini.svg.svg), `/apple-touch-icon.png`, `/icon-192.png`, `/icon-512.png` y `/manifest.webmanifest`.
- **Directivas para rastreadores ([`src/app/robots.ts`](../src/app/robots.ts)):**
  - Permite indexar todas las rutas públicas (`/`, `/historia`, `/anuncios`, `/rewind`, `/participa`, `/patrocinios`, `/privacidad`, `/terminos`).
  - **Bloquea explícitamente** `/admin`, `/admin/*` y `/api/*` para que rutas privadas o administrativas jamás aparezcan en buscadores.
  - Declara la ruta del mapa del sitio: `sitemap: <NEXT_PUBLIC_SITE_URL>/sitemap.xml`.
- **Mapa del sitio dinámico ([`src/app/sitemap.ts`](../src/app/sitemap.ts)):**
  - Publica todas las páginas públicas con `lastModified`, `changeFrequency` y `priority`, excluyendo `/admin` y `/api`.

> **Importante:** verifica en Vercel (`Settings -> Environment Variables`) que `NEXT_PUBLIC_SITE_URL` tenga tu dominio público real (por ejemplo `https://lafrequencia.vercel.app` o tu dominio propio `https://lafrequencia.mx`) sin barra diagonal al final.

---

## 2. Guía paso a paso para dar de alta e indexar la radio en buscadores

### Paso A — Verificar el dominio y enviar el Sitemap en Google Search Console
1. Entra a [Google Search Console](https://search.google.com/search-console) con tu cuenta de Google.
2. Haz clic en **Añadir propiedad** y elige:
   - **Dominio** (si usas dominio propio, verificando un registro `TXT` en tu proveedor DNS), o
   - **Prefijo de URL** (si usas el subdominio `https://tu-proyecto.vercel.app`).
3. Para **Prefijo de URL**, copia la etiqueta `<meta name="google-site-verification" content="..." />` y agrégala en Vercel como variable de entorno (o directamente en `verification.google` dentro de `src/app/layout.tsx`) y vuelve a desplegar.
4. Haz clic en **Verificar**.
5. En el menú izquierdo entra a **Sitemaps**, escribe `sitemap.xml` en el campo *Añadir un sitemap nuevo* y pulsa **Enviar**.
6. Usa la barra superior **Inspección de URLs** para ingresar las rutas clave (`/`, `/historia`, `/anuncios`, `/rewind`) y haz clic en **Solicitar indexación** en cada una.

### Paso B — Alta rápida en Bing Webmaster Tools (también alimenta DuckDuckGo y Yahoo)
1. Entra a [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. Selecciona **Importar tus sitios desde Google Search Console** (es la vía más rápida: hereda la verificación y el `sitemap.xml` automáticamente).
3. Si prefieres hacerlo manual, agrega la URL, verifica con metaetiqueta o DNS, y envía `https://<tu-dominio>/sitemap.xml` en el apartado **Sitemaps**.

### Paso C — Validar la vista previa al compartir enlaces (Open Graph)
Una vez en producción, comprueba que las redes muestren la tarjeta nueva (**La Freqüencia + icono oficial**) y refresquen cachés antiguas:
- **Facebook / WhatsApp:** pega tu URL en [Meta Sharing Debugger](https://developers.facebook.com/tools/debug/) y pulsa **Volver a extraer** (*Scrape Again*).
- **X (Twitter):** prueba la tarjeta en el compositor de X o en [OpenGraph.xyz](https://www.opengraph.xyz/).
- **Telegram / Discord:** pega tu URL en un chat de prueba; en Telegram puedes usar `@WebpageBot` para forzar la actualización inmediata de la vista previa.
