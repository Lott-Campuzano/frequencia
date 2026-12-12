/**
 * Empalme de clips MP3 sin `ffmpeg` para los diálogos de dos locutores de ElevenLabs.
 *
 * Por qué existe y qué errores reales corrige:
 * - Vercel Serverless no incluye `ffmpeg`. Como todos los turnos salen de ElevenLabs con
 *   `output_format=mp3_44100_128` (MPEG-1 Layer III, 44.1 kHz, 128 kbps, **Mono**), podemos
 *   concatenar frames directamente en memoria siempre que se respeten 4 reglas críticas de
 *   ISO/IEC 11172-3 (MP3):
 *   1. **Mismo modo de canal (`channelMode`) en los silencios**: insertar frames Joint Stereo
 *      (`0x40`, 2 canales) en medio de audio Mono (`0xC0`, 1 canal) hace que los decodificadores
 *      del navegador (y Web Audio `createMediaElementSource`) reproduzcan al doble de velocidad
 *      y +1 octava ("voz de ardilla") o se rompan en cada cambio de turno.
 *   2. **Sin cabeceras `Xing`/`Info`/`VBRI` intermedias ni heredadas**: LAME suele incluir un
 *      primer frame de metadatos que reporta la duración de *un solo turno* (a veces a 32 kbps).
 *      Dejarlo rompe la duración total en `<audio>` y contamina el `template` de los silencios.
 *   3. **Sincronía encadenada y validación de formato**: un falso sync (`0xFF 0xE?`) dentro de
 *      basura inicial puede fijar una tasa errónea (ej. 22050 Hz); exigimos que el siguiente
 *      frame coincida en versión MPEG, capa, frecuencia y número de canales.
 *   4. **Respetar el *bit reservoir* (`main_data_begin`)**: cortar frames al inicio de un clip
 *      con `pausa_previa_ms < 0` deja punteros `main_data_begin > 0` apuntando al final del
 *      locutor anterior, produciendo chirridos metálicos/sintéticos y palabras amputadas.
 *      Una pausa negativa ahora une los turnos a ras (`0 ms`) sin destruir frames.
 *
 * Cuándo se usa:
 * - Desde `src/lib/dialogue.ts` al empalmar `rutina_libre` e `interrupcion_cambio`.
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
  bitrateKbps: number;
  bitrateIndex: number;
  sampleRateIndex: number;
  versionBits: number;
  layerBits: number;
  hasCrc: boolean;
  /** 0 = Stereo, 1 = Joint Stereo, 2 = Dual Channel, 3 = Mono (Single Channel). */
  channelMode: number;
  channels: 1 | 2;
  modeExtension: number;
  sideInfoSize: number;
  headerByte3: number;
};

/** Lee la cabecera de un frame MPEG. Devuelve null si no hay sincronía válida. */
export function parseMp3Frame(buffer: Uint8Array, offset: number): Mp3FrameInfo | null {
  if (offset < 0 || offset + 4 > buffer.length) return null;
  if (buffer[offset] !== 0xff || (buffer[offset + 1] & 0xe0) !== 0xe0) return null;

  const versionBits = (buffer[offset + 1] >> 3) & 0x03;
  const layerBits = (buffer[offset + 1] >> 1) & 0x03;
  // 01 es la versión reservada; 00 es la capa reservada.
  if (versionBits === 1 || layerBits === 0) return null;

  const hasCrc = (buffer[offset + 1] & 0x01) === 0;
  const bitrateIndex = (buffer[offset + 2] >> 4) & 0x0f;
  const sampleRateIndex = (buffer[offset + 2] >> 2) & 0x03;
  if (bitrateIndex === 0 || bitrateIndex === 15 || sampleRateIndex === 3) return null;

  const sampleRate = SAMPLE_RATES[versionBits]?.[sampleRateIndex];
  if (!sampleRate) return null;

  const isMpeg1 = versionBits === 3;
  const bitrateTable = isMpeg1 ? BITRATES_V1_L3 : BITRATES_V2_L3;
  const bitrateKbps = bitrateTable[bitrateIndex];
  const bitrate = bitrateKbps * 1000;
  if (!bitrate) return null;

  const padding = (buffer[offset + 2] >> 1) & 0x01;
  const headerByte3 = buffer[offset + 3];
  const channelMode = (headerByte3 >> 6) & 0x03;
  const channels: 1 | 2 = channelMode === 3 ? 1 : 2;
  const modeExtension = (headerByte3 >> 4) & 0x03;

  let length: number;
  let samplesPerFrame: number;
  let sideInfoSize = 0;

  if (layerBits === 3) {
    // Layer I
    length = Math.floor((12 * bitrate) / sampleRate + padding) * 4;
    samplesPerFrame = 384;
  } else if (layerBits === 1) {
    // Layer III (MP3)
    length = Math.floor(((isMpeg1 ? 144 : 72) * bitrate) / sampleRate) + padding;
    samplesPerFrame = isMpeg1 ? 1152 : 576;
    sideInfoSize = isMpeg1 ? (channelMode === 3 ? 17 : 32) : channelMode === 3 ? 9 : 17;
  } else {
    // Layer II
    length = Math.floor((144 * bitrate) / sampleRate) + padding;
    samplesPerFrame = 1152;
  }

  const minLength = 4 + (hasCrc ? 2 : 0) + sideInfoSize;
  if (length < minLength) return null;
  return {
    length,
    sampleRate,
    samplesPerFrame,
    bitrateKbps,
    bitrateIndex,
    sampleRateIndex,
    versionBits,
    layerBits,
    hasCrc,
    channelMode,
    channels,
    modeExtension,
    sideInfoSize,
    headerByte3,
  };
}

function sameAudioFormat(a: Mp3FrameInfo, b: Mp3FrameInfo): boolean {
  return (
    a.versionBits === b.versionBits &&
    a.layerBits === b.layerBits &&
    a.sampleRateIndex === b.sampleRateIndex &&
    a.channels === b.channels
  );
}

function matchAscii(buffer: Uint8Array, offset: number, text: string): boolean {
  if (offset < 0 || offset + text.length > buffer.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (buffer[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

/**
 * Detecta frames de metadatos VBR/CBR (`Xing`, `Info` de LAME o `VBRI` de Fraunhofer).
 * Estos frames no contienen audio y declaran el conteo de frames de un solo clip;
 * dejarlos dentro de un MP3 concatenado rompe la duración en el navegador.
 */
export function isXingOrVbriFrame(
  buffer: Uint8Array,
  frameStart: number,
  info: Mp3FrameInfo,
): boolean {
  if (info.layerBits !== 1) return false;
  const crcBytes = info.hasCrc ? 2 : 0;
  const frameEnd = frameStart + info.length;
  const xingOffset = frameStart + 4 + crcBytes + info.sideInfoSize;
  if (
    xingOffset + 4 <= frameEnd &&
    (matchAscii(buffer, xingOffset, "Xing") || matchAscii(buffer, xingOffset, "Info"))
  ) {
    return true;
  }
  const vbriOffset = frameStart + 4 + crcBytes + 32;
  if (vbriOffset + 4 <= frameEnd && matchAscii(buffer, vbriOffset, "VBRI")) {
    return true;
  }
  return false;
}

/**
 * Lee el puntero `main_data_begin` del *bit reservoir* de un frame MP3 Layer III.
 * Un valor > 0 significa que este frame depende de bytes almacenados en frames anteriores,
 * por lo que no se puede cortar el archivo justo antes sin generar distorsión sintética.
 */
export function readMainDataBegin(
  buffer: Uint8Array,
  frameStart: number,
  info: Mp3FrameInfo,
): number {
  if (info.layerBits !== 1) return 0;
  const sideOffset = frameStart + 4 + (info.hasCrc ? 2 : 0);
  if (sideOffset + 2 > buffer.length) return 0;
  if (info.versionBits === 3) {
    return (buffer[sideOffset] << 1) | ((buffer[sideOffset + 1] >> 7) & 0x01);
  }
  return buffer[sideOffset];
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

/** Quita una posible etiqueta APEv2 del final para evitar bytes sueltos entre clips. */
export function stripApeTag(input: Uint8Array): Uint8Array {
  if (input.length < 32) return input;
  const footerStart = input.length - 32;
  if (!matchAscii(input, footerStart, "APETAGEX")) return input;
  const tagSize =
    (input[footerStart + 12] |
      (input[footerStart + 13] << 8) |
      (input[footerStart + 14] << 16) |
      (input[footerStart + 15] << 24)) >>>
    0;
  const flags =
    (input[footerStart + 20] |
      (input[footerStart + 21] << 8) |
      (input[footerStart + 22] << 16) |
      (input[footerStart + 23] << 24)) >>>
    0;
  const hasHeader = Boolean(flags & 0x80000000);
  const total = tagSize + (hasHeader ? 32 : 0);
  if (total <= 0 || total >= input.length) return input;
  return input.subarray(0, input.length - total);
}

function stripTrailingTags(input: Uint8Array): Uint8Array {
  return stripApeTag(stripId3v1(input));
}

type FrameSpan = { start: number; end: number; info: Mp3FrameInfo };

/**
 * Encuentra frames MPEG válidos exigiendo sincronía encadenada en el arranque para
 * evitar que un falso sync (`0xFF 0xE?`) fije una tasa o canal equivocados.
 */
function frameSpans(buffer: Uint8Array): FrameSpan[] {
  const spans: FrameSpan[] = [];
  let streamFormat: Mp3FrameInfo | null = null;
  let offset = 0;

  while (offset + 4 <= buffer.length) {
    const info = parseMp3Frame(buffer, offset);
    if (!info) {
      offset += 1;
      continue;
    }
    if (offset + info.length > buffer.length) {
      if (streamFormat && sameAudioFormat(info, streamFormat)) break;
      offset += 1;
      continue;
    }

    if (!streamFormat) {
      // Verifica sincronía con el segundo frame cuando el buffer tiene espacio para más de uno.
      if (offset + info.length + 4 <= buffer.length) {
        const next = parseMp3Frame(buffer, offset + info.length);
        if (!next || !sameAudioFormat(info, next)) {
          offset += 1;
          continue;
        }
      }
      streamFormat = info;
    } else if (!sameAudioFormat(info, streamFormat)) {
      offset += 1;
      continue;
    }

    spans.push({ start: offset, end: offset + info.length, info });
    offset += info.length;
  }
  return spans;
}

function audioFrameSpans(clean: Uint8Array): FrameSpan[] {
  const spans = frameSpans(clean);
  if (spans.length > 1 && isXingOrVbriFrame(clean, spans[0].start, spans[0].info)) {
    return spans.slice(1);
  }
  return spans;
}

/** Inspecciona el formato real de un MP3 (útil para diagnóstico y pruebas unitarias). */
export function inspectMp3Stream(buffer: Uint8Array): {
  frameCount: number;
  sampleRates: number[];
  channelCounts: number[];
  hasXingHeader: boolean;
  durationSec: number;
} {
  const clean = stripTrailingTags(stripId3v2(buffer));
  const raw = frameSpans(clean);
  const hasXingHeader = Boolean(
    raw.length > 0 && isXingOrVbriFrame(clean, raw[0].start, raw[0].info),
  );
  const frames = hasXingHeader && raw.length > 1 ? raw.slice(1) : raw;
  const sampleRates = [...new Set(frames.map((frame) => frame.info.sampleRate))];
  const channelCounts = [...new Set(frames.map((frame) => frame.info.channels))];
  const seconds = frames.reduce(
    (total, frame) => total + frame.info.samplesPerFrame / frame.info.sampleRate,
    0,
  );
  return {
    frameCount: frames.length,
    sampleRates,
    channelCounts,
    hasXingHeader,
    durationSec: Math.round(seconds * 1000) / 1000,
  };
}

/** Duración aproximada en segundos contando frames de audio reales (excluye Xing/Info). */
export function mp3DurationSec(buffer: Uint8Array): number {
  const clean = stripTrailingTags(stripId3v2(buffer));
  const frames = audioFrameSpans(clean);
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

/**
 * Recorta hasta `ms` milisegundos del inicio alineado a frames completos **sin romper
 * el bit reservoir**: solo avanza hasta el último frame con `main_data_begin === 0`
 * dentro de la ventana solicitada.
 */
export function trimStartMs(buffer: Uint8Array, ms: number): Uint8Array {
  if (ms <= 0) return buffer;
  const frames = audioFrameSpans(buffer);
  if (!frames.length) return buffer;
  const target = ms / 1000;
  let elapsed = 0;
  let safeStart = frames[0].start;

  for (const frame of frames) {
    if (readMainDataBegin(buffer, frame.start, frame.info) === 0) {
      safeStart = frame.start;
    }
    const duration = frame.info.samplesPerFrame / frame.info.sampleRate;
    if (elapsed + duration > target) {
      return buffer.subarray(safeStart);
    }
    elapsed += duration;
  }
  return buffer.subarray(safeStart);
}

/**
 * Genera frames MP3 Layer III de silencio digital con la **misma versión MPEG,
 * frecuencia de muestreo, bitrate y modo de canal (Mono / Stereo)** que `template`.
 * Todo el payload queda en `0x00` (`main_data_begin = 0`, `part2_3_length = 0`), lo que
 * ISO/IEC 11172-3 decodifica como silencio puro sin contaminar el bit reservoir.
 */
function silentFrames(ms: number, template: Mp3FrameInfo): Uint8Array {
  if (ms <= 0 || template.layerBits !== 1) return new Uint8Array(0);
  const isMpeg1 = template.versionBits === 3;
  const bitrateTable = isMpeg1 ? BITRATES_V1_L3 : BITRATES_V2_L3;
  const bitrate = (bitrateTable[template.bitrateIndex] ?? 128) * 1000;
  // Padding en 0 para que todos los frames de silencio midan exactamente lo mismo.
  const frameLength = Math.floor(
    ((isMpeg1 ? 144 : 72) * bitrate) / template.sampleRate,
  );
  if (frameLength < 4 + template.sideInfoSize) return new Uint8Array(0);

  const frameDuration = template.samplesPerFrame / template.sampleRate;
  const count = Math.max(0, Math.min(200, Math.round(ms / 1000 / frameDuration)));
  if (count === 0) return new Uint8Array(0);

  // Preserva exactamente el modo de canal del clip (ej. 0xC0 Mono de ElevenLabs),
  // dejando modeExtension=0 y emphasis=0 para un frame silencioso limpio.
  const byte3 = (template.channelMode << 6) | (template.headerByte3 & 0x0c);
  const output = new Uint8Array(count * frameLength);
  for (let i = 0; i < count; i += 1) {
    const offset = i * frameLength;
    output[offset] = 0xff;
    output[offset + 1] =
      0xe0 | (template.versionBits << 3) | (template.layerBits << 1) | 0x01;
    output[offset + 2] = (template.bitrateIndex << 4) | (template.sampleRateIndex << 2);
    output[offset + 3] = byte3;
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
  /** Silencio antes del clip en ms. Valores <= 0 unen los turnos a ras sin amputar frames. */
  pauseMs: number;
};

/**
 * Une múltiples clips MP3 en un solo stream homogéneo:
 * - Limpia etiquetas ID3v2/ID3v1/APEv2 y cabeceras `Xing`/`Info`/`VBRI` de cada clip.
 * - Garantiza que el frame 0 sea audio real (nunca antepone silencio al primer turno).
 * - Genera silencios entre turnos con exactamente el mismo `channelMode` y `sampleRate`.
 * - Descarta clips con formato incompatible para impedir saltos de tono ("voz de ardilla").
 * - No amputa frames iniciales cuando `pauseMs < 0` para no romper el bit reservoir MP3.
 */
export function stitchMp3(clips: StitchClip[]): Uint8Array {
  const parts: Uint8Array[] = [];
  let template: Mp3FrameInfo | null = null;

  for (const clip of clips) {
    const clean = stripTrailingTags(stripId3v2(clip.bytes));
    if (!clean.length) continue;

    const frames = audioFrameSpans(clean);
    if (!frames.length) continue;

    const clipFormat = frames[0].info;
    if (!template) {
      template = clipFormat;
    } else if (!sameAudioFormat(clipFormat, template)) {
      console.warn(
        `stitchMp3: se omitió un clip con formato incompatible (${clipFormat.sampleRate} Hz, ${clipFormat.channels} ch; esperado ${template.sampleRate} Hz, ${template.channels} ch).`,
      );
      continue;
    }

    // Solo insertamos silencio ENTRE turnos (nunca antes del primer clip),
    // y tratamos pausas negativas como unión inmediata (0 ms) sin romper el bit reservoir.
    const pause = Math.max(0, Math.min(700, Math.round(clip.pauseMs)));
    if (parts.length > 0 && pause > 0) {
      const gap = silentFrames(pause, template);
      if (gap.length) parts.push(gap);
    }

    const start = frames[0].start;
    const end = frames[frames.length - 1].end;
    if (end > start) {
      parts.push(clean.subarray(start, end));
    }
  }

  return concat(parts);
}

