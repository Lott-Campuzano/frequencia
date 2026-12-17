#!/usr/bin/env node
/**
 * Prueba de humo de la radio en Chromium real (Playwright).
 * Por que: ninguna prueba arrancaba el reproductor; un corte o error de audio llegaba a produccion.
 * Como: abre el sitio, pulsa "Reproducir radio", espera a que algun <audio> avance de verdad
 * (currentTime sube), fuerza la siguiente pista para provocar una transicion y revisa que el
 * audio siga avanzando sin errores de pagina ni de medios.
 * Cuando: CI (test-gate) contra `next start`. Variables: SMOKE_URL, PLAYWRIGHT_PATH.
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const URL_ = process.env.SMOKE_URL || "http://localhost:3031";

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error" && /media|audio|decode|NotSupported/i.test(m.text())) errors.push(`console: ${m.text()}`);
});

const progress = () =>
  page.evaluate(() => [...document.querySelectorAll("audio")].map((a) => ({ t: a.currentTime, paused: a.paused, err: a.error?.code ?? null, src: !!a.currentSrc })));

async function waitAdvance(label, ms = 25000) {
  const t0 = Date.now();
  const first = await progress();
  while (Date.now() - t0 < ms) {
    await page.waitForTimeout(1000);
    const now = await progress();
    if (now.some((a) => a.err)) throw new Error(`${label}: error de medios ${JSON.stringify(now)}`);
    if (now.some((a, i) => a.src && !a.paused && a.t > (first[i]?.t ?? 0) + 1)) return;
  }
  throw new Error(`${label}: el audio no avanzó en ${ms / 1000}s ${JSON.stringify(await progress())}`);
}

try {
  await page.goto(URL_, { waitUntil: "domcontentloaded" });
  const play = page.getByRole("button", { name: /Reproducir radio/i }).first();
  await play.waitFor({ timeout: 20000 });
  await play.click();
  await waitAdvance("arranque");
  console.log("  [PASS] La radio arranca y el audio avanza");

  const next = page.getByRole("button", { name: /siguiente|saltar/i }).first();
  if (await next.count()) {
    await next.click();
    await page.waitForTimeout(1500);
    await waitAdvance("tras transición");
    console.log("  [PASS] Tras forzar transición el audio sigue avanzando");
  } else {
    console.log("  [SKIP] No hay botón de siguiente en esta vista");
  }
  if (errors.length) throw new Error(errors.join(" | "));
  console.log("  [PASS] Sin errores de página ni de medios");
} catch (e) {
  console.error("  [FAIL]", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
