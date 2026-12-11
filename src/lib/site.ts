/**
 * Datos base del sitio que no viven en la base de datos.
 */

export const SITE = {
  name: "La Freqüencia",
  shortName: "La Freq",
  author: "Lott Campuzano",
  school: "Tecnológico de Estudios Superiores de Villa Guerrero (TESVG)",
  origin: "San José Tenería, Tenancingo de Degollado, Estado de México",
  github: "https://github.com/Lott-Campuzano/frequencia",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@lafrequencia.mx",
  legalUpdated: "11 de diciembre de 2026",
  responsible: "La Freqüencia — proyecto de Lott Campuzano",
} as const;
