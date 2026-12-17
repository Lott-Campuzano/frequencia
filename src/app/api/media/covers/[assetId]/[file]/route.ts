import fs from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

const SAFE_ASSET_ID = /^[a-f0-9-]{8,64}$/i;
const ALLOWED_FILES = new Set(["cover-800.webp", "cover-200.webp"]);

/**
 * Sirve portadas WebP sanitizadas (800px / 200px) generadas en disco local
 * en despliegues autoalojados (`next start` / Docker) donde `public/` es estático
 * al momento del build. Bloquea cualquier intento de path traversal y aplica
 * cabeceras estrictas (`image/webp`, `nosniff`, `immutable`).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ assetId: string; file: string }> },
) {
  const { assetId, file } = await context.params;

  if (!SAFE_ASSET_ID.test(assetId) || !ALLOWED_FILES.has(file)) {
    return new Response("Recurso no permitido.", { status: 400 });
  }

  const baseDir = path.resolve(process.cwd(), "public", "covers");
  const target = path.resolve(baseDir, assetId, file);
  if (!target.startsWith(`${baseDir}${path.sep}`)) {
    return new Response("Ruta inválida.", { status: 400 });
  }

  try {
    const data = await fs.readFile(target);
    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        "content-type": "image/webp",
        "content-disposition": "inline",
        "x-content-type-options": "nosniff",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Portada no encontrada.", { status: 404 });
  }
}
