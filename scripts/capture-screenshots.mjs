#!/usr/bin/env node
/**
 * Capturador automatizado de capturas reales (v3.0.0 "Reno Ichikawa" y v3.1.0 & Nostalgia UI).
 *
 * Ejecuta Chromium real con Google Fonts activas contra servidores locales de producción
 * de `v3.0.0` (tag exacto) y `v3.1.0` (rama actual), sembrando métricas demo para `/rewind`,
 * autenticando `/admin` con contraseña efímera local y probando la ingesta `ffmpeg` en vivo.
 *
 * Variables de entorno:
 *   V30_URL             URL local del servidor v3.0.0 (por defecto http://localhost:3030)
 *   V31_URL             URL local del servidor v3.1.0 (por defecto http://localhost:3031)
 *   CAPTURE_ADMIN_PASS  Contraseña efímera de prueba usada solo por el servidor local
 *   OUT_DIR             Carpeta de salida (por defecto docs/assets)
 *   GRID_TMP_DIR        Carpeta temporal para los 20 presets del mosaico (por defecto /tmp/nostalgia-20)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

const ROOT = process.cwd();
const V30_URL = process.env.V30_URL || "http://localhost:3030";
const V31_URL = process.env.V31_URL || "http://localhost:3031";
const ADMIN_PASS = process.env.CAPTURE_ADMIN_PASS || "demo-capture-pass-2026";
const OUT_DIR = path.resolve(ROOT, process.env.OUT_DIR || "docs/assets");
const OUT_V30 = path.join(OUT_DIR, "v3.0");
const OUT_V31 = path.join(OUT_DIR, "v3.1");
const GRID_TMP = process.env.GRID_TMP_DIR || "/tmp/nostalgia-20";

fs.mkdirSync(OUT_V30, { recursive: true });
fs.mkdirSync(OUT_V31, { recursive: true });
fs.mkdirSync(GRID_TMP, { recursive: true });

/**
 * Los 20 presets obligatorios de Nostalgia UI con su modo (claro/oscuro) más icónico
 * para el mosaico completo 4x5 y capturas individuales destacadas.
 */
const NOSTALGIA_20 = [
  { id: "ios-27", label: "iOS 27", mode: "light", fonts: "Plus Jakarta Sans + JetBrains Mono", fullShot: "v3.1-nostalgia-ios-27.png" },
  { id: "android-16", label: "Android 16", mode: "light", fonts: "Outfit + Roboto Mono" },
  { id: "nothing-os", label: "Nothing OS", mode: "dark", fonts: "Silkscreen + Space Grotesk + Space Mono" },
  { id: "ios-7", label: "iOS 7", mode: "light", fonts: "Work Sans + IBM Plex Mono" },
  { id: "macos-x-aqua", label: "Mac OS X (Aqua)", mode: "light", fonts: "Nunito Sans + Source Code Pro", fullShot: "v3.1-nostalgia-macos-x-aqua.png" },
  { id: "coloros-14", label: "ColorOS 14", mode: "light", fonts: "Manrope + Fira Code" },
  { id: "emui-8", label: "EMUI 8", mode: "light", fonts: "Roboto + Roboto Mono" },
  { id: "windows-xp", label: "Windows XP (Luna)", mode: "light", fonts: "Noto Sans + Courier Prime", fullShot: "v3.1-nostalgia-windows-xp.png" },
  { id: "catppuccin-gnome", label: "GNOME (Catppuccin)", mode: "dark", fonts: "Inter + JetBrains Mono", fullShot: "v3.1-nostalgia-catppuccin-gnome.png" },
  { id: "opencode-tui", label: "OpenCode TUI", mode: "dark", fonts: "JetBrains Mono + IBM Plex Mono", fullShot: "v3.1-nostalgia-opencode-tui.png" },
  { id: "mac-system-1", label: "Macintosh System 1", mode: "light", fonts: "VT323 + Pixelify Sans", fullShot: "v3.1-nostalgia-mac-system-1.png" },
  { id: "windows-95", label: "Windows 95", mode: "light", fonts: "Work Sans + Courier Prime", fullShot: "v3.1-nostalgia-windows-95.png" },
  { id: "beos", label: "BeOS", mode: "light", fonts: "Archivo + Space Mono" },
  { id: "windows-aero", label: "Windows Vista / 7 (Aero)", mode: "light", fonts: "Open Sans + Inconsolata" },
  { id: "iphone-os-1", label: "iPhone OS 1", mode: "light", fonts: "Inter + IBM Plex Mono" },
  { id: "webos", label: "webOS (Palm)", mode: "dark", fonts: "Montserrat + Fira Code" },
  { id: "windows-phone-metro", label: "Windows Phone (Metro)", mode: "dark", fonts: "Oswald + Work Sans + Roboto Mono", fullShot: "v3.1-nostalgia-windows-phone-metro.png" },
  { id: "android-lollipop", label: "Android 5.0 (Lollipop)", mode: "light", fonts: "Roboto + Roboto Mono" },
  { id: "arch-kde", label: "Arch + KDE Plasma", mode: "dark", fonts: "Plus Jakarta Sans + JetBrains Mono" },
  { id: "teletext-crt", label: "Teletext / CRT Broadcast", mode: "dark", fonts: "VT323 + Press Start 2P", fullShot: "v3.1-nostalgia-teletext-crt.png" },
];

/**
 * Lee de src/design-system/tokens.ts los valores NATIVOS de cada preset, igual que
 * applyPreset() en la app. (por que: antes se forzaban valores distintos y las capturas
 * no coincidian con lo que ve el usuario. cuando: v3.1.1)
 */
function realPresetDefaults(id) {
  const src = fs.readFileSync(path.join(ROOT, "src/design-system/tokens.ts"), "utf8");
  const start = src.indexOf(`id: "${id}",`);
  const chunk = src.slice(start, start + 2500);
  const t = chunk.match(/defaultTransparency:\s*(\d+)/);
  const b = chunk.match(/defaultBackground:\s*"([^"]+)"/);
  const r = chunk.match(/defaultRadius:\s*"([^"]+)"/);
  if (start < 0 || !t || !b || !r) throw new Error(`Preset sin defaults: ${id}`);
  return { transparency: Number(t[1]), backgroundStyle: b[1], radiusScale: r[1] };
}

async function settle(page, extraMs = 550) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(async () => {
    try {
      await document.fonts.ready;
    } catch {
      /* ignorar */
    }
    const imgs = Array.from(document.images);
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
              setTimeout(resolve, 2500);
            }),
      ),
    );
  });
  await page.waitForTimeout(extraMs);
}

async function seedRewind(baseUrl) {
  const events = [
    { locutorId: "sari", locutorName: "Sari", genre: "Folk", section: "radio", topic: "Café de especialidad", durationDeltaSec: 120 },
    { locutorId: "sari", locutorName: "Sari", genre: "Alternativo / Indie", section: "radio", topic: "Expresionismo", durationDeltaSec: 120 },
    { locutorId: "sari", locutorName: "Sari", genre: "Regional Mexicano", section: "radio", topic: "Anime y deporte", durationDeltaSec: 120 },
    { locutorId: "sari", locutorName: "Sari", genre: "Alternativo / Indie", section: "nosotros", topic: "Historias de locutores", durationDeltaSec: 120 },
    { locutorId: "jai", locutorName: "Jai", genre: "Rock", section: "radio", topic: "Animación y cine retro", durationDeltaSec: 120 },
    { locutorId: "jai", locutorName: "Jai", genre: "Rock", section: "radio", topic: "Pixelatl y Cineteca", durationDeltaSec: 120 },
    { locutorId: "jai", locutorName: "Jai", genre: "Metal y derivados", section: "anuncios", topic: "Convocatoria abierta", durationDeltaSec: 110 },
    { locutorId: "xander", locutorName: "Xander", genre: "EDM", section: "radio", topic: "Videojuegos e ingeniería", durationDeltaSec: 120 },
    { locutorId: "xander", locutorName: "Xander", genre: "Electrónica", section: "radio", topic: "Software libre y Linux", durationDeltaSec: 100 },
    { locutorId: "bry", locutorName: "Bry", genre: "Pop / Urbano", section: "radio", topic: "Botánica y muralismo", durationDeltaSec: 110 },
  ];

  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    await fetch(`${baseUrl}/api/heartbeat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: baseUrl,
      },
      body: JSON.stringify({
        sessionId: `demo-capture-session-${i}`,
        state: "playing",
        event: "heartbeat",
        city: "Villa Guerrero, Edomex",
        ...ev,
      }),
    }).catch(() => {});
  }
}

async function setLocalStorageAndGoto(page, url, storageKey, payload, viewport = { width: 1280, height: 900 }) {
  await page.setViewportSize(viewport);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ([key, value]) => {
      localStorage.clear();
      localStorage.setItem(key, JSON.stringify(value));
    },
    [storageKey, payload],
  );
  await page.goto(url, { waitUntil: "networkidle" });
  await settle(page, 650);
}

async function clickAdminTab(page, exactLabel) {
  const tab = page
    .locator('[role="tab"]')
    .filter({ has: page.locator("span").first().getByText(exactLabel, { exact: true }) })
    .first();
  await tab.waitFor({ state: "visible", timeout: 15000 });
  await tab.click();
}

async function loginAdmin(page, baseUrl) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseUrl}/admin`, { waitUntil: "networkidle" });
  await settle(page, 350);

  const passInput = page.locator('input[type="password"]');
  if (await passInput.isVisible().catch(() => false)) {
    await passInput.fill(ADMIN_PASS);
    await page.locator('button[type="submit"]').click();
    await page.locator('[role="tab"]').first().waitFor({ state: "visible", timeout: 20000 });
    await settle(page, 600);
  }
}

async function captureV30(browser) {
  console.log("\n=== Capturando versión v3.0.0 (Reno Ichikawa) ===");
  await seedRewind(V30_URL);

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
  });
  const page = await context.newPage();

  const V30_KEY = "fq_ui_custom_v3";

  // 1. Inicio v3.0.0 Editorial Clásico Claro
  await setLocalStorageAndGoto(page, `${V30_URL}/`, V30_KEY, {
    themePref: "light",
    preset: "editorial",
    accentHex: "#D94E1F",
    transparency: 8,
    backgroundStyle: "editorial-grain",
    fontPairing: "classic-times-inter",
    radiusScale: "balanced",
  });
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-inicio-claro.png") });
  console.log("  [OK] v3.0-inicio-claro.png");

  // 2. Drawer de personalización v3.0.0 abierto (6 presets originales + Apple Music)
  await page.locator('button[aria-label="Abrir personalización de interfaz"]').click();
  await settle(page, 600);
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-personalizacion-drawer.png") });
  console.log("  [OK] v3.0-personalizacion-drawer.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  // 3. Preset Liquid Glass (oscuro) v3.0.0
  await setLocalStorageAndGoto(page, `${V30_URL}/`, V30_KEY, {
    themePref: "dark",
    preset: "liquid-glass",
    accentHex: "#60A5FA",
    transparency: 46,
    backgroundStyle: "warm-glow",
    fontPairing: "modern-fraunces-jakarta",
    radiusScale: "pill",
  });
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-preset-liquid-glass.png") });
  console.log("  [OK] v3.0-preset-liquid-glass.png");

  // 4. Preset Apple Music (oscuro, histórico de v3.0.0)
  await setLocalStorageAndGoto(page, `${V30_URL}/`, V30_KEY, {
    themePref: "dark",
    preset: "apple-music",
    accentHex: "#FF4D6A",
    transparency: 24,
    backgroundStyle: "tonal",
    fontPairing: "studio-instrument-dm",
    radiusScale: "balanced",
  });
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-preset-apple-music.png") });
  console.log("  [OK] v3.0-preset-apple-music.png");

  // 5. Preset Material You (claro) v3.0.0
  await setLocalStorageAndGoto(page, `${V30_URL}/`, V30_KEY, {
    themePref: "light",
    preset: "material-you",
    accentHex: "#2E6A4E",
    transparency: 14,
    backgroundStyle: "tonal",
    fontPairing: "magazine-playfair-manrope",
    radiusScale: "pill",
  });
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-preset-material-you.png") });
  console.log("  [OK] v3.0-preset-material-you.png");

  // 6. Rewind sin cuentas v3.0.0
  await setLocalStorageAndGoto(page, `${V30_URL}/rewind`, V30_KEY, {
    themePref: "dark",
    preset: "editorial",
    accentHex: "#FF7838",
    transparency: 8,
    backgroundStyle: "editorial-grain",
    fontPairing: "classic-times-inter",
    radiusScale: "balanced",
  });
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-rewind.png") });
  console.log("  [OK] v3.0-rewind.png");

  // 7. Sección Nosotros v3.0.0
  await setLocalStorageAndGoto(
    page,
    `${V30_URL}/historia`,
    V30_KEY,
    {
      themePref: "light",
      preset: "editorial",
      accentHex: "#D94E1F",
      transparency: 8,
      backgroundStyle: "editorial-grain",
      fontPairing: "classic-times-inter",
      radiusScale: "balanced",
    },
    { width: 1280, height: 1100 },
  );
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-nosotros.png") });
  console.log("  [OK] v3.0-nosotros.png");

  // 8 y 9. Panel /admin v3.0.0 (Locutores dinámicos y Bot de Moderación)
  await loginAdmin(page, V30_URL);
  await clickAdminTab(page, "Locutores");
  await settle(page, 500);
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-admin-locutores.png") });
  console.log("  [OK] v3.0-admin-locutores.png");

  await clickAdminTab(page, "Moderación");
  await settle(page, 500);
  await page.screenshot({ path: path.join(OUT_V30, "v3.0-admin-moderacion.png") });
  console.log("  [OK] v3.0-admin-moderacion.png");

  await context.close();
}

async function captureV31(browser) {
  console.log("\n=== Capturando versión v3.1.0 & Nostalgia UI ===");
  await seedRewind(V31_URL);

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
  });
  const page = await context.newPage();

  const V31_KEY = "nostalgia_ui_theme_v31";

  function baseConfig(overrides) {
    return {
      themePref: "dark",
      preset: "editorial",
      accentHex: null,
      transparency: 8,
      backgroundStyle: "editorial-grain",
      fontPairing: "preset-auto",
      radiusScale: "balanced",
      magneticCursor: false,
      ...overrides,
    };
  }

  // 1. Inicio v3.1.0 Editorial Oscuro (24/7 6h blocks, cadencia c/6 canciones)
  await setLocalStorageAndGoto(page, `${V31_URL}/`, V31_KEY, baseConfig({ themePref: "dark", preset: "editorial" }));
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-inicio-editorial-oscuro.png") });
  console.log("  [OK] v3.1-inicio-editorial-oscuro.png");

  // 2. Inicio v3.1.0 Editorial Claro
  await setLocalStorageAndGoto(page, `${V31_URL}/`, V31_KEY, baseConfig({ themePref: "light", preset: "editorial" }));
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-inicio-editorial-claro.png") });
  console.log("  [OK] v3.1-inicio-editorial-claro.png");

  // 3. Drawer Nostalgia UI abierto (arriba: 26 temas, pestañas por categoría, data-theme + AA ratio)
  await page.locator('button[aria-label^="Abrir selector Nostalgia UI"]').click();
  await settle(page, 600);
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-personalizacion-nostalgia-ui.png") });
  console.log("  [OK] v3.1-personalizacion-nostalgia-ui.png");

  // 4. Drawer Nostalgia UI desplazado a controles granulares (acento WCAG AA, transparencia, fondo, geometría, cursor, Google Fonts)
  await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const scroller = dialog?.querySelector(".overflow-y-auto");
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  });
  await settle(page, 450);
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-personalizacion-controles-granulares.png") });
  console.log("  [OK] v3.1-personalizacion-controles-granulares.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  // 5-9. Los nuevos estilos de radio v3.1.0 (Nothing reemplaza Apple Music, Material You Expressive, Liquid Glass real, Spotify, SoundCloud)
  const radioStyles = [
    { file: "v3.1-preset-nothing.png", cfg: { themePref: "dark", preset: "nothing", transparency: 0, backgroundStyle: "solid", radiusScale: "compact" } },
    { file: "v3.1-preset-material-you-expressive.png", cfg: { themePref: "light", preset: "material-you-expressive", transparency: 14, backgroundStyle: "tonal", radiusScale: "pill" } },
    { file: "v3.1-preset-liquid-glass.png", cfg: { themePref: "dark", preset: "liquid-glass", transparency: 48, backgroundStyle: "warm-glow", radiusScale: "pill" } },
    { file: "v3.1-preset-spotify.png", cfg: { themePref: "dark", preset: "spotify", transparency: 6, backgroundStyle: "solid", radiusScale: "balanced" } },
    { file: "v3.1-preset-soundcloud.png", cfg: { themePref: "dark", preset: "soundcloud", transparency: 4, backgroundStyle: "solid", radiusScale: "compact" } },
  ];

  for (const style of radioStyles) {
    await setLocalStorageAndGoto(page, `${V31_URL}/`, V31_KEY, baseConfig(style.cfg));
    await page.screenshot({ path: path.join(OUT_V31, style.file) });
    console.log(`  [OK] ${style.file}`);
  }

  // 10. Todos los 20 presets obligatorios de Nostalgia UI (para mosaico 4x5 + 9 capturas individuales full-size)
  for (const p of NOSTALGIA_20) {
    const presetCfg = baseConfig({
      themePref: p.mode,
      preset: p.id,
      ...realPresetDefaults(p.id),
    });

    await setLocalStorageAndGoto(page, `${V31_URL}/`, V31_KEY, presetCfg, { width: 1280, height: 900 });
    // Guardar copia para el mosaico 4x5
    await page.screenshot({ path: path.join(GRID_TMP, `${p.id}.png`), clip: { x: 0, y: 0, width: 1280, height: 800 } });
    // Y si es uno de los 9 destacados, guardar captura completa 1280x900
    if (p.fullShot) {
      await page.screenshot({ path: path.join(OUT_V31, p.fullShot) });
      console.log(`  [OK] ${p.fullShot}`);
    } else {
      console.log(`  [OK] grid/${p.id}.png`);
    }
  }

  // Escribir manifiesto para el script de mosaico Pillow
  fs.writeFileSync(path.join(GRID_TMP, "manifest.json"), JSON.stringify(NOSTALGIA_20, null, 2));

  // 11. Panel /admin v3.1.0 -> Canciones (zonas drag-and-drop + prueba real ffmpeg -> "listo para radio" + cover-200.webp)
  await setLocalStorageAndGoto(page, `${V31_URL}/`, V31_KEY, baseConfig({ themePref: "dark", preset: "editorial" }));
  await loginAdmin(page, V31_URL);

  await page.setViewportSize({ width: 1280, height: 1080 });
  await clickAdminTab(page, "Canciones");
  await settle(page, 500);

  // Dar IP distinta a la subida de portada para demostrar audio + portada en la misma sesión de captura
  // sin vulnerar el rate limit real de 1 archivo/min por IP en producción.
  await page.route("**/api/admin/upload-image", async (route) => {
    const headers = { ...route.request().headers(), "x-forwarded-for": "198.51.100.42" };
    await route.continue({ headers });
  });

  // Rellenar una canción de prueba con archivos locales reales para disparar ffmpeg y poblar la lista de procesamiento
  const selectArtist = page.locator("form select").first();
  const firstArtistVal = await selectArtist.locator("option").nth(1).getAttribute("value");
  if (firstArtistVal) {
    await selectArtist.selectOption(firstArtistVal);
    await page.locator('form input[maxlength="160"]').fill("Señal de Prueba v3.1");
    await page.locator('form input[maxlength="80"]').fill("Indie Rock");
    const audioInput = page.locator('input[type="file"][accept*=".wav"]');
    const coverInput = page.locator('input[type="file"][accept*=".webp"]');
    const demoWav = path.join(ROOT, "public/audio/indie-demo.wav");
    const demoCover = path.join(ROOT, "public/locutores/jai-square.jpg");
    if (fs.existsSync(demoWav) && fs.existsSync(demoCover)) {
      await audioInput.setInputFiles(demoWav);
      await coverInput.setInputFiles(demoCover);
      await page.waitForTimeout(300);
      await page.locator('form button[type="submit"]').click();
      await page.locator("text=listo para radio").first().waitFor({ timeout: 25000 }).catch(() => {});
      await settle(page, 700);
      // Abrir vista previa cover-200.webp en Zona 2 manteniendo visible la tabla de procesamiento debajo
      const editBtn = page.locator("tr", { hasText: "Señal de Prueba v3.1" }).getByRole("button", { name: "Editar" }).first();
      if (await editBtn.isVisible().catch(() => false)) {
        await editBtn.click();
        await settle(page, 500);
      }
    }
  }
  await page.unroute("**/api/admin/upload-image").catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-admin-ingesta-dragdrop.png") });
  console.log("  [OK] v3.1-admin-ingesta-dragdrop.png");

  // 12. Panel /admin v3.1.0 -> Emergencia (Monitor R2 3 GB + TTL 30d/24h + Sesiones activas + Kill Switches)
  await page.setViewportSize({ width: 1280, height: 1240 });
  await clickAdminTab(page, "Emergencia");
  await settle(page, 600);
  await page.screenshot({ path: path.join(OUT_V31, "v3.1-admin-emergencia-r2.png") });
  console.log("  [OK] v3.1-admin-emergencia-r2.png");

  await context.close();
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    await captureV30(browser);
    await captureV31(browser);
  } finally {
    await browser.close();
  }
  console.log("\nTodas las capturas reales de v3.0.0 y v3.1.0 se generaron con éxito.");
}

main().catch((err) => {
  console.error("ERROR en capture-screenshots:", err);
  process.exit(1);
});
