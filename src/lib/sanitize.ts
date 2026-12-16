/**
 * Módulo integral de sanitización de entradas, salidas, URLs y nombres de archivo.
 *
 * Por qué existe:
 * - Previene XSS (Cross-Site Scripting), inyección HTML/script, ataques de caracteres
 *   BiDi (Trojan Source), path traversal (`../`, `%2e%2e`), CRLF header injection
 *   y suplantación de enlaces (phishing / homógrafos / credenciales en URL).
 * - Se aplica de forma centralizada en esquemas Zod, rutas API, almacenamiento
 *   multimedia y renderizado seguro.
 */
import { createHmac } from "node:crypto";

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const BIDI_SPOOF_RE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const HTML_TAG_RE = /<\/?[a-z][^>]*>/gi;
const DANGEROUS_PROTOCOL_RE = /^\s*(javascript|vbscript|data|file|blob):/i;
const DOUBLE_EXT_DANGEROUS_RE =
  /\.(exe|dll|bat|cmd|sh|bash|zsh|ps1|msi|apk|jar|php|phtml|jsp|asp|aspx|html|htm|xhtml|svg|xml|js|mjs|cjs|ts|py|rb|pl|cgi|scr|com|vbs|hta)(\.[a-z0-9]{1,8})?$/i;

/**
 * Limpia texto libre de etiquetas HTML, caracteres de control, secuencias BiDi
 * invisibles y espacios excesivos, recortando de forma segura al límite indicado.
 */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  if (typeof input !== "string") return "";
  return input
    .replace(CONTROL_CHARS_RE, "")
    .replace(BIDI_SPOOF_RE, "")
    .replace(HTML_TAG_RE, " ")
    .replace(/javascript\s*:/gi, "")
    .replace(/on[a-z]{2,20}\s*=/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Escapa entidades HTML para salidas donde pudiera interpolarse texto fuera de JSX.
 */
export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Evita inyección de cabeceras HTTP (CRLF) y limita longitud.
 */
export function sanitizeHeaderValue(input: string, maxLength = 256): string {
  return String(input)
    .replace(/[\r\n\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Valida y limpia nombres de archivo para evitar path traversal y dobles extensiones
 * peligrosas (ej. `rola.mp3.exe`, `cover.jpg.html`, `avatar.png.php`, `icono.svg`).
 */
export function validateSafeFilename(filename: string): { ok: true; clean: string } | { ok: false; reason: string } {
  const raw = String(filename ?? "").trim();
  if (!raw) return { ok: false, reason: "Nombre de archivo vacío." };
  if (raw.includes("\0") || raw.includes("..") || raw.includes("/") || raw.includes("\\")) {
    return { ok: false, reason: "Ruta o caracteres inválidos (posible path traversal)." };
  }
  const lower = raw.toLowerCase();
  if (lower.endsWith(".svg") || lower.includes(".svg.")) {
    return { ok: false, reason: "El formato SVG está prohibido en subidas por seguridad XSS." };
  }
  // Detecta dobles extensiones con cualquier tramo ejecutable/web
  const parts = lower.split(".").filter(Boolean);
  if (parts.length >= 3) {
    const tail = `.${parts.slice(1).join(".")}`;
    if (DOUBLE_EXT_DANGEROUS_RE.test(tail) || DOUBLE_EXT_DANGEROUS_RE.test(`.${parts[parts.length - 2]}`)) {
      return { ok: false, reason: "Se rechazó doble extensión potencialmente maliciosa." };
    }
  }
  if (DOUBLE_EXT_DANGEROUS_RE.test(lower)) {
    return { ok: false, reason: "Extensión prohibida por política anti-malware." };
  }
  const clean = raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return { ok: true, clean: clean || "archivo" };
}

/**
 * Valida URLs de enlaces externos o internos bloqueando protocolos peligrosos,
 * credenciales embebidas (phishing `https://banco.com@evil.com`), path traversal
 * y dominios punycode sospechosos.
 */
export function sanitizeSafeUrl(
  input: string,
  options: { allowRelative?: boolean; allowHttp?: boolean } = {},
): { ok: true; url: string } | { ok: false; reason: string } {
  const { allowRelative = true, allowHttp = true } = options;
  const trimmed = String(input ?? "").replace(BIDI_SPOOF_RE, "").trim();
  if (!trimmed) return { ok: false, reason: "URL vacía." };
  if (DANGEROUS_PROTOCOL_RE.test(trimmed)) {
    return { ok: false, reason: "Protocolo no permitido." };
  }
  if (trimmed.startsWith("/")) {
    if (!allowRelative || trimmed.startsWith("//")) {
      return { ok: false, reason: "URL relativa no permitida." };
    }
    if (/(^|\/)\.\.(\/|$)|%2e%2e/i.test(trimmed)) {
      return { ok: false, reason: "Secuencia de path traversal detectada." };
    }
    return { ok: true, url: trimmed.slice(0, 1000) };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Formato de URL inválido." };
  }

  if (parsed.protocol !== "https:" && !(allowHttp && parsed.protocol === "http:")) {
    return { ok: false, reason: "Solo se permiten enlaces HTTP/HTTPS." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Se bloqueó URL con credenciales embebidas (riesgo de phishing)." };
  }
  if (parsed.hostname.includes("xn--")) {
    return { ok: false, reason: "Dominio IDN/punycode bloqueado por prevención de suplantación." };
  }
  if (/(^|\/)\.\.(\/|$)|%2e%2e/i.test(parsed.pathname)) {
    return { ok: false, reason: "Ruta sospechosa en URL." };
  }
  return { ok: true, url: parsed.toString().slice(0, 1000) };
}

/**
 * Genera una huella estable HMAC-SHA256 de una dirección IP para Rewind y bitácoras
 * sin almacenar ni exponer la IP en claro en vistas públicas.
 */
export function hashIpForPrivacy(ip: string): string {
  const salt =
    process.env.REWIND_IP_SALT ||
    process.env.ADMIN_SESSION_SECRET ||
    "frequencia-v3-ip-privacy-salt";
  return createHmac("sha256", salt).update(ip.trim() || "local").digest("hex").slice(0, 40);
}
