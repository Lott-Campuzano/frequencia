# Historial de cambios (Changelog)

Registro público de todo lo que se ha construido y corregido en **La Freqüencia**, proyecto hecho por **Lott Campuzano** (los personajes y la historia son ficticios). Además de este archivo, cada commit relevante incluye notas detalladas mediante `git notes` (`git log --show-notes`).

> **Créditos de desarrollo:** este código fue hecho por **Lott Campuzano**, con ayuda de **Antigravity (Gemini)** y **OpenCode con DeepSeek v4.0 free**.

> **Convención de versiones mayores (Kaiju No. 8):** solo las versiones mayores (`1.0.0`, `2.0.0`, `3.0.0`…) llevan el nombre de un personaje de *Kaiju No. 8*. Las versiones menores y parches no llevan nombre en clave.

---

## [2.3.0] — 2026-12-11

### Página de Anuncios (`/anuncios`) y convocatoria de talento
- Nueva página [`/anuncios`](src/app/anuncios/page.tsx) accesible desde la barra de navegación y el pie de página.
- Primer anuncio publicado: convocatoria abierta y honesta (sin presupuesto, licencia MIT) buscando 12 perfiles clave:
  - Diseñadores gráficos, diseñadores de interfaz (UI/UX), moderadores, artistas nuevos, mantenedores del proyecto, desarrolladores Frontend y Backend, equipo legal de derechos de autor, patrocinadores, usuarios beta, ingeniería de audio/sonido y curación musical/comunidad.
- Formulario interactivo conectado a `POST /api/submissions` → `public.submissions` (`kind = 'talent'`), con preselección de rol y moderación en `/admin`.
- Migración [`0006_talent_submissions.sql`](supabase/migrations/0006_talent_submissions.sql) aplicada en Supabase (`llhtwmbtpuzjuzijufnl`).

### Motor de temas reales por identidad, origen y vida cotidiana (`host_topics`)
- Nuevo módulo [`src/lib/host-topics.ts`](src/lib/host-topics.ts) conectado tanto a intervenciones individuales ([`src/lib/segment.ts`](src/lib/segment.ts)) como a diálogos entre locutores ([`src/lib/dialogue.ts`](src/lib/dialogue.ts)) y al refresco de contexto ([`src/lib/local-context.ts`](src/lib/local-context.ts)).
- Fuentes reales gratuitas alineadas a los intereses y bocetos de los 4 locutores:
  - **Xander** (*San José Chalmita, Zumpahuacán*): Arch/Kali/Gentoo, ciberseguridad, neofuturismo, cyberpunk, cyber sigilism, Nothing/CMF, Moondrop/Koss y ThinkPad (Google News, Reddit, Cyberpunk Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Sari** (*Colonia Ixtapita, Ixtapan de la Sal*): deportes de contacto, café de especialidad, lado otaku, vintage, expresionismo y KPI/Ingeniería Industrial (Google News, Reddit, Jikan anime, Anime Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Jai** (*San José Tenería, Tenancingo*): animación 2D/tradicional, cine, videojuegos, anime, serigrafía, audiófilo, rock y ESP32/MicroPython/robots sumo (Google News, Reddit, Jikan anime, Kaiju No. 8 & Videojuegos Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
  - **Bry** (*Zacanguillo, Coatepec Harinas*): botánica/plantas/animales, graffiti/muralismo floral, arte digital, Debian/Pop!_OS/CachyOS/Ubuntu Studio y rap/urbano (Google News, Reddit, iNaturalist Edomex, Hip-Hop Fandom, Wikipedia ES, Open-Meteo, OpenStreetMap/Google Maps).
- Tabla `public.host_topics` con RLS y limpieza `pg_cron` ([`0007_host_topics.sql`](supabase/migrations/0007_host_topics.sql)), rotación sin repetir (`selectLeastUsedTopic`), conector opcional `GOOGLE_MAPS_API_KEY` y endpoint de administración [`/api/admin/topics`](src/app/api/admin/topics/route.ts).
- Adopción oficial de nombres en clave de **Kaiju No. 8** únicamente para versiones mayores (`v1.0.0 "Kafka Hibino"`, `v2.0.0 "Mina Ashiro"` y futuras `v3.0.0+`).

---

## [2.2.0] — 2026-12-11

### Diseño simplificado, tipografía y color por locutor
- Se limpió la interfaz para hacerla más directa y ligera (sin textura de placa, sin etiquetas técnicas decorativas, sin `140.1` y sin el ícono de radio).
- Se eliminaron los nombres de bloques: ahora cada turno muestra únicamente el horario del locutor.
- Nueva tipografía: **Times New Roman** para titulares y **Inter / Helvetica** para el texto normal.
- **Color de acento dinámico por locutor** en toda la web (`data-host` en `<html>`), tanto en modo claro como en modo oscuro:
  - **Sari:** rojo carmesí
  - **Bry:** verde botánico
  - **Jai:** azul cobalto
  - **Xander:** vino tinto
- Se actualizaron los retratos cuadrados en la lista de locutores debajo del reproductor (incluyendo [`public/hosts/xander-avatar.jpg`](public/hosts/xander-avatar.jpg)) para que los cuatro aparezcan como retratos consistentes.
- Se reescribió [`README.md`](README.md) aclarando autoría de Lott Campuzano, carácter ficticio de los personajes/historia, funcionamiento, cómo se hizo y tabla de versionado.

---

## [2.1.0] — 2026-12-11

### Corrección de despliegue en Vercel
- Se agregó [`vercel.json`](vercel.json) declarando `"framework": "nextjs"` para resolver el error `No entrypoint found in "/vercel/build"` que ocurría en el proyecto heredado `java-radio`.
- Se ajustó [`next.config.ts`](next.config.ts) para activar `output: "standalone"` solo fuera de Vercel (Docker/local), evitando conflictos con el empaquetado nativo de Vercel.

### Rediseño completo de la interfaz (estilo iPod + tema día/noche)
- Se limpió la web de textos de relleno y bloques decorativos innecesarios para dejar una experiencia directa y hecha a mano.
- Nuevo reproductor principal estilo **iPod** ([`src/components/ipod-player.tsx`](src/components/ipod-player.tsx)):
  - **Lado izquierdo:** nombre de canción, artista/ciudad, espectrograma en tiempo real conectado al `AnalyserNode` de Web Audio ([`src/components/spectrogram.tsx`](src/components/spectrogram.tsx)), barra de progreso interactiva y controles (anterior, play/pausa, siguiente, silencio y volumen).
  - **Lado derecho:** carátula de la canción (autogenerada con [`src/components/cover-art.tsx`](src/components/cover-art.tsx) cuando no tiene imagen) y fotografía del locutor cuando está hablando al aire.
- Nueva sección inferior en dos columnas:
  - **Izquierda ([`src/components/upcoming-songs.tsx`](src/components/upcoming-songs.tsx)):** lista de canciones siguientes clicables para que el oyente elija la que quiera poner.
  - **Derecha ([`src/components/host-list.tsx`](src/components/host-list.tsx)):** lista de los 4 locutores con su foto y horario para cambiar de turno.
- **Tema claro y oscuro dinámico** ([`src/components/theme-toggle.tsx`](src/components/theme-toggle.tsx) + script pre-hidratación en [`src/app/layout.tsx`](src/app/layout.tsx)): claro automáticamente de día (07:00–18:59), oscuro de noche (19:00–06:59), con botón opcional en la navbar para alternar manualmente.
- Se crearon 4 retratos base en `public/hosts/` (`sari.svg`, `bry.svg`, `jai.svg`, `xander.svg`).

### Backend, Supabase y seguridad
- Se aplicaron las migraciones `0001_init.sql` a `0005_covers_and_photos.sql` en el proyecto Supabase `llhtwmbtpuzjuzijufnl` (11 tablas con RLS activo, 3 buckets públicos `songs`, `voice_segments` y `media`, funciones RPC y tareas `pg_cron`).
- Se corrigió una alerta de seguridad de Supabase (`SECURITY DEFINER` ejecutable por `anon`/`authenticated` en `public.refresh_artist_stats()`).
- Se agregaron `songs.cover_url` y `hosts.photo_url`, el endpoint seguro [`POST /api/admin/upload-image`](src/app/api/admin/upload-image/route.ts) con validación por *magic bytes* (JPG/PNG/WebP, máx. 5 MB), y el conector opcional de navegador [`src/lib/supabase-browser.ts`](src/lib/supabase-browser.ts).
- Se corrigió la resolución de bloque y patrocinador al elegir manualmente otro locutor (`resolveBlockForHost`) y se priorizó el género del locutor en la cola de reproducción.
- Se añadieron los scripts [`scripts/security-check.mjs`](scripts/security-check.mjs), [`scripts/load-test.mjs`](scripts/load-test.mjs) y [`scripts/k6-traffic.js`](scripts/k6-traffic.js).

### Docker y documentación
- [`Dockerfile`](Dockerfile) ahora usa `corepack`, genera los WAV demo durante el build para funcionar sin claves desde el primer arranque, crea carpetas de subidas de imágenes y usa `/api/health` en `HEALTHCHECK`.
- [`docker-compose.yml`](docker-compose.yml) marca `.env` como opcional para poder levantar la app de inmediato con `docker compose up --build`.
- Se reescribió toda la documentación (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/ARQUITECTURA.md` y guías en `docs/`).

---

## [2.0.1] — 2026-12-10

- Rediseño editorial inicial, diálogo entre dos locutores (`rutina_libre` e `interrupcion_cambio`), buzón de dedicatorias (`messages`) y páginas legales.
- Actualización de `zod` y `postcss`, y honeypot silencioso en formularios públicos.

---

## [2.0.0] "Mina Ashiro" — 2026-12-09

- Reescritura completa a Next.js 15 + React 19 + Tailwind + Supabase (migraciones `0001`–`0004` y Edge Functions Deno).
- Motor de audio con Web Audio API (crossfade entre dos elementos `<audio>`), generación de guiones con OpenAI / LM Studio, síntesis con ElevenLabs y panel `/admin`.
- Modo demo local automático (`.data/db.json` + WAVs sintetizados con `scripts/generate-demo-audio.mjs`).

---

## [1.0.0] "Kafka Hibino" — 2026-11-22 (Java Radio 140.1)

- Primera versión prototipo con servidor Node.js (`server.js`), frontend estático en `public/` (`index.html`, `styles.css`, `app.js`), música desde Google Drive y despliegue inicial en Render/Vercel.
