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
- `src/lib/storage.ts` — subida y validación binaria (*magic bytes*) de audio e imágenes (Supabase Storage o disco local).
- `src/lib/schemas.ts` — validación de entradas con Zod.
- `src/hooks/use-radio-engine.ts` — motor de reproducción HTML5 + Web Audio (`GainNode` para crossfade + `AnalyserNode` para espectrograma).
- `src/components/` — componentes pequeños de UI (`ipod-player.tsx`, `spectrogram.tsx`, `upcoming-songs.tsx`, `host-list.tsx`, etc.).

---

## 3. Reglas simples antes de abrir un PR

1. Crea una rama desde `main`: `git checkout -b fix/mi-cambio` o `feat/mi-mejora`.
2. Revisa que no rompas tipos ni el build:
   ```bash
   pnpm typecheck
   pnpm build
   ```
3. Si corres el servidor en local (`pnpm start`), pasa las pruebas rápidas:
   ```bash
   pnpm test:security
   pnpm test:load
   ```
4. No subas archivos `.env`, claves API ni archivos `.wav` pesados al repo.
5. Mantén los textos sencillos y humanos: sin relleno corporativo ni promesas que el código no cumpla.

---

## 4. Trazabilidad con Git Notes

Usamos **`git notes`** (una función nativa de Git) para guardar resúmenes técnicos extra pegados a los commits sin ensuciar el historial ni depender de servicios de pago.

Para ver las notas en tu copia local:

```bash
git fetch origin refs/notes/*:refs/notes/*
git log --show-notes -n 10
```

Para agregar una nota a tu último commit:

```bash
git notes add -m "Resumen técnico del cambio y pruebas realizadas"
git push origin refs/notes/commits
```
