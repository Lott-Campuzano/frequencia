# syntax=docker/dockerfile:1.7
#
# Imagen de producción multi-stage para autohospedaje (VPS, homelab o Docker local).
# Por qué 3 etapas (`deps → builder → runner`):
# - Separa caché de dependencias (`pnpm`) del código fuente y deja en la imagen final
#   solo `.next/standalone`, activos estáticos y el usuario sin privilegios `nextjs`
#   (UID 1001), reduciendo el tamaño final y la superficie de ataque.
# - Genera los WAV demo con `scripts/generate-demo-audio.mjs` durante el build para que
#   cualquier despliegue arranque sonando incluso sin claves de Supabase o ElevenLabs.

FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile 2>/dev/null || pnpm install

FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Genera los WAV demo ligeros para que el contenedor suene incluso en modo local sin claves.
RUN node scripts/generate-demo-audio.mjs
RUN pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Carpetas con permisos de escritura para el modo local (sin Supabase).
RUN mkdir -p .data public/uploads/covers public/uploads/hosts public/voice \
  && chown -R nextjs:nodejs .data public/uploads public/voice

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

CMD ["node", "server.js"]
