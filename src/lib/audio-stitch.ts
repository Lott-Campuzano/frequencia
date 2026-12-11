/**
 * Empalme de clips MP3 para los diálogos de ElevenLabs.
 *
 * ElevenLabs devuelve un MP3 por turno. Para que el diálogo suene continuo
 * unimos los frames (sin las etiquetas ID3 que trae cada respuesta) e insertamos
 * silencio entre turnos. Una `pausa_previa_ms` negativa recorta el inicio del
 * turno para que la interrupción se encime de verdad.
 *
 * No usamos ffmpeg: Vercel no lo trae y este empalme solo necesita MPEG-1
 * Layer III, que es justo el formato de `mp3_44100_128`.
 */

const BITRATES_V1_L3 = [
  0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320,
];
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000],
  2: [22050, 24000, 16000],
  0: [11025, 12000, 8000],
};

export type Mp3FrameInfo = {
  length: number;
  sampleRate: number;
  samplesPerFrame: number;
  bitrateIndex: number;
  sampleRateIndex: number;
  versionBits: number;
  layerBits: number;
};

/** Lee la cabecera de un frame MPEG. Devuelve null si no hay sincronía válida. */
export function parseMp3Frame(buffer: Uint8Array, offset: number): Mp3FrameInfo | null {
  if (offset < 0 || offset + 4 > buffer.length) return null;
  if (buffer[offset] !== 0xff || (buffer[offset + 1] & 0xe0) !== 0xe0) return null;

  const versionBits = (buffer[offset + 1] >> 3) & 0x03;
  const layerBits = (buffer[offset + 1] >> 1) & 0x03;
  // 01 es la versión reservada; 00 es la capa reservada.
  if (versionBits === 1 || layerBits === 0) return null;

  const bitrateIndex = (buffer[offset + 2] >> 4) & 0x0f;
  const sampleRateIndex = (buffer[offset + 2] >> 2) & 0x03;
  if (bitrateIndex === 0 || bitrateIndex === 15 || sampleRateIndex === 3) return null;

  const sampleRate = SAMPLE_RATES[versionBits]?.[sampleRateIndex];
  if (!sampleRate) return null;

  const isMpeg1 = versionBits === 3;
  const bitrateTable = isMpeg1 ? BITRATES_V1_L3 : BITRATES_V2_L3;
  const bitrate = bitrateTable[bitrateIndex] * 1000;
  if (!bitrate) return null;

  const padding = (buffer[offset + 2] >> 1) & 0x01;
  let length: number;
  let samplesPerFrame: number;

  if (layerBits === 3) {
    // Layer I
    length = Math.floor((12 * bitrate) / sampleRate + padding) * 4;
    samplesPerFrame = 384;
  } else if (layerBits === 1) {
    // Layer III
    length = Math.floor(((isMpeg1 ? 144 : 72) * bitrate) / sampleRate) + padding;
    samplesPerFrame = isMpeg1 ? 1152 : 576;
  } else {
    // Layer II
    length = Math.floor((144 * bitrate) / sampleRate) + padding;
    samplesPerFrame = 1152;
  }

  if (length < 4) return null;
  return {
    length,
    sampleRate,
    samplesPerFrame,
    bitrateIndex,
    sampleRateIndex,
    versionBits,
    layerBits,
  };
}

/** Quita etiquetas ID3v2 del inicio (cada respuesta de ElevenLabs trae la suya). */
export function stripId3v2(input: Uint8Array): Uint8Array {
  let buffer = input;
  let guard = 0;
  while (
    buffer.length >= 10 &&
    buffer[0] === 0x49 &&
    buffer[1] === 0x44 &&
    buffer[2] === 0x33 &&
    guard < 4
  ) {
    const flags = buffer[5];
    const size =
      ((buffer[6] & 0x7f) << 21) |
      ((buffer[7] & 0x7f) << 14) |
      ((buffer[8] & 0x7f) << 7) |
      (buffer[9] & 0x7f);
    let total = 10 + size;
    if (flags & 0x10) total += 10; // footer opcional
    if (total <= 0 || total >= buffer.length) return new Uint8Array(0);
    buffer = buffer.subarray(total);
    guard += 1;
  }
  return buffer;
}

/** Quita la etiqueta ID3v1 del final (128 bytes que empiezan con "TAG"). */
export function stripId3v1(input: Uint8Array): Uint8Array {
  if (input.length < 128) return input;
  const start = input.length - 128;
  if (input[start] === 0x54 && input[start + 1] === 0x41 && input[start + 2] === 0x47) {
    return input.subarray(0, start);
  }
  return input;
}

type FrameSpan = { start: number; end: number; info: Mp3FrameInfo };

function frameSpans(buffer: Uint8Array): FrameSpan[] {
  const spans: FrameSpan[] = [];
  let offset = 0;
  // Ignora basura inicial hasta encontrar el primer sync.
  while (offset + 4 <= buffer.length) {
    const info = parseMp3Frame(buffer, offset);
    if (!info) {
      offset += 1;
      continue;
    }
    if (offset + info.length > buffer.length) break;
    spans.push({ start: offset, end: offset + info.length, info });
    offset += info.length;
  }
  return spans;
}

/** Duración aproximada en segundos contando frames. */
export function mp3DurationSec(buffer: Uint8Array): number {
  const clean = stripId3v1(stripId3v2(buffer));
  const frames = frameSpans(clean);
  if (!frames.length) {
    // 128 kbps CBR: 16 bytes por milisegundo.
    return Math.max(0, clean.length / 16000);
  }
  const seconds = frames.reduce(
    (total, frame) => total + frame.info.samplesPerFrame / frame.info.sampleRate,
    0,
  );
  return Math.round(seconds * 1000) / 1000;
}

/** Recorta `ms` milisegundos del inicio, alineado a frames completos. */
export function trimStartMs(buffer: Uint8Array, ms: number): Uint8Array {
  if (ms <= 0) return buffer;
  const frames = frameSpans(buffer);
  if (!frames.length) return buffer;
  const target = ms / 1000;
  let elapsed = 0;
  for (const frame of frames) {
    const duration = frame.info.samplesPerFrame / frame.info.sampleRate;
    if (elapsed + duration > target) return buffer.subarray(frame.start);
    elapsed += duration;
  }
  return new Uint8Array(0);
}

function silentFrames(ms: number, template: Mp3FrameInfo): Uint8Array {
  const isMpeg1 = template.versionBits === 3;
  const bitrateTable = isMpeg1 ? BITRATES_V1_L3 : BITRATES_V2_L3;
  const bitrate = (bitrateTable[template.bitrateIndex] ?? 128) * 1000;
  // Padding en 0 para que todos los frames de silencio midan igual.
  const frameLength = Math.floor(
    ((isMpeg1 ? 144 : 72) * bitrate) / template.sampleRate,
  );
  const frameDuration = template.samplesPerFrame / template.sampleRate;
  const count = Math.max(0, Math.min(200, Math.round(ms / 1000 / frameDuration)));
  const output = new Uint8Array(count * frameLength);
  for (let i = 0; i < count; i += 1) {
    const offset = i * frameLength;
    // MPEG1/2/2.5 Layer III, sin CRC, sin padding, joint stereo.
    output[offset] = 0xff;
    output[offset + 1] =
      0xe0 | (template.versionBits << 3) | (template.layerBits << 1) | 0x01;
    output[offset + 2] = (template.bitrateIndex << 4) | (template.sampleRateIndex << 2);
    output[offset + 3] = 0x40;
  }
  return output;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

export type StitchClip = {
  bytes: Uint8Array;
  /** Silencio antes del clip. Negativo = recorte para encimar la interrupción. */
  pauseMs: number;
};

/**
 * Une los clips en un solo MP3. Los frames deben compartir formato (mismo
 * modelo y `output_format`); si no, el navegador igual resincroniza, pero la
 * duración puede variar.
 */
export function stitchMp3(clips: StitchClip[]): Uint8Array {
  const parts: Uint8Array[] = [];
  let template: Mp3FrameInfo | null = null;

  clips.forEach((clip, index) => {
    let bytes = stripId3v1(stripId3v2(clip.bytes));
    if (!bytes.length) return;

    const frames = frameSpans(bytes);
    if (!template && frames.length) template = frames[0].info;

    let pause = Math.round(clip.pauseMs);
    if (pause < 0) {
      bytes = trimStartMs(bytes, Math.abs(pause));
      pause = 0;
    }
    if (pause > 0 && template) {
      parts.push(silentFrames(pause, template));
    }
    if (index > 0 && bytes.length) {
      const remaining = frameSpans(bytes);
      if (remaining.length && template) {
        // No insertamos la cabecera ID3 de los turnos siguientes.
        bytes = bytes.subarray(remaining[0].start);
      }
    }
    if (bytes.length) parts.push(bytes);
  });

  return concat(parts);
}
