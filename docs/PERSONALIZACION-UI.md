# Sistema de Diseño Personalizable, Motion, Favicon y Reproducción Continua

La interfaz de **La Freqüencia v3.0.0** mantiene intacta la estructura limpia y editorial de la estación (cero "IA Slop"), elevándola con físicas táctiles reales (**Tailwind CSS + Framer Motion**), personalización granular reactiva a **Claro / Oscuro** y continuidad en segundo plano para dispositivos móviles.

> **Repositorio independiente reutilizable:** todo el sistema de diseño fue extraído y publicado en [`Lott-Campuzano/frequencia-design-system`](https://github.com/Lott-Campuzano/frequencia-design-system) para reciclarse fácilmente en otros proyectos.

---

## 1. Presets y personalización reactiva Claro / Oscuro

El panel deslizable de personalización (`src/design-system/customizer.tsx`, accesible desde el encabezado o con la tecla `Escape` para cerrar) permite ajustar cada dimensión visual. **Todos los controles reaccionan de forma bidireccional al cambiar entre modo Claro, Oscuro o Automático por hora**:

- **6 presets seleccionables** inspirados en referencias musicales reales (**Deezer**, **Apple Music**, **OpenTune / Material You**, **Spotify** y **SoundCloud**):
  1. `Editorial Clásico` (identidad original de papel cálido y consola táctil)
  2. `Material You` (inspirado en OpenTune / Android Expressive)
  3. `Liquid Glass` (vidrio refractivo con desenfoque dinámico y bisel especular)
  4. `Apple Music` (profundidad serena y superficies limpias)
  5. `Spotify` (contraste directo y respuesta inmediata)
  6. `SoundCloud` (energía de onda y sensación de estudio independiente)
- **Controles granulares:**
  - **Modo de tema:** Automático (hora del día), Claro u Oscuro.
  - **Transparencia y desenfoque (`0%` – `65%`):** calcula `--fq-surface-alpha` y `--fq-blur`.
  - **Textura de fondo:** Grano editorial, Sólido limpio, Lavado tonal o Atmósfera difusa.
  - **Color de acento:** 7 colores curados + selector libre, pasando siempre por `adaptAccentForTheme()` para ajustar automáticamente luminosidad y contraste **WCAG AA** en modo claro y oscuro.
  - **Geometría de controles:** Preciso (`compact`), Equilibrado (`balanced`) u Orgánico (`pill`).
  - **Tipografías (Google Fonts):**
    - Base obligatoria por defecto: **`Times New Roman`** (títulos) + **`Inter`** (cuerpo/interfaz).
    - **Cero rastros de `Helvetica`** en toda la aplicación.
    - 4 combinaciones adicionales de Google Fonts cargadas bajo demanda (`Fraunces + Plus Jakarta Sans`, `Instrument Serif + DM Sans`, `Playfair Display + Manrope`, `Space Grotesk + Inter`).

---

## 2. Eliminación del tema dinámico por locutor y nuevo distintivo (`LocutorSealBadge`)

En v2.x, cambiar de locutor reescribía el color de acento global de toda la aplicación, entrando en conflicto con la paleta elegida por el oyente. En v3.0.0:

- Se eliminó por completo el secuestro global de paleta (`[data-host]`).
- Se creó [`LocutorSealBadge`](../src/design-system/primitives.tsx), un sello editorial con anillo orbital animado al hablar, siglas del locutor, distintivo `INV` para invitados temporales y su color propio, manteniendo intacta la personalización del oyente.

---

## 3. Favicon oficial (`gemini.svg.svg`), Vista Previa Social y Autoría

- **Favicon oficial:** copiado desde `docs/assets/gemini-svg.svg` hacia [`public/favicon.svg`](../public/favicon.svg) y [`public/gemini.svg.svg`](../public/gemini.svg.svg), acompañado de `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png` y `public/manifest.webmanifest`.
- **Vista previa al compartir en redes (`og:image` / `twitter:image`):** se reemplazó la fotografía anterior de Jai por [`public/og-image.png`](../public/og-image.png) (1200×630 raster compatible con WhatsApp, X, Facebook, Discord y Telegram) mostrando el nombre **La Freqüencia** junto al emblema orbital de `gemini.svg.svg`.
- **Política de autoría (Producción vs. Repositorio):** en despliegues públicos de producción en Vercel (`VERCEL_ENV=production`), `src/lib/site.ts` (`HIDE_AUTHOR_IN_PROD_UI`) oculta cualquier crédito personal en la interfaz pública; en el repositorio de GitHub (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`) se conservan intactos todos los créditos originales.

---

## 4. Continuidad en móvil (pantalla bloqueada) y evaluación del Reproductor Externo

### Reproducción continua con pantalla bloqueada o app minimizada
- Integrada la **Media Session API** en [`src/hooks/use-radio-engine.ts`](../src/hooks/use-radio-engine.ts) con metadatos vivos (canción, artista, locutor activo y portada `cover-800.webp` / `cover-200.webp`), posición sincronizada (`setPositionState`) y controles nativos en pantalla de bloqueo / centro de notificaciones (`play`, `pause`, `nexttrack`, `previoustrack`).
- La reproducción **no** se detiene en eventos `visibilitychange` ni `pagehide` suaves ni al apagar la pantalla: solo se detiene cuando el usuario cierra por completo la aplicación del navegador.
- El archivo `public/manifest.webmanifest` permite instalar **La Freqüencia** como PWA (`display: standalone`) para una experiencia de reproductor dedicada en móvil y escritorio.

### Evaluación técnica estricta: Reproductor simple fuera del navegador
| Plataforma / Entorno | Capacidad real del estándar web | Implementación en v3.0.0 |
|---|---|---|
| **Chromium Escritorio** (Chrome / Edge / Brave 116+) | Soporta **Document Picture-in-Picture API** (`window.documentPictureInPicture`), permitiendo una ventana flotante siempre visible fuera del navegador, personalizable en tamaño/tema/controles y sincronizada al instante con el motor de audio. | **Implementado** en [`src/components/external-mini-player.tsx`](../src/components/external-mini-player.tsx) con detección estricta de soporte (`"documentPictureInPicture" in window`) y opción de personalización compacta/extendida y tema sincronizado. |
| **Firefox / Safari Escritorio / iOS / Android móviles** | Los navegadores móviles y Safari/Firefox **no** permiten que una web abra ventanas flotantes persistentes fuera de la app del navegador (restricción de seguridad del sistema operativo). Forzar *popups* o trucos de video silencioso rompe políticas de ahorro energético o provoca bloqueos. | **No se fuerzan soluciones frágiles:** el botón de ventana flotante no se muestra donde no existe soporte nativo, garantizando en su lugar reproducción continua con pantalla bloqueada y controles nativos de sistema vía **Media Session API**. |
