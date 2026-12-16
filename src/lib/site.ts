/**
 * Datos base del sitio que no viven en la base de datos.
 *
 * Política de autoría Producción vs. Repositorio (v3.0.0):
 * - En el repositorio de GitHub (`README.md`, `CHANGELOG.md`, `package.json`,
 *   `CONTRIBUTING.md`) se conservan intactos todos los créditos de autoría.
 * - En la interfaz web pública desplegada en producción en Vercel
 *   (`VERCEL_ENV === "production"` o `NEXT_PUBLIC_VERCEL_ENV === "production"`),
 *   `HIDE_AUTHOR_IN_PROD_UI` oculta cualquier mención o crédito de autoría
 *   para mantener una presencia limpia de estación independiente.
 */

export const HIDE_AUTHOR_IN_PROD_UI =
  process.env.VERCEL_ENV === "production" ||
  process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ||
  process.env.NEXT_PUBLIC_HIDE_AUTHOR_UI === "1";

export const SITE = {
  name: "La Freqüencia",
  shortName: "La Freq",
  frequency: "FQ 140.1",
  tagline: "Cuatro amigos en llamada poniendo música independiente y plática real.",
  school: "Tecnológico de Estudios Superiores de Villa Guerrero (TESVG)",
  origin: "San José Tenería, Tenancingo de Degollado, Estado de México",
  github: "https://github.com/Lott-Campuzano/frequencia",
  designSystemRepo: "https://github.com/Lott-Campuzano/frequencia-design-system",
  securityQaRepo: "https://github.com/Lott-Campuzano/frequencia-security-qa",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@lafrequencia.mx",
  legalUpdated: "16 de diciembre de 2026",
  responsible: "La Freqüencia — proyecto comunitario de código abierto",
  ogImage: "/og-image.png",
  favicon: "/favicon.svg",
} as const;
