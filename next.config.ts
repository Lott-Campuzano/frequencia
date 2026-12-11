import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * La app corre detrás de Tailscale Serve. No exponemos puertos públicos
 * desde Docker; el encabezado CSP permite audio de Supabase Storage y
 * tipografías de Google Fonts.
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
  // En Docker necesitamos standalone (.next/standalone/server.js). En Vercel
  // dejamos que Vercel empaquete Next.js de forma nativa.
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
