/**
 * Datos editoriales del sitio que no viven en la base de datos.
 *
 * Cambia aquí el correo público, el enlace del repositorio y la fecha de
 * actualización de los documentos legales. `NEXT_PUBLIC_CONTACT_EMAIL` puede
 * sobrescribir el correo sin tocar código.
 */

export const SITE = {
  name: "La Frequencia",
  shortName: "La Freq",
  origin: "San José Tenería, Tenancingo, Estado de México",
  frequency: "140.1 MHz imaginarios",
  github: "https://github.com/Lott-Campuzano/frequencia",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@lafrequencia.mx",
  legalUpdated: "9 de diciembre de 2026",
  responsible: "La Frequencia, proyecto de código abierto",
} as const;
