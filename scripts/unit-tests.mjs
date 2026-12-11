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

console.log(`\nListo: ${passed} pruebas unitarias aprobadas.\n`);
