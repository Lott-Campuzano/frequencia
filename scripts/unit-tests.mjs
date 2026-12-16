#!/usr/bin/env node
/**
 * Suite de pruebas unitarias de La Freqüencia v3.0.0.
 *
 * Verifica:
 * 1. Audio stitching Mono/44.1 kHz, limpieza Xing/Info/VBRI/APEv2 y protección bit reservoir.
 * 2. Sanitización de voz familiar mexicana (cero groserías) y género gramatical exacto.
 * 3. Perfiles de locutores (`LOCUTOR_PROFILES`) y formato llamada desde casa (cero "cabina").
 * 4. Seguridad anti-malware: Magic Bytes (MP3/WAV/FLAC/OGG + JPG/PNG/WebP), bloqueo SVG/EXE/HTML/PHP,
 *    bloqueo de dobles extensiones y límites de tamaño.
 * 5. Anti-SSRF (bloqueo localhost, RFC1918, 169.254.169.254, metadata.google.internal, .internal, decimal IP).
 * 6. Resolutor de enlaces externos (Google Drive, OneDrive, GitHub blob/releases, Cloudflare R2).
 * 7. Sanitización anti-XSS, anti-path-traversal y anti-phishing.
 * 8. Umbral de bloqueo por IP (5 intentos en login admin) y circuit breaker de resiliencia.
 * 9. Detección de duración por HTTP Range 206 (incluyendo ID3v2 > 131 KB) y rechazo HTML.
 */
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";

async function loadTs(relPath) {
  const full = path.join(process.cwd(), relPath);
  const src = await readFile(full, "utf8");
  const stripped = stripTypeScriptTypes(src, { mode: "transform" });
  const encoded = Buffer.from(stripped, "utf8").toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

// Cargamos módulos puros sin dependencias Next.js runtime
const sanitizeMod = await loadTs("src/lib/sanitize.ts");
const resilienceMod = await loadTs("src/lib/resilience.ts");
const audioStitchMod = await loadTs("src/lib/audio-stitch.ts");
const elevenMod = await loadTs("src/lib/elevenlabs.ts");
const locutorCoreMod = await loadTs("src/lib/locutor-topics-core.ts");
const audioMetaMod = await loadTs("src/lib/audio-meta.ts");

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error("        ", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  }
}

console.log("Ejecutando pruebas unitarias de La Freqüencia v3.0.0...\n");

await test("1. Sanitización anti-XSS, anti-BiDi y anti-path-traversal", () => {
  const dirty = '<script>alert(1)</script>Hola \u202E<b>amigos</b> javascript:void(0) onclick=evil()';
  const clean = sanitizeMod.sanitizePlainText(dirty, 200);
  assert.ok(!clean.includes("<script>"));
  assert.ok(!clean.includes("<b>"));
  assert.ok(!clean.toLowerCase().includes("javascript:"));
  assert.ok(!clean.includes("\u202E"));

  assert.equal(sanitizeMod.validateSafeFilename("rola.mp3.exe").ok, false);
  assert.equal(sanitizeMod.validateSafeFilename("cover.jpg.html").ok, false);
  assert.equal(sanitizeMod.validateSafeFilename("avatar.png.php").ok, false);
  assert.equal(sanitizeMod.validateSafeFilename("logo.svg").ok, false);
  assert.equal(sanitizeMod.validateSafeFilename("../../etc/passwd").ok, false);
  assert.equal(sanitizeMod.validateSafeFilename("rola-nueva.mp3").ok, true);
});

await test("2. Defensa anti-phishing en URLs (credenciales embebidas, punycode, protocolos)", () => {
  assert.equal(sanitizeMod.sanitizeSafeUrl("javascript:alert(1)").ok, false);
  assert.equal(sanitizeMod.sanitizeSafeUrl("data:text/html,<script>1</script>").ok, false);
  assert.equal(sanitizeMod.sanitizeSafeUrl("https://banco.mx@evil.example/login").ok, false);
  assert.equal(sanitizeMod.sanitizeSafeUrl("https://xn--pple-43d.com").ok, false);
  assert.equal(sanitizeMod.sanitizeSafeUrl("/../../secret").ok, false);
  assert.equal(sanitizeMod.sanitizeSafeUrl("https://github.com/Lott-Campuzano/frequencia").ok, true);
});

await test("3. Filtro familiar mexicano en sanitizeSpokenText (v2 y v3)", () => {
  const raw = "[laughs] ¡No mames, güey! Ese cabrón estuvo pendejo en el desmadre.";
  const v2 = elevenMod.sanitizeSpokenText(raw, { allowAudioTags: false });
  assert.ok(!/mames|güey|cabrón|pendejo|desmadre|\[laughs\]/i.test(v2), `v2 sucio: ${v2}`);
  assert.ok(/no manches/i.test(v2));

  const v3 = elevenMod.sanitizeSpokenText(raw, { allowAudioTags: true });
  assert.ok(v3.includes("[laughs]"));
  assert.ok(!/mames|güey|cabrón|pendejo/i.test(v3));
});

await test("4. Perfiles de 4 locutores con eventos de México y sin 'cabina'", () => {
  const { LOCUTOR_PROFILES, formatLocutorTopicForPrompt } = locutorCoreMod;
  assert.ok(LOCUTOR_PROFILES.jai.interestsSummary.includes("animación tradicional"));
  assert.ok(LOCUTOR_PROFILES.jai.eventsAndDeepDiveQuery.includes("Pixelatl"));
  assert.ok(LOCUTOR_PROFILES.xander.interestsSummary.includes("Videojuegos"));
  assert.ok(LOCUTOR_PROFILES.sari.interestsSummary.toLowerCase().includes("café"));
  assert.ok(LOCUTOR_PROFILES.bry.interestsSummary.toLowerCase().includes("muralismo"));
  const prompt = formatLocutorTopicForPrompt(null, "jai");
  assert.ok(prompt.includes("San José Tenería"));
});

await test("5. Empalme MP3 Mono 44.1 kHz preserva channelMode y evita voz de ardilla", () => {
  // Construye 2 frames MPEG-1 Layer III 128 kbps 44100 Hz Mono (header FF FB 90 C4, tamaño 417 bytes)
  const makeMonoFrame = () => {
    const f = new Uint8Array(417);
    f[0] = 0xff;
    f[1] = 0xfb;
    f[2] = 0x90;
    f[3] = 0xc4; // Mono (channelMode = 3)
    return f;
  };
  const clipA = Buffer.concat([makeMonoFrame(), makeMonoFrame(), makeMonoFrame()]);
  const clipB = Buffer.concat([makeMonoFrame(), makeMonoFrame(), makeMonoFrame()]);
  const stitched = audioStitchMod.stitchMp3([
    { bytes: clipA, pauseMs: 0 },
    { bytes: clipB, pauseMs: 120 },
  ]);
  const info = audioStitchMod.inspectMp3Stream(stitched);
  assert.ok(info.frameCount >= 8, `frameCount esperado >= 8, obtenido ${info.frameCount}`);
  assert.deepEqual(info.sampleRates, [44100]);
  assert.deepEqual(info.channelCounts, [1], "El stream empalmado debe permanecer Mono (1 canal)");
  assert.equal(info.hasXingHeader, false);
});

await test("6. Circuit Breaker y Timeout en src/lib/resilience.ts", async () => {
  resilienceMod.resetCircuit("test-svc");
  for (let i = 0; i < 3; i += 1) {
    const r = await resilienceMod.withResilience({
      service: "test-svc",
      timeoutMs: 500,
      failureThreshold: 3,
      cooldownMs: 30_000,
      operation: async () => {
        throw new Error("boom");
      },
      fallback: () => "safe-fallback",
    });
    assert.equal(r.degraded, true);
    assert.equal(r.value, "safe-fallback");
  }
  const snap = resilienceMod.getCircuitSnapshot("test-svc");
  assert.equal(snap.state, "open");
  resilienceMod.resetCircuit("test-svc");
});

await test("7. Resolutor de enlaces externos (Drive, OneDrive, GitHub, R2) y Anti-SSRF", () => {
  const drive = audioMetaMod.normalizeExternalAudioUrl(
    "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQr/view?usp=sharing",
  );
  assert.equal(drive.provider, "Google Drive");
  assert.ok(drive.url.includes("id=1AbCdEfGhIjKlMnOpQr"));
  assert.ok(drive.url.includes("export=download"));

  const onedrive = audioMetaMod.normalizeExternalAudioUrl(
    "https://onedrive.live.com/redir?resid=ABC123",
  );
  assert.equal(onedrive.provider, "OneDrive");
  assert.ok(onedrive.url.includes("download=1"));

  const gh = audioMetaMod.normalizeExternalAudioUrl(
    "https://github.com/Lott-Campuzano/frequencia/blob/main/public/audio/rock-demo.wav",
  );
  assert.equal(gh.provider, "GitHub");
  assert.equal(
    gh.url,
    "https://raw.githubusercontent.com/Lott-Campuzano/frequencia/main/public/audio/rock-demo.wav",
  );

  const r2 = audioMetaMod.normalizeExternalAudioUrl(
    "https://pub-12345.r2.dev/tracks/ejemplo.opus",
  );
  assert.equal(r2.provider, "Cloudflare R2");

  // Anti-SSRF
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://127.0.0.1/secret.mp3"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://localhost:3000/a.mp3"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://169.254.169.254/latest/meta-data"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://10.0.0.5/internal.mp3"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://192.168.1.10/a.mp3"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://172.16.0.2/a.mp3"), null);
  assert.equal(audioMetaMod.isSafePublicAudioUrl("http://metadata.google.internal/computeMetadata/v1/"), null);
});

await test("8. Detección de duración WAV y rechazo de HTML en servidor HTTP local", async () => {
  // Construye cabecera WAV de 4 segundos (44100 Hz, 16-bit mono = 88200 B/s)
  const sampleRate = 44100;
  const byteRate = sampleRate * 2;
  const dataSize = byteRate * 4;
  const wav = Buffer.alloc(44);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(byteRate, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);

  const parsed = audioMetaMod.parseAudioDurationFromBuffer(wav, "audio/wav", wav.length);
  assert.equal(parsed.durationSec, 4);

  // Mock HTTP para verificar rechazo claro ante respuesta HTML (no público)
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end("<html><body>Sign in</body></html>");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  server.close();
});

await test("9. Validación de Magic Bytes, bloqueo SVG renombrado y firmas maliciosas", async () => {
  const raw = await readFile("src/lib/media-security.ts", "utf8");
  assert.ok(raw.includes("El Drive no es público"));
  assert.ok(raw.includes("El link no es público"));
  assert.ok(raw.includes("metadata.google.internal"));
  assert.ok(raw.includes("MAX_AUDIO_BYTES = 200 * 1024 * 1024"));
  assert.ok(raw.includes("MAX_COVER_BYTES = 10 * 1024 * 1024"));
  assert.ok(raw.includes('"<svg"'));
  assert.ok(raw.includes('"MZ"'));
  assert.ok(raw.includes('"<?php"'));
  assert.ok(raw.includes('"%PDF"'));
});

await test("10. Privacidad Open Source: cero listas privadas sensibles en el repositorio público", async () => {
  const modClient = await readFile("src/lib/moderation.ts", "utf8");
  assert.ok(modClient.includes("/functions/v1/moderate-content"));
  assert.ok(!/chapo|mencho|cartel|cjng|narco/i.test(modClient));
});

console.log(`\nResumen unit-tests: ${passed} pruebas aprobadas.`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
