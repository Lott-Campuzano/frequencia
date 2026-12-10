#!/usr/bin/env node
/**
 * Genera audio instrumental original para la demo de FREQUENCIA.
 * WAV mono 16 kHz, sintetizado a mano, sin dependencias externas.
 *
 *   pnpm audio:demo
 *
 * No son canciones reales ni samples: son loops instrumentales creados
 * para que el reproductor, el crossfade y la cola funcionen sin claves.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 16000;
const DURATION = 24;
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "audio");

const NOTE = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

const CHORDS = {
  Am: [NOTE.A2, NOTE.C3, NOTE.E3, NOTE.A3],
  F: [NOTE.F2, NOTE.A2, NOTE.C3, NOTE.F3],
  C: [NOTE.C3, NOTE.E3, NOTE.G3, NOTE.C4],
  G: [NOTE.G2, NOTE.B2, NOTE.D3, NOTE.G3],
  Dm: [NOTE.D3, NOTE.F3, NOTE.A3, NOTE.D4],
  Em: [NOTE.E2, NOTE.G2, NOTE.B2, NOTE.E3],
  Bb: [116.54, NOTE.F3, 233.08, 293.66],
};

const TRACKS = [
  {
    file: "urbano-demo.wav",
    bpm: 138,
    chords: ["Am", "Am", "F", "F", "Dm", "Dm", "Em", "Em"],
    drums: "trap",
    bass: "808",
    lead: "pluck",
    pad: 0.06,
    seed: 7,
  },
  {
    file: "rap-demo.wav",
    bpm: 90,
    chords: ["Dm", "Dm", "Bb", "Bb", "G", "G", "Am", "Am"],
    drums: "boombap",
    bass: "saw",
    lead: "stab",
    pad: 0.05,
    seed: 19,
  },
  {
    file: "bedroom-demo.wav",
    bpm: 76,
    chords: ["C", "Am", "F", "G", "C", "Am", "F", "G"],
    drums: "soft",
    bass: "sine",
    lead: "bell",
    pad: 0.11,
    seed: 31,
  },
  {
    file: "rock-demo.wav",
    bpm: 126,
    chords: ["Em", "Em", "C", "C", "G", "G", "Dm", "Dm"],
    drums: "rock",
    bass: "saw",
    lead: "power",
    pad: 0.03,
    seed: 43,
  },
  {
    file: "indie-demo.wav",
    bpm: 100,
    chords: ["F", "G", "Am", "Am", "F", "G", "C", "C"],
    drums: "soft",
    bass: "sine",
    lead: "arpeggio",
    pad: 0.12,
    seed: 57,
  },
  {
    file: "regional-demo.wav",
    bpm: 96,
    chords: ["G", "C", "Dm", "G", "G", "C", "Dm", "G"],
    drums: "waltz",
    bass: "pluck",
    lead: "pluck",
    pad: 0.05,
    seed: 71,
  },
  {
    file: "edm-demo.wav",
    bpm: 124,
    chords: ["Am", "F", "C", "G", "Am", "F", "C", "G"],
    drums: "four",
    bass: "saw",
    lead: "arp",
    pad: 0.09,
    seed: 83,
  },
  {
    file: "alternativo-demo.wav",
    bpm: 108,
    chords: ["Em", "C", "G", "Dm", "Em", "C", "G", "Dm"],
    drums: "indie",
    bass: "saw",
    lead: "arpeggio",
    pad: 0.08,
    seed: 97,
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addTone(buffer, start, duration, freq, amp, kind = "sine", detune = 0, attack = 0.008, release = 0.12, random = Math.random) {
  const begin = Math.max(0, Math.floor(start * SR));
  const length = Math.floor(duration * SR);
  const phaseInc = ((freq * Math.pow(2, detune / 1200)) / SR) * Math.PI * 2;
  let phase = 0;
  for (let i = 0; i < length; i += 1) {
    const index = begin + i;
    if (index < 0 || index >= buffer.length) break;
    const t = i / SR;
    const env =
      Math.min(1, t / attack) *
      Math.min(1, Math.max(0, (duration - t) / Math.max(release, 0.005)));
    phase += phaseInc;
    let sample = 0;
    if (kind === "sine") sample = Math.sin(phase);
    else if (kind === "triangle") sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
    else if (kind === "saw") sample = 2 * (((phase / (Math.PI * 2)) % 1) - 0.5);
    else if (kind === "square") sample = Math.sin(phase) >= 0 ? 0.7 : -0.7;
    else if (kind === "bell") {
      sample = Math.sin(phase) * 0.7 + Math.sin(phase * 2.01) * 0.2 + Math.sin(phase * 3.02) * 0.1;
    } else if (kind === "power") {
      sample = Math.sin(phase) * 0.5 + Math.sin(phase * 1.5) * 0.3 + Math.sin(phase * 2) * 0.2;
    }
    buffer[index] += sample * amp * env;
  }
}

function addKick(buffer, start, amp = 0.9, random = Math.random) {
  const begin = Math.floor(start * SR);
  const length = Math.floor(0.28 * SR);
  for (let i = 0; i < length; i += 1) {
    const index = begin + i;
    if (index >= buffer.length) break;
    const t = i / SR;
    const freq = 120 * Math.exp(-t * 28) + 44;
    const env = Math.exp(-t * 9);
    buffer[index] += Math.sin(2 * Math.PI * freq * t) * amp * env;
  }
  // Click corto para que se sienta en bocinas chicas.
  for (let i = 0; i < 40; i += 1) {
    const index = begin + i;
    if (index >= buffer.length) break;
    buffer[index] += (random() * 2 - 1) * amp * 0.12 * (1 - i / 40);
  }
}

function addSnare(buffer, start, amp = 0.5, random = Math.random) {
  const begin = Math.floor(start * SR);
  const length = Math.floor(0.16 * SR);
  for (let i = 0; i < length; i += 1) {
    const index = begin + i;
    if (index >= buffer.length) break;
    const t = i / SR;
    const env = Math.exp(-t * 22);
    buffer[index] += (random() * 2 - 1) * amp * env;
    buffer[index] += Math.sin(2 * Math.PI * 190 * t) * amp * 0.35 * env;
  }
}

function addHat(buffer, start, amp = 0.18, open = false, random = Math.random) {
  const begin = Math.floor(start * SR);
  const length = Math.floor((open ? 0.11 : 0.045) * SR);
  let previous = 0;
  for (let i = 0; i < length; i += 1) {
    const index = begin + i;
    if (index >= buffer.length) break;
    const t = i / SR;
    const env = Math.exp(-t * (open ? 26 : 70));
    const noise = random() * 2 - 1;
    // Filtro simple de paso alto para que no se coma la mezcla.
    const high = noise - previous * 0.85;
    previous = noise;
    buffer[index] += high * amp * env;
  }
}

function renderTrack(track) {
  const random = mulberry32(track.seed);
  const buffer = new Float32Array(Math.floor(SR * DURATION));
  const beat = 60 / track.bpm;
  const bar = beat * 4;
  const step = beat / 4;
  const chordCycle = track.chords.length;

  const chordAt = (time) => {
    const index = Math.floor(time / bar) % chordCycle;
    return CHORDS[track.chords[index]];
  };

  // Pads y armonía.
  for (let t = 0; t < DURATION; t += bar) {
    const chord = chordAt(t);
    chord.forEach((freq, index) => {
      addTone(buffer, t, bar * 0.98, freq, track.pad / (index + 1.4), "sine", -4 + index * 2, 0.45, 0.5, random);
      addTone(buffer, t, bar * 0.94, freq * 2, track.pad * 0.35, "triangle", index * 3, 0.6, 0.6, random);
    });
  }

  // Batería.
  for (let t = 0; t < DURATION; t += step) {
    const beatIndex = Math.round(t / step) % 16;
    const barBeat = Math.round(t / beat) % 4;
    const chord = chordAt(t);

    if (track.drums === "four") {
      if (beatIndex % 4 === 0) addKick(buffer, t, 0.95, random);
      if (beatIndex % 4 === 2) addHat(buffer, t, 0.22, true, random);
      if (beatIndex % 2 === 1) addHat(buffer, t, 0.1, false, random);
    } else if (track.drums === "trap") {
      if (beatIndex === 0 || beatIndex === 6 || beatIndex === 10) addKick(buffer, t, 0.9, random);
      if (beatIndex === 8) addSnare(buffer, t, 0.38, random);
      addHat(buffer, t, beatIndex % 4 === 0 ? 0.16 : 0.09, beatIndex % 8 === 4, random);
      if (beatIndex === 14) addHat(buffer, t + step * 0.5, 0.08, false, random);
    } else if (track.drums === "boombap") {
      if (beatIndex === 0 || beatIndex === 7 || beatIndex === 10) addKick(buffer, t, 0.82, random);
      if (beatIndex === 4 || beatIndex === 12) addSnare(buffer, t, 0.55, random);
      addHat(buffer, t, 0.1, beatIndex % 2 === 0, random);
    } else if (track.drums === "rock") {
      if (beatIndex === 0 || beatIndex === 8 || beatIndex === 11) addKick(buffer, t, 0.85, random);
      if (beatIndex === 4 || beatIndex === 12) addSnare(buffer, t, 0.6, random);
      if (beatIndex % 2 === 0) addHat(buffer, t, 0.13, beatIndex === 6, random);
    } else if (track.drums === "soft") {
      if (beatIndex === 0) addKick(buffer, t, 0.55, random);
      if (beatIndex === 10) addSnare(buffer, t, 0.22, random);
      if (beatIndex % 4 === 2) addHat(buffer, t, 0.07, false, random);
    } else if (track.drums === "indie") {
      if (beatIndex === 0 || beatIndex === 6) addKick(buffer, t, 0.7, random);
      if (beatIndex === 4 || beatIndex === 12) addSnare(buffer, t, 0.4, random);
      if (beatIndex % 2 === 0) addHat(buffer, t, 0.11, false, random);
    } else if (track.drums === "waltz") {
      if (beatIndex === 0) addKick(buffer, t, 0.6, random);
      if (beatIndex === 4 || beatIndex === 8) addHat(buffer, t, 0.12, false, random);
    }

    // Bajo.
    if (track.bass === "808" && (beatIndex === 0 || beatIndex === 6 || beatIndex === 10)) {
      const root = chord[0] / 2;
      addTone(buffer, t, beat * 1.6, root, 0.5, "sine", 0, 0.01, 0.3, random);
      addTone(buffer, t, beat * 1.2, root * 2, 0.08, "triangle", 0, 0.01, 0.2, random);
    } else if (track.bass === "saw" && beatIndex % 2 === 0) {
      addTone(buffer, t, beat * 0.42, chord[0] / 2, 0.2, "saw", 3, 0.008, 0.08, random);
    } else if (track.bass === "sine" && barBeat === 0) {
      addTone(buffer, t, beat * 1.4, chord[0] / 2, 0.32, "sine", 0, 0.02, 0.25, random);
    } else if (track.bass === "pluck" && beatIndex % 4 === 0) {
      addTone(buffer, t, beat * 0.7, chord[0] / 2, 0.22, "triangle", 0, 0.005, 0.15, random);
    }

    // Melodía.
    const chordTone = chord[(beatIndex + Math.floor(t / bar)) % chord.length];
    if (track.lead === "pluck" && beatIndex % 4 === 2) {
      addTone(buffer, t, beat * 0.55, chordTone * 2, 0.14, "triangle", 5, 0.005, 0.2, random);
    } else if (track.lead === "stab" && beatIndex === 6) {
      addTone(buffer, t, beat * 0.5, chordTone * 2, 0.12, "square", 0, 0.005, 0.12, random);
    } else if (track.lead === "bell" && beatIndex === 8) {
      addTone(buffer, t, beat * 1.5, chordTone * 2, 0.11, "bell", 0, 0.01, 0.5, random);
    } else if (track.lead === "power" && (beatIndex === 0 || beatIndex === 6)) {
      addTone(buffer, t, beat * 0.9, chord[0] * 2, 0.1, "power", 0, 0.01, 0.2, random);
    } else if (track.lead === "arpeggio" || track.lead === "arp") {
      const arp = [0, 1, 2, 3, 2, 1, 0, 2][beatIndex % 8];
      if (beatIndex % 2 === 0) {
        addTone(buffer, t, beat * 0.4, chord[arp % chord.length] * 2, 0.1, "triangle", 0, 0.004, 0.15, random);
      }
    }
  }

  // Ruido de cinta muy leve, para que no suene a MIDI estéril.
  for (let i = 0; i < buffer.length; i += 1) {
    buffer[i] += (random() * 2 - 1) * 0.0025;
  }

  // Fade in/out.
  const fade = Math.floor(SR * 0.35);
  for (let i = 0; i < fade; i += 1) {
    const gain = i / fade;
    buffer[i] *= gain;
    buffer[buffer.length - 1 - i] *= gain;
  }

  // Normaliza a -1.5 dBFS aproximadamente.
  let peak = 0;
  for (let i = 0; i < buffer.length; i += 1) peak = Math.max(peak, Math.abs(buffer[i]));
  const scale = peak > 0 ? 0.84 / peak : 1;
  for (let i = 0; i < buffer.length; i += 1) buffer[i] *= scale;

  return buffer;
}

function renderSting() {
  const duration = 2.6;
  const buffer = new Float32Array(Math.floor(SR * duration));
  const random = mulberry32(5);
  const chord = [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.A4];
  chord.forEach((freq, index) => {
    addTone(buffer, 0.02 + index * 0.015, 2.35, freq, 0.16, "triangle", index * 2, 0.02, 0.8, random);
  });
  addTone(buffer, 2.3, 0.28, NOTE.A2, 0.4, "sine", 0, 0.005, 0.25, random);
  for (let i = 0; i < buffer.length; i += 1) {
    const t = i / SR;
    buffer[i] += Math.sin(2 * Math.PI * (300 + t * 500) * t) * 0.015 * (1 - t / duration);
  }
  const fade = Math.floor(SR * 0.03);
  for (let i = 0; i < fade; i += 1) {
    buffer[i] *= i / fade;
    buffer[buffer.length - 1 - i] *= i / fade;
  }
  return buffer;
}

function toWav(buffer) {
  const dataLength = buffer.length * 2;
  const out = Buffer.alloc(44 + dataLength);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + dataLength, 4);
  out.write("WAVE", 8);
  out.write("fmt ", 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(dataLength, 40);
  for (let i = 0; i < buffer.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, buffer[i]));
    out.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return out;
}

mkdirSync(OUT_DIR, { recursive: true });

const only = process.argv[2];
const force = process.argv.includes("--force");

for (const track of TRACKS) {
  if (only && !only.startsWith("-") && track.file !== only) continue;
  const file = path.join(OUT_DIR, track.file);
  if (existsSync(file) && !force) {
    console.log(`= ${track.file} ya existe (usa --force para regenerar)`);
    continue;
  }
  const started = Date.now();
  writeFileSync(file, toWav(renderTrack(track)));
  console.log(`+ ${track.file} (${Date.now() - started} ms)`);
}

const sting = path.join(OUT_DIR, "station-sting.wav");
if (force || !existsSync(sting)) {
  writeFileSync(sting, toWav(renderSting()));
  console.log("+ station-sting.wav");
}

console.log(`\nListo. Audio demo en ${path.relative(process.cwd(), OUT_DIR)}`);
