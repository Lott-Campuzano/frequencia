#!/usr/bin/env node
/**
 * Pruebas unitarias sin dependencias externas (usa Node 22 nativo).
 *
 * Verifica:
 * - Horarios de los 4 locutores (Sari, Bry, Jai, Xander)
 * - Resolución de bloque y patrocinador al elegir manualmente un locutor
 * - Cola de reproducción: cadencia 3 canciones + 1 corte de voz, sin repetir artista
 * - Priorización de género del locutor elegido
 * - Que publicBlock no filtre prompts ni Voice IDs privados
 * - Rate limiter en memoria
 *
 * Uso:
 *   node scripts/unit-tests.mjs
 */

import { registerHooks } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL
    ) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      if (fs.existsSync(`${base}.ts`)) {
        return { url: pathToFileURL(`${base}.ts`).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`  [OK] ${name}`);
  passed += 1;
}

const radio = await import("../src/lib/radio.ts");
const hostTopics = await import("../src/lib/host-topics-core.ts");
const { SEED_HOSTS, SEED_SONGS, SEED_ARTISTS, SEED_SPONSORS } = await import("../src/lib/seed.ts");
const { rateLimit } = await import("../src/lib/rate-limit.ts");

const songs = SEED_SONGS.map((s) => ({
  ...s,
  artist: SEED_ARTISTS.find((a) => a.id === s.artist_id) ?? null,
}));

console.log("\nEjecutando pruebas unitarias de La Freqüencia...\n");

await test("Horarios asignan al locutor correcto", () => {
  assert(radio.hostIdForHour(8) === "sari", "08:00 debe ser sari");
  assert(radio.hostIdForHour(11) === "sari", "11:00 debe ser sari");
  assert(radio.hostIdForHour(12) === "bry", "12:00 debe ser bry");
  assert(radio.hostIdForHour(16) === "jai", "16:00 debe ser jai");
  assert(radio.hostIdForHour(20) === "xander", "20:00 debe ser xander");
  assert(radio.hostIdForHour(3) === "xander", "03:00 debe ser xander");
});

await test("resolveBlockForHost devuelve horario (sin nombre de bloque) y patrocinador del locutor elegido", () => {
  const sariBlock = radio.resolveBlockForHost(SEED_HOSTS, "sari");
  assert(sariBlock.label === "08:00 – 12:00", `horario inesperado: ${sariBlock.label}`);
  assert(
    radio.activeSponsor(SEED_SPONSORS, sariBlock)?.name === "Panadería La Espiga",
    "patrocinador de mañana incorrecto",
  );

  const jaiBlock = radio.resolveBlockForHost(SEED_HOSTS, "jai");
  assert(jaiBlock.label === "16:00 – 20:00", `horario inesperado: ${jaiBlock.label}`);
  assert(
    radio.activeSponsor(SEED_SPONSORS, jaiBlock)?.name === "Taller El Pistón",
    "patrocinador de atardecer incorrecto",
  );
});

await test("buildQueue mantiene cadencia 3 canciones + 1 voz sin repetir artista en el bloque", () => {
  const jaiBlock = radio.resolveBlockForHost(SEED_HOSTS, "jai");
  const queue = radio.buildQueue(songs, "jai", 3, 42, jaiBlock.host.genre_focus);
  assert(queue.length === 12, `se esperaban 12 elementos, salieron ${queue.length}`);

  for (let b = 0; b < 3; b += 1) {
    const slice = queue.slice(b * 4, b * 4 + 4);
    assert(slice[0].type === "song", "pos 0 debe ser canción");
    assert(slice[1].type === "song", "pos 1 debe ser canción");
    assert(slice[2].type === "song", "pos 2 debe ser canción");
    assert(slice[3].type === "voice", "pos 3 debe ser voz");
    const artistIds = new Set([
      slice[0].song.artist_id,
      slice[1].song.artist_id,
      slice[2].song.artist_id,
    ]);
    assert(artistIds.size === 3, `artista repetido en bloque ${b}`);
  }

  assert(
    queue[0].song.genre.toLowerCase().includes("rock"),
    `se esperaba prioridad de Rock para Jai, salió ${queue[0].song.genre}`,
  );
});

await test("publicBlock no expone prompts internos ni elevenlabs_voice_id", () => {
  const block = radio.resolveBlockForHost(SEED_HOSTS, "xander");
  const pub = radio.publicBlock(block);
  assert(!("personality_prompt" in pub.host), "se filtró personality_prompt");
  assert(!("elevenlabs_voice_id" in pub.host), "se filtró elevenlabs_voice_id");
  assert("photo_url" in pub.host, "falta photo_url en publicBlock");
});

await test("rateLimit bloquea al superar el límite permitido", () => {
  const key = `unit-test-${Date.now()}`;
  assert(rateLimit(key, 2, 10_000).ok === true, "1er intento debe pasar");
  assert(rateLimit(key, 2, 10_000).ok === true, "2do intento debe pasar");
  assert(rateLimit(key, 2, 10_000).ok === false, "3er intento debe bloquearse");
});

await test("HOST_PROFILES define origen, intereses de bocetos y rotación sin repetir para los 4 locutores", () => {
  assert(hostTopics.HOST_PROFILES.xander.hometown.includes("San José Chalmita"), "origen xander");
  assert(hostTopics.HOST_PROFILES.xander.interestsSummary.includes("Arch Linux"), "boceto xander");
  assert(hostTopics.HOST_PROFILES.xander.fandomWikis.length > 0, "fandom xander");

  assert(hostTopics.HOST_PROFILES.sari.hometown.includes("Ixtapita"), "origen sari");
  assert(hostTopics.HOST_PROFILES.sari.interestsSummary.includes("deportes de contacto"), "boceto sari");
  assert(hostTopics.HOST_PROFILES.sari.enableJikanAnime === true, "sari otaku jikan");

  assert(hostTopics.HOST_PROFILES.jai.hometown.includes("San José Tenería"), "origen jai");
  assert(hostTopics.HOST_PROFILES.jai.interestsSummary.includes("animación tradicional"), "boceto jai");
  assert(hostTopics.HOST_PROFILES.jai.enableJikanAnime === true, "jai anime jikan");

  assert(hostTopics.HOST_PROFILES.bry.hometown.includes("Zacanguillo"), "origen bry");
  assert(hostTopics.HOST_PROFILES.bry.interestsSummary.includes("Pop!_OS"), "boceto bry");
  assert(hostTopics.HOST_PROFILES.bry.enableINaturalistEdomex === true, "bry inaturalist");

  const pool = [
    ...hostTopics.seedTopicsForHost("jai"),
    {
      id: "live-anime-1",
      host_id: "jai",
      category: "interest",
      source: "jikan_mal",
      title_key: "anime en emision kaiju",
      title: "Anime en emisión: Kaiju No. 8",
      summary: "Serie en emisión esta temporada.",
      url: null,
      fetched_at: new Date().toISOString(),
      used_count: 0,
      last_used_at: null,
    },
  ];
  const first = hostTopics.selectLeastUsedTopic(pool, "jai");
  assert(first?.id === "live-anime-1", "debe priorizar tema fresco interest sin usar");
  first.used_count = 1;
  first.last_used_at = new Date().toISOString();
  const second = hostTopics.selectLeastUsedTopic(pool, "jai");
  assert(second && second.id !== first.id, "no debe repetir el mismo tema consecutivo");

  const jaiBlock = radio.resolveBlockForHost(SEED_HOSTS, "jai");
  const prompt = radio.buildSegmentPrompt({
    host: jaiBlock.host,
    context: null,
    previousSong: songs[0],
    nextSong: songs[1],
    sponsor: null,
    block: jaiBlock,
    hostTopicPrompt: hostTopics.formatHostTopicForPrompt(first, "jai"),
  });
  assert(prompt.includes("San José Tenería"), "el prompt debe incluir el origen del locutor");
  assert(prompt.includes("Kaiju No. 8"), "el prompt debe incluir el tema real verificado");
});

await test("ElevenLabs client reintenta ante HTTP 429, extrae errores 402 y stitchMp3 empalma frames", async () => {
  const http = await import("node:http");
  const { requestElevenLabsMp3 } = await import("../src/lib/elevenlabs.ts");
  const { stitchMp3, mp3DurationSec } = await import("../src/lib/audio-stitch.ts");

  // Construye 4 frames MPEG-1 Layer III 128kbps 44.1kHz válidos (417 bytes c/u = 1668 bytes).
  function fakeMp3(frames = 4) {
    const frameLen = 417;
    const out = new Uint8Array(frames * frameLen);
    for (let i = 0; i < frames; i += 1) {
      const o = i * frameLen;
      out[o] = 0xff;
      out[o + 1] = 0xfb; // MPEG1 Layer III, no CRC
      out[o + 2] = 0x90; // 128 kbps, 44.1 kHz, no padding
      out[o + 3] = 0x40;
    }
    return out;
  }

  let calls = 0;
  const server = http.createServer((req, res) => {
    calls += 1;
    if (req.url?.includes("VOICE_402")) {
      res.writeHead(402, { "content-type": "application/json" });
      res.end(JSON.stringify({ detail: { status: "payment_required", message: "Free users cannot use library voices via API" } }));
      return;
    }
    if (calls === 1) {
      res.writeHead(429, { "content-type": "application/json" });
      res.end(JSON.stringify({ detail: { message: "Too many concurrent requests" } }));
      return;
    }
    res.writeHead(200, { "content-type": "audio/mpeg" });
    res.end(Buffer.from(fakeMp3(6)));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Prueba reintento automático tras HTTP 429
    const ok = await requestElevenLabsMp3({
      apiKey: "  sk_test_key  ",
      voiceId: "y2ijeTfmnXjzheHO6zeN",
      text: "Prueba al aire.",
      stability: 0.6,
      style: 0.4,
      baseUrl,
      retryDelayMs: 40,
    });
    assert(ok.bytes && ok.bytes.byteLength >= 2000, `se esperaba MP3 tras reintento 429: ${ok.error}`);
    assert(calls === 2, `se esperaban 2 intentos (429 + 200), hubo ${calls}`);

    // 2. Prueba extracción de mensaje exacto ante HTTP 402
    const err402 = await requestElevenLabsMp3({
      apiKey: "sk_test_key",
      voiceId: "VOICE_402",
      text: "Prueba.",
      stability: 0.5,
      style: 0.3,
      baseUrl,
      retryDelayMs: 20,
    });
    assert(!err402.bytes && err402.error?.includes("library voices"), `error 402 inesperado: ${err402.error}`);

    // 3. Prueba empalme de 2 clips MP3 con pausa positiva y solape negativo
    const stitched = stitchMp3([
      { bytes: ok.bytes, pauseMs: 0 },
      { bytes: fakeMp3(5), pauseMs: 120 },
      { bytes: fakeMp3(5), pauseMs: -50 },
    ]);
    assert(stitched.byteLength > ok.bytes.byteLength, "stitchMp3 debe unir los clips");
    assert(mp3DurationSec(stitched) > 0.25, `duración MP3 inesperada: ${mp3DurationSec(stitched)}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

await test("dialogueLocutors prioriza Voice IDs reales de Supabase sobre placeholders en env", async () => {
  const { dialogueLocutors } = await import("../src/lib/locutors.ts");
  const prev1 = process.env.VOICE_ID_LOCUTOR_1;
  const prev2 = process.env.VOICE_ID_LOCUTOR_2;
  try {
    process.env.VOICE_ID_LOCUTOR_1 = "REEMPLAZAR_CON_VOICE_ID_DE_XANDER";
    process.env.VOICE_ID_LOCUTOR_2 = "ENV_FALLBACK_REAL_123";
    const resolved = dialogueLocutors([
      {
        id: "xander",
        name: "Xander",
        genre_focus: "EDM",
        personality_prompt: "x",
        elevenlabs_voice_id: "DztwMme0Y3ValLL6YsYN",
        voice_settings: { stability: 0.52, style_exaggeration: 0.14 },
        catchphrase: "¡Órale!",
        block_hours: "20:00 - 00:00",
      },
      {
        id: "sari",
        name: "Sari",
        genre_focus: "Folk",
        personality_prompt: "s",
        elevenlabs_voice_id: "REEMPLAZAR_CON_VOICE_ID_DE_SARI",
        voice_settings: { stability: 0.75, style_exaggeration: 0.2 },
        catchphrase: "a ver",
        block_hours: "08:00 - 12:00",
      },
    ]);
    const xander = resolved.find((l) => l.id === "locutor_1");
    const sari = resolved.find((l) => l.id === "locutor_2");
    assert(xander?.voiceId === "DztwMme0Y3ValLL6YsYN" && xander.voiceConfigured, "Xander debe usar el Voice ID real de Supabase");
    assert(sari?.voiceId === "ENV_FALLBACK_REAL_123" && sari.voiceConfigured, "Sari debe caer al Voice ID real de env si DB tiene placeholder");
  } finally {
    if (prev1 === undefined) delete process.env.VOICE_ID_LOCUTOR_1;
    else process.env.VOICE_ID_LOCUTOR_1 = prev1;
    if (prev2 === undefined) delete process.env.VOICE_ID_LOCUTOR_2;
    else process.env.VOICE_ID_LOCUTOR_2 = prev2;
  }
});

await test("audio-meta normaliza enlaces de Google Drive, Dropbox, OneDrive, GitHub y R2 con protección SSRF", async () => {
  const {
    normalizeExternalAudioUrl,
    isSafePublicAudioUrl,
    shouldPreferAudioProxy,
  } = await import("../src/lib/audio-meta.ts");

  const drive = normalizeExternalAudioUrl(
    "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing",
  );
  assert(
    drive.url === "https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOpQrStUv&export=download&confirm=t",
    `Drive URL inesperada: ${drive.url}`,
  );
  assert(drive.provider === "Google Drive" && drive.requiresProxy, "Drive debe requerir proxy");

  const dropbox = normalizeExternalAudioUrl(
    "https://www.dropbox.com/scl/fi/xyz123/mi-rola.mp3?rlkey=secret123&dl=0",
  );
  assert(
    dropbox.url.includes("raw=1") && dropbox.url.includes("rlkey=secret123") && !dropbox.url.includes("dl=0"),
    `Dropbox URL inesperada: ${dropbox.url}`,
  );
  assert(shouldPreferAudioProxy(dropbox.url), "Dropbox debe preferir proxy");

  const gh = normalizeExternalAudioUrl("https://github.com/Lott-Campuzano/frequencia/blob/main/public/audio/a.mp3");
  assert(
    gh.url === "https://raw.githubusercontent.com/Lott-Campuzano/frequencia/main/public/audio/a.mp3",
    `GitHub URL inesperada: ${gh.url}`,
  );

  const r2 = normalizeExternalAudioUrl("https://pub-4b4f9ab88eb5493c98d0a77167445f57.r2.dev/sentirse%20vivo.mp3");
  assert(r2.provider === "Cloudflare R2" && !r2.changed, "R2 debe conservar URL exacta");

  assert(isSafePublicAudioUrl("https://pub-4b4f9ab88eb5493c98d0a77167445f57.r2.dev/a.mp3") !== null, "R2 es pública");
  assert(isSafePublicAudioUrl("http://127.0.0.1:8080/a.mp3") === null, "Debe bloquear loopback");
  assert(isSafePublicAudioUrl("http://169.254.169.254/latest/meta-data") === null, "Debe bloquear metadata IP");
  assert(isSafePublicAudioUrl("http://192.168.1.50/a.mp3") === null, "Debe bloquear LAN privada");
});

await test("audio-meta detecta duración real de MP3 CBR/VBR, WAV, FLAC, M4A, OGG y vía HTTP Range (incl. ID3v2 grande)", async () => {
  const http = await import("node:http");
  const { parseAudioDurationFromBuffer, probeRemoteAudio } = await import("../src/lib/audio-meta.ts");

  // 1) WAV de 125 segundos (byteRate = 176400)
  const wav = new Uint8Array(64);
  const wv = new DataView(wav.buffer);
  wav.set(Buffer.from("RIFF"), 0);
  wv.setUint32(4, 36 + 176400 * 125, true);
  wav.set(Buffer.from("WAVEfmt "), 8);
  wv.setUint32(16, 16, true);
  wv.setUint16(20, 1, true);
  wv.setUint16(22, 2, true);
  wv.setUint32(24, 44100, true);
  wv.setUint32(28, 176400, true);
  wv.setUint16(32, 4, true);
  wv.setUint16(34, 16, true);
  wav.set(Buffer.from("data"), 36);
  wv.setUint32(40, 176400 * 125, true);
  const wavMeta = parseAudioDurationFromBuffer(wav);
  assert(wavMeta && Math.round(wavMeta.durationSec) === 125, `WAV esperado 125s, dio ${wavMeta?.durationSec}`);

  // 2) FLAC de 187 segundos @ 44100 Hz
  const flac = new Uint8Array(48);
  flac.set(Buffer.from("fLaC"), 0);
  flac[4] = 0x80; // last block + STREAMINFO (0)
  flac[7] = 34; // length 34
  const sr = 44100;
  const totalSamples = sr * 187;
  flac[18] = (sr >> 12) & 0xff;
  flac[19] = (sr >> 4) & 0xff;
  flac[20] = (sr & 0x0f) << 4;
  flac[21] = Math.floor(totalSamples / 4294967296) & 0x0f;
  new DataView(flac.buffer).setUint32(22, totalSamples >>> 0, false);
  const flacMeta = parseAudioDurationFromBuffer(flac);
  assert(flacMeta && Math.round(flacMeta.durationSec) === 187, `FLAC esperado 187s, dio ${flacMeta?.durationSec}`);

  // 3) M4A/MP4 con moov -> mvhd v0 de 213 segundos
  const mp4 = new Uint8Array(64);
  const mv = new DataView(mp4.buffer);
  mv.setUint32(0, 16, false);
  mp4.set(Buffer.from("ftypM4A "), 4);
  mv.setUint32(16, 40, false);
  mp4.set(Buffer.from("moov"), 20);
  mv.setUint32(24, 32, false);
  mp4.set(Buffer.from("mvhd"), 28);
  mp4[32] = 0; // version 0
  mv.setUint32(44, 1000, false); // timescale
  mv.setUint32(48, 213000, false); // duration = 213s
  const mp4Meta = parseAudioDurationFromBuffer(mp4);
  assert(mp4Meta && Math.round(mp4Meta.durationSec) === 213, `M4A esperado 213s, dio ${mp4Meta?.durationSec}`);

  // 4) OGG/Opus de 95 segundos (48000 Hz)
  const oggHead = new Uint8Array(64);
  oggHead.set(Buffer.from("OggS"), 0);
  oggHead.set(Buffer.from("OpusHead"), 28);
  const oggTail = new Uint8Array(48);
  oggTail.set(Buffer.from("OggS"), 10);
  const granule = 48000 * 95;
  new DataView(oggTail.buffer).setUint32(16, granule >>> 0, true);
  new DataView(oggTail.buffer).setUint32(20, Math.floor(granule / 4294967296), true);
  const oggMeta = parseAudioDurationFromBuffer(oggHead, { tail: oggTail });
  assert(oggMeta && Math.round(oggMeta.durationSec) === 95, `OGG esperado 95s, dio ${oggMeta?.durationSec}`);

  // 5) MP3 VBR con cabecera Xing (7650 frames @ 44.1kHz = ~200s)
  const xingBuf = new Uint8Array(417 * 3);
  for (let i = 0; i < 3; i += 1) {
    const o = i * 417;
    xingBuf[o] = 0xff;
    xingBuf[o + 1] = 0xfb;
    xingBuf[o + 2] = 0x90; // 128 kbps 44.1kHz
    xingBuf[o + 3] = 0x00; // stereo (sideInfo = 32)
  }
  xingBuf.set(Buffer.from("Xing"), 36);
  new DataView(xingBuf.buffer).setUint32(40, 1, false); // frames flag
  new DataView(xingBuf.buffer).setUint32(44, 7650, false);
  const xingMeta = parseAudioDurationFromBuffer(xingBuf, { totalBytes: 3_000_000 });
  assert(xingMeta && Math.round(xingMeta.durationSec) === 200, `MP3 Xing esperado 200s, dio ${xingMeta?.durationSec}`);

  // 6) Servidor HTTP Range mock: MP3 CBR 128kbps con carátula ID3v2 gigante (160 KB) + 215s de audio
  const id3Payload = 160_000;
  const id3Total = 10 + id3Payload;
  const audioSize = 16000 * 215; // 128kbps = 16000 bytes/s -> 215 segundos
  const totalFileSize = id3Total + audioSize;

  const id3Header = new Uint8Array(10);
  id3Header.set(Buffer.from("ID3"), 0);
  id3Header[3] = 3;
  id3Header[6] = (id3Payload >> 21) & 0x7f;
  id3Header[7] = (id3Payload >> 14) & 0x7f;
  id3Header[8] = (id3Payload >> 7) & 0x7f;
  id3Header[9] = id3Payload & 0x7f;

  const sampleFrames = new Uint8Array(417 * 12);
  for (let i = 0; i < 12; i += 1) {
    const o = i * 417;
    sampleFrames[o] = 0xff;
    sampleFrames[o + 1] = 0xfb;
    sampleFrames[o + 2] = 0x90; // 128 kbps 44.1kHz
    sampleFrames[o + 3] = 0x40;
  }

  const server = http.createServer((req, res) => {
    if (req.url === "/private-drive") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><body>Sign in to Google Drive</body></html>");
      return;
    }
    const range = req.headers.range ?? "bytes=0-131071";
    const m = range.match(/bytes=(\d+)-(\d+)/);
    const start = m ? Number(m[1]) : 0;
    const end = Math.min(totalFileSize - 1, m ? Number(m[2]) : 131071);
    const len = end - start + 1;
    const chunk = new Uint8Array(len);
    if (start === 0) {
      chunk.set(id3Header, 0);
    } else if (start === id3Total) {
      chunk.set(sampleFrames.subarray(0, Math.min(len, sampleFrames.length)), 0);
    }
    res.writeHead(206, {
      "content-type": "audio/mpeg",
      "content-range": `bytes ${start}-${end}/${totalFileSize}`,
      "content-length": String(len),
      "accept-ranges": "bytes",
    });
    res.end(Buffer.from(chunk));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    const probed = await probeRemoteAudio(`http://127.0.0.1:${port}/song.mp3`, { allowPrivate: true });
    assert(probed.ok, `probeRemoteAudio falló: ${probed.error}`);
    assert(
      probed.durationSec && Math.abs(probed.durationSec - 215) <= 1,
      `Duración Range+ID3v2 esperada ~215s, dio ${probed.durationSec}`,
    );

    const htmlErr = await probeRemoteAudio(`http://127.0.0.1:${port}/private-drive`, { allowPrivate: true });
    assert(!htmlErr.ok && htmlErr.error?.includes("HTML"), `Debe rechazar HTML: ${htmlErr.error}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

await test("sanitizeSpokenText limpia risas robóticas, soporta audio tags en v3 y ElevenLabs envía parámetros correctos", async () => {
  const http = await import("node:http");
  const { sanitizeSpokenText, requestElevenLabsMp3, modelSupportsAudioTags } = await import(
    "../src/lib/elevenlabs.ts"
  );
  const { dialogueLocutors } = await import("../src/lib/locutors.ts");

  assert(!modelSupportsAudioTags("eleven_multilingual_v2"), "v2 no usa audio tags");
  assert(modelSupportsAudioTags("eleven_v3"), "v3 sí soporta audio tags");

  const cleanedV2 = sanitizeSpokenText(
    "[scoffs] Pfff, jajaja *cof* nmms [se ríe] ese cabrón qué buena rola, güey, qué pendejo desmadre, mmmjum!",
    { allowAudioTags: false },
  );
  assert(
    !/jajaja|pfff|cof|mmmjum|nmms|no mames|güey|wey|cabr[oó]n|pendej|desmadre|se ríe|\[scoffs\]/i.test(
      cleanedV2,
    ),
    `No limpió groserías o muletillas en v2: ${cleanedV2}`,
  );
  assert(
    cleanedV2.includes("no manches") &&
      cleanedV2.includes("compa") &&
      cleanedV2.includes("despistado") &&
      cleanedV2.includes("relajo") &&
      cleanedV2.includes("Ash"),
    `Texto familiar v2 inesperado: ${cleanedV2}`,
  );

  const cleanedV3 = sanitizeSpokenText(
    "[scoffs] ¡Ora! [chuckles] Qué cabrona, güey [tag_inventado] jajaja",
    { allowAudioTags: true },
  );
  assert(
    cleanedV3.includes("[scoffs]") &&
      cleanedV3.includes("[chuckles]") &&
      cleanedV3.includes("bárbara") &&
      cleanedV3.includes("compa") &&
      !cleanedV3.includes("[tag_inventado]") &&
      !/jajaja|cabrona|güey/i.test(cleanedV3),
    `Texto familiar v3 inesperado: ${cleanedV3}`,
  );

  const resolved = dialogueLocutors([
    {
      id: "xander",
      name: "Xander",
      genre_focus: "EDM",
      personality_prompt: "Personalidad editada desde el panel admin para sonar relajado.",
      elevenlabs_voice_id: "DztwMme0Y3ValLL6YsYN",
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.8,
        style_exaggeration: 0.12,
        speed: 1.0,
        use_speaker_boost: false,
      },
      catchphrase: "¡Órale!",
      block_hours: "20:00 - 00:00",
    },
  ]);
  const xander = resolved.find((l) => l.id === "locutor_1");
  const sari = resolved.find((l) => l.id === "locutor_2");
  const jai = resolved.find((l) => l.id === "locutor_3");
  const bry = resolved.find((l) => l.id === "locutor_4");
  assert(
    xander?.gender === "hombre" &&
      sari?.gender === "mujer" &&
      jai?.gender === "hombre" &&
      bry?.gender === "hombre",
    "Género de locutores incorrecto (Sari debe ser mujer, Xander/Jai/Bry hombres)",
  );
  assert(
    xander?.speed === 1.0 &&
      xander.similarityBoost === 0.8 &&
      xander.useSpeakerBoost === false &&
      xander.personality.includes("panel admin"),
    `dialogueLocutors no propagó voice_settings/personalidad: ${JSON.stringify(xander)}`,
  );

  const { buildDialogueSystemPrompt, buildDialogueUserPrompt, demoDialogue } = await import(
    "../src/lib/dialogue-prompt.ts"
  );
  const sysV2 = buildDialogueSystemPrompt(false);
  const sysV3 = buildDialogueSystemPrompt(true);
  assert(
    sysV2.includes("GÉNERO GRAMATICAL") &&
      sysV2.includes("PROHIBIDO sonar a streamer") &&
      sysV2.includes("¡Changos!") &&
      sysV2.includes("EXPANDIR NOTICIAS") &&
      sysV2.includes("punto de vista personal") &&
      sysV3.includes("[scoffs]") &&
      sysV3.includes("[chuckles]"),
    "System prompts deben incluir tono familiar, género, expansión de noticias y soporte v3",
  );
  const samplePromptInput = {
    mode: "rutina_libre",
    locutors: [xander, sari],
    incoming: null,
    outgoing: null,
    nextSong: {
      id: "s1",
      artist_id: "a1",
      title: "Saturno",
      file_url: "/a.mp3",
      duration_sec: 180,
      plays_count: 1,
      genre: "Alternativo",
      created_at: "",
      artist: {
        id: "a1",
        name: "oyexino",
        city: "Toluca",
        state: "Edomex",
        genre: "Alternativo",
        bio_short: "Bio real.",
        instagram: null,
        is_active: true,
        created_at: "",
      },
    },
    previousSong: {
      id: "s2",
      artist_id: "a1",
      title: "Infancia",
      file_url: "/b.mp3",
      duration_sec: 180,
      plays_count: 1,
      genre: "Alternativo",
      created_at: "",
      artist: null,
    },
    context: null,
    sponsor: null,
    block: {
      key: "noche",
      label: "20:00 – 08:00",
      starts: "20:00",
      ends: "08:00",
      host: {
        id: "xander",
        name: "Xander",
        genre_focus: "EDM",
        personality_prompt: "x",
        elevenlabs_voice_id: "v",
        voice_settings: { stability: 0.52, style_exaggeration: 0.14 },
        catchphrase: "¡Órale!",
        block_hours: "20:00 - 00:00",
      },
    },
  };
  const samplePrompt = buildDialogueUserPrompt(samplePromptInput);
  assert(
    samplePrompt.includes("Sari (MUJER — usar SIEMPRE femenino") &&
      samplePrompt.includes("CERO insultos"),
    "El prompt debe marcar a Sari en femenino y exigir tono familiar sin insultos",
  );
  const demoOut = demoDialogue(samplePromptInput);
  const demoJoined = demoOut.turnos.map((t) => t.texto_tts).join(" ");
  assert(
    !/güey|wey|cabr[oó]n|pendej|no mames|desmadre/i.test(demoJoined),
    `El guion demo debe ser 100% familiar: ${demoJoined}`,
  );
  // Verifica además las nuevas búsquedas de eventos en México y guías de opinión por locutor.
  assert(
    hostTopics.HOST_PROFILES.jai.eventsAndDeepDiveQuery.includes("Pixelatl") &&
      hostTopics.HOST_PROFILES.xander.interestsSummary.includes("Videojuegos") &&
      hostTopics.HOST_PROFILES.xander.interestNewsQuery.includes("programación") &&
      hostTopics.HOST_PROFILES.sari.passionAngle.includes("café mexicano") &&
      hostTopics.HOST_PROFILES.bry.eventsAndDeepDiveQuery.includes("muralismo"),
    "Los 4 locutores deben tener temas ampliados, eventos en México y passionAngle",
  );

  const receivedBodies = [];
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      receivedBodies.push(JSON.parse(raw));
      res.writeHead(200, { "content-type": "audio/mpeg" });
      res.end(Buffer.alloc(1200, 0xff));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    const outV2 = await requestElevenLabsMp3({
      apiKey: "sk_test",
      voiceId: "DztwMme0Y3ValLL6YsYN",
      text: "¡Órale, qué buena rola acaba de sonar, compa!",
      stability: 0.55,
      similarityBoost: 0.8,
      style: 0.12,
      speed: 1.0,
      useSpeakerBoost: false,
      previousText: "Oye, ¿qué sigue en la lista?",
      nextText: "Ahorita ponemos una de oyexino.",
      modelId: "eleven_multilingual_v2",
      baseUrl: `http://127.0.0.1:${port}`,
    });
    const outV3 = await requestElevenLabsMp3({
      apiKey: "sk_test",
      voiceId: "DztwMme0Y3ValLL6YsYN",
      text: "[scoffs] ¡Ora! ¡Changos, qué despistado, compa!",
      stability: 0.58,
      similarityBoost: 0.78,
      style: 0.12,
      speed: 1.0,
      useSpeakerBoost: true,
      previousText: "Oye, ¿qué sigue en la lista?",
      nextText: "Ahorita ponemos una de oyexino.",
      modelId: "eleven_v3",
      baseUrl: `http://127.0.0.1:${port}`,
    });
    assert(outV2.bytes && outV3.bytes && receivedBodies.length === 2, "Debe recibir ambos payloads");
    const [b2, b3] = receivedBodies;
    assert(
      b2.voice_settings.speed === 1.0 &&
        b2.voice_settings.similarity_boost === 0.8 &&
        b2.voice_settings.use_speaker_boost === false &&
        b2.previous_text.includes("qué sigue") &&
        b2.next_text.includes("oyexino"),
      `Payload v2 inesperado: ${JSON.stringify(b2)}`,
    );
    assert(
      b3.model_id === "eleven_v3" &&
        b3.voice_settings.stability === 0.5 &&
        b3.voice_settings.style === undefined &&
        b3.voice_settings.speed === undefined &&
        b3.previous_text === undefined &&
        b3.next_text === undefined,
      `Payload v3 debe ajustar stability discreta y omitir style/speed/request-stitching: ${JSON.stringify(b3)}`,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

await test("stitchMp3 preserva canal Mono (sin voz de ardilla), elimina cabeceras Xing/Info, ignora falsos syncs y protege bit reservoir", async () => {
  const {
    stitchMp3,
    inspectMp3Stream,
    mp3DurationSec,
    trimStartMs,
    parseMp3Frame,
    isXingOrVbriFrame,
  } = await import("../src/lib/audio-stitch.ts");

  /** Crea un clip MP3 realista con encabezado MPEG-1 Layer III (Mono 0xC4 como ElevenLabs por defecto). */
  function buildClip({
    frames = 6,
    byte1 = 0xfb,
    byte2 = 0x90, // 128 kbps, 44.1 kHz
    byte3 = 0xc4, // Mono (1 canal, original=1)
    withXing = false,
    withLeadingJunk = false,
    mainDataBeginAfterFirst = 0,
  } = {}) {
    const parts = [];
    if (withLeadingJunk) {
      // Simula basura inicial con un falso sync MPEG-2.5 11025 Hz que antes engañaba al parser.
      parts.push(new Uint8Array([0x00, 0xff, 0xe2, 0x10, 0x00, 0xaa, 0xbb]));
    }
    if (withXing) {
      // Frame LAME Info/Xing a 32 kbps Mono (104 bytes) como suele emitirse en el frame 0.
      const xing = new Uint8Array(104);
      xing[0] = 0xff;
      xing[1] = 0xfb;
      xing[2] = 0x10; // 32 kbps, 44.1 kHz
      xing[3] = byte3;
      const sideInfo = (byte3 >> 6) === 3 ? 17 : 32;
      xing.set([0x49, 0x6e, 0x66, 0x6f], 4 + sideInfo); // "Info"
      parts.push(xing);
    }
    const sampleHeader = new Uint8Array([0xff, byte1, byte2, byte3]);
    const info = parseMp3Frame(sampleHeader, 0);
    assert(info, "Header sintético debe parsearse");
    const audio = new Uint8Array(frames * info.length);
    for (let i = 0; i < frames; i += 1) {
      const o = i * info.length;
      audio[o] = 0xff;
      audio[o + 1] = byte1;
      audio[o + 2] = byte2;
      audio[o + 3] = byte3;
      if (i > 0 && mainDataBeginAfterFirst > 0) {
        // Escribe main_data_begin de 9 bits en side_info (MPEG-1) para simular bit reservoir activo.
        audio[o + 4] = (mainDataBeginAfterFirst >> 1) & 0xff;
        audio[o + 5] = (mainDataBeginAfterFirst & 0x01) << 7;
      }
    }
    parts.push(audio);
    const total = parts.reduce((acc, p) => acc + p.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  // 1. Clips Mono (0xC4, como ElevenLabs mp3_44100_128) con Xing, basura y pausas +/-.
  const clipA = buildClip({ frames: 6, withXing: true, withLeadingJunk: true });
  const clipB = buildClip({ frames: 6, withXing: true, mainDataBeginAfterFirst: 180 });
  const clipC = buildClip({ frames: 5, withXing: false, mainDataBeginAfterFirst: 220 });
  // Clip incompatible (22050 Hz MPEG-2 Mono): debe omitirse en vez de alterar el tono.
  const clipBadRate = buildClip({ frames: 4, byte1: 0xf3, byte2: 0x80, byte3: 0xc4 });

  const stitched = stitchMp3([
    { bytes: clipA, pauseMs: 180 }, // Turno 0: nunca debe anteponer silencio
    { bytes: clipB, pauseMs: 160 }, // Silencio entre turnos debe ser 100% Mono (1 ch)
    { bytes: clipBadRate, pauseMs: 100 }, // Tasa incompatible: omitido
    { bytes: clipC, pauseMs: -90 }, // Pausa negativa: unión a ras sin romper bit reservoir
  ]);

  const report = inspectMp3Stream(stitched);
  assert(
    report.channelCounts.length === 1 && report.channelCounts[0] === 1,
    `Todos los frames (incluidos silencios) deben ser Mono (1 canal); salió: ${JSON.stringify(report.channelCounts)}`,
  );
  assert(
    report.sampleRates.length === 1 && report.sampleRates[0] === 44100,
    `Todos los frames deben ser 44100 Hz; salió: ${JSON.stringify(report.sampleRates)}`,
  );
  assert(report.hasXingHeader === false, "stitchMp3 debe eliminar cabeceras Xing/Info heredadas");

  // 6 + 6 + 5 = 17 frames de voz + ~6 frames de silencio (160 ms / 26.12 ms ≈ 6) = 23 frames.
  assert(
    report.frameCount >= 22 && report.frameCount <= 24,
    `Se esperaban ~23 frames (17 voz + ~6 silencio), salieron ${report.frameCount}`,
  );
  // También confirma que los silencios heredaron 128 kbps (417 bytes) del audio real,
  // y NO los 32 kbps (104 bytes) del frame LAME Info/Xing descartado.
  assert(
    stitched.byteLength === report.frameCount * 417,
    `Todos los frames deben medir 417 bytes (128 kbps Mono), pero byteLength=${stitched.byteLength} para ${report.frameCount} frames`,
  );
  const expectedDuration = (report.frameCount * 1152) / 44100;
  assert(
    Math.abs(mp3DurationSec(stitched) - expectedDuration) < 0.01,
    `Duración inconsistente: ${mp3DurationSec(stitched)} vs ${expectedDuration}`,
  );

  // 2. trimStartMs no debe aterrizar sobre un frame con main_data_begin > 0.
  const trimmed = trimStartMs(clipB, 100);
  const firstTrimmedInfo = parseMp3Frame(trimmed, 0);
  assert(firstTrimmedInfo && !isXingOrVbriFrame(trimmed, 0, firstTrimmedInfo), "trimStartMs debe devolver audio válido sin Xing");
  assert(
    trimmed.byteLength === 6 * 417,
    `trimStartMs no debe cortar frames dependientes del bit reservoir (bytes: ${trimmed.byteLength})`,
  );
});

console.log(`\nListo: ${passed} pruebas unitarias aprobadas.\n`);
