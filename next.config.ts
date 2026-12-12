import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Configuración principal de Next.js para La Freqüencia.
 *
 * Por qué están configuradas así estas reglas:
 * - `Content-Security-Policy` (solo en producción para no bloquear HMR local):
 *   - `media-src 'self' blob: https:` permite reproducir audio desde Supabase Storage,
 *     Cloudflare R2 o enlaces externos HTTPS además de `/api/audio-proxy`.
 *   - `img-src 'self' data: blob: https:` soporta portadas externas, fotos en Storage y SVG.
 *   - `frame-ancestors 'none'` + `X-Frame-Options: DENY` impiden *clickjacking*.
 * - `output: "standalone"` solo cuando `!process.env.VERCEL`: en Docker/VPS produce un
 *   servidor autocontenido en `.next/standalone/server.js`, mientras que en Vercel el
 *   adaptador nativo gestiona funciones serverless y CDN sin duplicar artefactos.
 * - `images.unoptimized: true` evita depender de `sharp` en contenedores ligeros y
 *   permite carátulas externas desde cualquier dominio sin listas blancas rígidas.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https: wss:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const isVercel = Boolean(process.env.VERCEL);

const nextConfig: NextConfig = {
  ...(isVercel ? {} : { output: "standalone" as const }),
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          ...(isProd
            ? [{ key: "Content-Security-Policy", value: csp }]
            : []),
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
