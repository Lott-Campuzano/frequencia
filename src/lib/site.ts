/**
 * Ficha técnica del proyecto (datos que no viven en la base de datos).
 */

export const SITE = {
  name: "La Freqüencia",
  shortName: "La Freq",
  modelCode: "FQ-140.1",
  school: "Tecnológico de Estudios Superiores de Villa Guerrero (TESVG)",
  origin: "San José Tenería, Tenancingo de Degollado, Estado de México",
  frequency: "140.1 MHz",
  github: "https://github.com/Lott-Campuzano/frequencia",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@lafrequencia.mx",
  legalUpdated: "11 de diciembre de 2026",
  responsible: "La Freqüencia — 4 ingenieros del TESVG",
} as const;
