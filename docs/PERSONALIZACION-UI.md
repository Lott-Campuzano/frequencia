# Nostalgia UI, Coreografía Awwwards, Favicon y Continuidad Móvil (v3.1.0)

La interfaz de **La Freqüencia v3.1.0** mantiene intacta la estructura editorial y funcional de la radio (cero *AI slop*), potenciándola con **Nostalgia UI** (20 presets históricos de sistemas operativos/TUI + 6 estilos de radio), coreografía Awwwards en 3 capas (**Tailwind CSS + Framer Motion**), motor refractivo real **`liquid-glass.js`** y verificación algorítmica **WCAG 2.1 AA (`>= 4.5:1`)** en las 52 paletas resultantes.

> **Repositorio independiente reutilizable:** todo el sistema de diseño (renombrado desde *Freqüencia Design System*) vive en [`Lott-Campuzano/nostalgia-ui`](https://github.com/Lott-Campuzano/nostalgia-ui) con sus **19 Agent Skills**, tabla completa de los 20 presets, guía del preset #21 y sección de agradecimientos y créditos.

---

## 1. Selector en vivo `data-theme="[id-del-tema]"` + `data-mode="light" | "dark"`

Accesible desde el botón del encabezado (tecla `Escape` para cerrar) y persistido en `localStorage` (`nostalgia_ui_theme_v31`, con migración automática desde v3.0.0):

- **6 estilos base de radio** (inspirados en Deezer, OpenTune, Spotify, SoundCloud y las 4 skills principales):
  1. `editorial` — **Editorial Clásico** (`Times New Roman` + `Inter`, cero `Helvetica`).
  2. `material-you-expressive` — **Material You Expressive** (tokens tonales semánticos de Google Material Design 3).
  3. `liquid-glass` — **Liquid Glass** (motor real `liquid-glass.js` con SVG `feDisplacementMap` multi-navegador).
  4. `nothing` — **Nothing** (**reemplaza por completo al antiguo preset Apple Music**: OLED `#000000` / `#F5F5F5`, cero sombras, cero blur, cero gradientes, rojo `#D71921` solo como señal de interrupción y `Silkscreen` + `Space Grotesk` + `Space Mono`).
  5. `spotify` — **Spotify Style**.
  6. `soundcloud` — **SoundCloud Style**.
- **Los 20 presets obligatorios de Nostalgia UI (con sus Google Fonts exactas):**
  `ios-27`, `android-16`, `nothing-os`, `ios-7`, `macos-x-aqua`, `coloros-14`, `emui-8`, `windows-xp`, `catppuccin-gnome`, `opencode-tui`, `mac-system-1`, `windows-95`, `beos`, `windows-aero`, `iphone-os-1`, `webos`, `windows-phone-metro`, `android-lollipop`, `arch-kde` y `teletext-crt`.
- **Controles granulares reactivos a Claro y Oscuro:** modo Auto/Claro/Oscuro, color de acento con verificación algorítmica WCAG AA `>= 4.5:1`, transparencia (`0%`–`65%`), textura de fondo, geometría de controles, selector de combinaciones Google Fonts y cursor de precisión Awwwards para escritorio.

---

## 2. Coreografía Awwwards en 3 Capas y Seguridad Espacial

Implementada en [`src/design-system/awwwards-motion.tsx`](../src/design-system/awwwards-motion.tsx):
1. **Capa 1 (Acción primaria):** física de resortes (`TACTILE_SPRING`) y atracción magnética en `requestAnimationFrame` (`useMagneticPull`) sobre botones del reproductor y navegación.
2. **Capa 2 (Seguimiento espacial):** `StaggerReveal` / `StaggerItem` (desfases 70–90 ms con desplazamiento espacial, nunca opacidad aislada), transiciones cinéticas de pista (`AnimatePresence`) y escenario 3D `SpatialArtworkStage` en `rAF`.
3. **Capa 3 (Vida ambiental):** `AmbientRadioStage` (capa GPU `aria-hidden="true"`, desactivada automáticamente en `prefers-reduced-motion` y en presets estrictamente planos como Nothing/Metro) + cursor opcional `AwwwardsCursor` (`mix-blend-mode: difference` en puntero fino).
4. **Seguridad espacial:** cero texto con `position: absolute` dentro de tarjetas de altura fija en el reproductor y en `/historia`.

---

## 3. Nuevo Distintivo de Locutores (`LocutorSealBadge`), Favicon y Autoría

- Se eliminó definitivamente el cambio global de paleta por color de locutor; cada locutor porta [`LocutorSealBadge`](../src/design-system/primitives.tsx) en armonía con los 26 temas.
- **Favicon oficial:** [`public/gemini.svg.svg`](../public/gemini.svg.svg) / [`public/favicon.svg`](../public/favicon.svg) + vista previa social [`public/og-image.png`](../public/og-image.png) con **La Freqüencia** y su emblema oficial.
- **Autoría:** oculta en la UI pública de producción en Vercel (`HIDE_AUTHOR_IN_PROD_UI`) y conservada íntegra en GitHub.

---

## 4. Continuidad en Móvil y Evaluación del Reproductor Externo

- **Pantalla bloqueada / app minimizada:** garantizada por **Media Session API** en [`src/hooks/use-radio-engine.ts`](../src/hooks/use-radio-engine.ts) sin pausar jamás en `visibilitychange`; solo libera la sesión activa (`sendBeacon`) al cerrar por completo la aplicación del navegador.
- **Reproductor flotante fuera del navegador ([`src/components/external-mini-player.tsx`](../src/components/external-mini-player.tsx)):** implementado con **Document Picture-in-Picture API** exclusivamente en navegadores compatibles (Chromium escritorio), sincronizando `data-theme` y `data-mode` en tiempo real; oculto limpiamente en plataformas donde el sistema operativo bloquea ventanas flotantes web (Safari, Firefox, iOS/Android).

---

## 5. Galería visual de Presets y Personalización (`v3.1.0` y `v3.0.0`)

### Mosaico de los 20 presets obligatorios de Nostalgia UI

![Mosaico completo de los 20 presets de Nostalgia UI](./assets/v3.1/v3.1-nostalgia-20-presets-galeria.png)

### Selector en vivo y controles granulares (`v3.1.0`)

| Selector Nostalgia UI (`data-theme` + AA ratio + 26 temas) | Controles granulares (acento WCAG AA, transparencia, fondo, cursor y Google Fonts) |
| :---: | :---: |
| ![Selector Nostalgia UI](./assets/v3.1/v3.1-personalizacion-nostalgia-ui.png) | ![Controles granulares Nostalgia UI](./assets/v3.1/v3.1-personalizacion-controles-granulares.png) |

### Los 6 estilos base de radio (`v3.1.0`)

| Editorial Clásico (Claro) | Editorial Clásico (Oscuro) |
| :---: | :---: |
| ![Editorial Clásico Claro](./assets/v3.1/v3.1-inicio-editorial-claro.png) | ![Editorial Clásico Oscuro](./assets/v3.1/v3.1-inicio-editorial-oscuro.png) |

| Nothing (reemplaza Apple Music) | Material You Expressive |
| :---: | :---: |
| ![Nothing](./assets/v3.1/v3.1-preset-nothing.png) | ![Material You Expressive](./assets/v3.1/v3.1-preset-material-you-expressive.png) |

| Liquid Glass (`liquid-glass.js`) | Spotify Style / SoundCloud Style |
| :---: | :---: |
| ![Liquid Glass](./assets/v3.1/v3.1-preset-liquid-glass.png) | ![Spotify Style](./assets/v3.1/v3.1-preset-spotify.png) |

### Capturas a pantalla completa de presets Nostalgia UI (OS Modernos, Retro OS y TUI/CRT)

| `ios-27` (iOS 27) | `macos-x-aqua` (Mac OS X Aqua) |
| :---: | :---: |
| ![iOS 27](./assets/v3.1/v3.1-nostalgia-ios-27.png) | ![Mac OS X Aqua](./assets/v3.1/v3.1-nostalgia-macos-x-aqua.png) |

| `windows-xp` (Windows XP Luna) | `windows-95` (Windows 95) |
| :---: | :---: |
| ![Windows XP Luna](./assets/v3.1/v3.1-nostalgia-windows-xp.png) | ![Windows 95](./assets/v3.1/v3.1-nostalgia-windows-95.png) |

| `catppuccin-gnome` (GNOME Catppuccin) | `opencode-tui` (OpenCode TUI) |
| :---: | :---: |
| ![Catppuccin GNOME](./assets/v3.1/v3.1-nostalgia-catppuccin-gnome.png) | ![OpenCode TUI](./assets/v3.1/v3.1-nostalgia-opencode-tui.png) |

| `mac-system-1` (Macintosh System 1) | `windows-phone-metro` (Windows Phone Metro) |
| :---: | :---: |
| ![Macintosh System 1](./assets/v3.1/v3.1-nostalgia-mac-system-1.png) | ![Windows Phone Metro](./assets/v3.1/v3.1-nostalgia-windows-phone-metro.png) |

| `teletext-crt` (Teletext / CRT Broadcast) | `soundcloud` (SoundCloud Style) |
| :---: | :---: |
| ![Teletext CRT](./assets/v3.1/v3.1-nostalgia-teletext-crt.png) | ![SoundCloud Style](./assets/v3.1/v3.1-preset-soundcloud.png) |

### Comparativa histórica: personalización original en `v3.0.0` ("Reno Ichikawa")

| Personalización v3.0.0 (6 presets con Apple Music) | Preset Material You v3.0.0 |
| :---: | :---: |
| ![Personalización v3.0.0](./assets/v3.0/v3.0-personalizacion-drawer.png) | ![Material You v3.0.0](./assets/v3.0/v3.0-preset-material-you.png) |

