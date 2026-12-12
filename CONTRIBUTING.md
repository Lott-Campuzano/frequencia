# Cómo colaborar en La Frequencia

Este proyecto nació como un experimento entre amigos para darle espacio a la música local. Cualquier persona que quiera aprender, corregir un error o proponer una mejora es bienvenida.

---

## 1. Levantar el proyecto en tu compu

Necesitas **Node.js 20.9+** y **pnpm 9+**.

```bash
git clone https://github.com/Lott-Campuzano/frequencia.git
cd frequencia
pnpm install
pnpm audio:demo   # genera los audios instrumentales de prueba (no están en git)
pnpm dev
```

Abre <http://localhost:3000>. No necesitas ninguna API key para desarrollar ni probar el reproductor: sin credenciales arranca automáticamente en modo local (`.data/db.json`).

---

## 2. Cómo está organizado el código (SOLID en práctica)

Buscamos que cada archivo tenga una responsabilidad clara para que no dé miedo tocarlo:

- `src/lib/radio.ts` — reglas puras de negocio (horarios, bloques, armado de cola y prompts). No toca base de datos ni HTTP.
- `src/lib/repo.ts` — acceso a datos único. Decide si lee/escribe en Supabase o en `.data/db.json` sin que las rutas ni los componentes se enteren.
- `src/lib/storage.ts` — subida binaria con `Buffer` y validación por *magic bytes* de audio e imágenes (Supabase Storage o disco local).
- `src/lib/audio-meta.ts` — módulo puro sin dependencias para normalizar enlaces (R2, Google Drive, Dropbox, OneDrive, GitHub), bloquear SSRF y detectar duración real por cabeceras binarias vía HTTP Range.
- `src/lib/elevenlabs.ts` — cliente HTTP puro de ElevenLabs con `sanitizeSpokenText`, reintentos `429`/`5xx`, `speed`/`similarity_boost`/`use_speaker_boost` y continuidad `previous_text`/`next_text`.
- `src/lib/host-topics.ts` — motor de temas reales por identidad y pueblo de origen de cada locutor.
- `src/lib/schemas.ts` — validación de entradas con Zod.
- `src/hooks/use-radio-engine.ts` — motor de reproducción HTML5 dual-deck A/B + Web Audio (`GainNode` para crossfade + `AnalyserNode` para espectrograma) + precarga automática de duración.
- `src/components/` — componentes pequeños de UI (`ipod-player.tsx`, `spectrogram.tsx`, `upcoming-songs.tsx`, `host-list.tsx`, `talent-board.tsx`, etc.).

---

## 3. Reglas simples antes de abrir un PR

1. Crea una rama desde `main`: `git checkout -b fix/mi-cambio` o `feat/mi-mejora`.
2. Corre pruebas unitarias y verifica tipos y build:
   ```bash
   pnpm test:unit
   pnpm typecheck
   pnpm build
   ```
3. Si levantas el servidor en local (`pnpm start`), pasa también las pruebas de seguridad y carga:
   ```bash
   pnpm test:security
   pnpm test:load
   ```
4. No subas archivos `.env`, claves API, IDs de proyectos privados ni archivos `.wav` pesados al repo.
5. **Documenta pensando en quien leerá esto en 6 meses:** en módulos complejos o fixes no obvios, explica brevemente el **porqué** (qué fallaba o qué restricción existe), el **cómo** y el **cuándo** aplica. Evita relleno corporativo y comentarios obvios que solo repiten la sintaxis.

---

## 4. Trazabilidad abierta con `git notes`

Usamos **`git notes`** (una función nativa de Git) para documentar la historia técnica real detrás de cada commit importante sin ensuciar el mensaje corto del commit ni depender de servicios externos.

Para descargar y leer las notas en tu copia local:

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 15
```

Cuando agregues una nota a un commit, escríbela para la comunidad respondiendo cuatro preguntas sencillas: **qué problema ocurría**, **por qué se resolvió así**, **cómo funciona el cambio** y **cuándo aplica / cómo verificarlo**:

```bash
git notes add -m "Problema: ...
Por qué: ...
Cómo funciona: ...
Verificación: ..."
git push origin refs/notes/commits
```
