"use client";

/**
 * Motor de reproducción ultrarrápido (<800ms) de La Freqüencia v3.0.0.
 *
 * Capacidades principales:
 * 1. **Regla absoluta de reproducción optimizada:** prioriza SIEMPRE `.opus` (128k en red
 *    buena, 96k en red lenta / Save-Data) o `.m3u8` (HLS nativo en Safari/iOS con primer
 *    chunk de 2 s y chunks de 6 s); nunca descarga archivos maestros pesados al cliente.
 * 2. **Precarga gapless y `preload="metadata"`:** precarga en segundo plano el primer
 *    bloque del siguiente track y los segmentos de voz para eliminar silencios.
 * 3. **Continuidad con pantalla bloqueada o fuera de foco en móvil:**
 *    integra Media Session API completa (`metadata`, `playbackState`, `setPositionState`
 *    y todos los handlers de bloqueo/audífonos) sin pausar jamás en `visibilitychange`;
 *    solo se detiene cuando el usuario pausa manualmente o cierra la aplicación del navegador.
 * 4. **Efectos domésticos en llamadas desde casa:** reproduce capas sutiles no intrusivas
 *    (`desk_drop`, `signal_glitch`, `dog_bark`, `home_interruption`) en transiciones de voz.
 * 5. **Rewind anónimo por IP:** reporta locutor activo, género, sección y delta de tiempo
 *    en cada heartbeat sin exigir registro ni cuentas.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { shouldPreferAudioProxy } from "@/lib/audio-meta";
import { playDomesticSfxInBrowser } from "@/lib/client-sfx";
import type {
  ActiveSessionStatus,
  DialogueResult,
  DomesticSfxKind,
  LocalContext,
  LocutorId,
  LocutorSummary,
  PublicBlock,
  QueueItem,
  SegmentResult,
  SongWithArtist,
  Sponsor,
} from "@/lib/types";

export type EngineStatus = "idle" | "loading" | "playing" | "paused" | "error";
export type NetworkQuality = "high" | "low";

export type QueueResponse = {
  items: QueueItem[];
  block: PublicBlock;
  locutores?: LocutorSummary[];
  context: LocalContext | null;
  sponsor: Sponsor | null;
  emergency?: {
    maintenance_mode: boolean;
    emergency_banner: string | null;
    dedications_enabled: boolean;
    submissions_enabled: boolean;
  };
  songsPerIntervention?: number;
  sessionStatus?: ActiveSessionStatus;
  mode: "supabase" | "local";
};

type SegmentEntry = SegmentResult | { skip: true; error: string };

export type RadioEngine = {
  status: EngineStatus;
  audioRefs: {
    a: RefObject<HTMLAudioElement | null>;
    b: RefObject<HTMLAudioElement | null>;
  };
  items: QueueItem[];
  index: number;
  current: QueueItem | null;
  locutor: LocutorSummary | null;
  locutores: LocutorSummary[];
  switchingLocutor: LocutorId | null;
  block: PublicBlock | null;
  context: LocalContext | null;
  sponsor: Sponsor | null;
  emergencyBanner: string | null;
  voiceText: string | null;
  voiceMode: "live" | "demo" | null;
  lastAmbientEffect: DomesticSfxKind | null;
  progress: { current: number; duration: number };
  volume: number;
  muted: boolean;
  networkQuality: NetworkQuality;
  startupMs: number | null;
  waveformPeaks: number[] | null;
  warning: string | null;
  activeListeners: number;
  songsPerIntervention: number;
  dataMode: "supabase" | "local";
  toggle: () => void;
  skip: () => void;
  previous: () => void;
  playIndex: (targetIndex: number) => void;
  seek: (seconds: number) => void;
  selectLocutor: (locutorId: LocutorId) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  retry: () => void;
  getFrequencyData: (target: Uint8Array<ArrayBuffer>) => boolean;
};

const HEARTBEAT_MS = 15_000;

function sessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "frequencia.session";
  let value = localStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    localStorage.setItem(key, value);
  }
  return value;
}

function detectNetworkQuality(): NetworkQuality {
  if (typeof navigator === "undefined") return "high";
  const conn = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean; downlink?: number };
    }
  ).connection;
  if (!conn) return "high";
  if (conn.saveData) return "low";
  if (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g" || conn.effectiveType === "3g") {
    return "low";
  }
  if (typeof conn.downlink === "number" && conn.downlink > 0 && conn.downlink < 1.8) {
    return "low";
  }
  return "high";
}

function browserPrefersNativeHls(): boolean {
  if (typeof document === "undefined") return false;
  const audio = document.createElement("audio");
  const canHls = audio.canPlayType("application/vnd.apple.mpegurl");
  const canOpus = audio.canPlayType('audio/ogg; codecs="opus"');
  return Boolean(canHls) && !canOpus;
}

/**
 * Selecciona la fuente más rápida y segura para una canción (OPUS 128k/96k o HLS `.m3u8`).
 */
function selectOptimalSongUrl(song: SongWithArtist, quality: NetworkQuality): string {
  if (browserPrefersNativeHls() && song.hls_url) return song.hls_url;
  if (quality === "low" && song.opus_96_url) return song.opus_96_url;
  if (song.opus_128_url) return song.opus_128_url;
  if (song.hls_url && browserPrefersNativeHls()) return song.hls_url;
  return song.file_url;
}

function audioUrlForItem(
  item: QueueItem,
  segment: SegmentEntry | undefined,
  quality: NetworkQuality,
): string | null {
  if (item.type === "song") return selectOptimalSongUrl(item.song, quality);
  if (segment && "audioUrl" in segment) return segment.audioUrl;
  return null;
}

function dialogueIdFor(locutorId: LocutorId): string {
  const map: Record<string, string> = {
    xander: "locutor_1",
    sari: "locutor_2",
    jai: "locutor_3",
    bry: "locutor_4",
  };
  return map[locutorId] ?? locutorId;
}

export function useRadioEngine(initial?: QueueResponse): RadioEngine {
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [items, setItems] = useState<QueueItem[]>(initial?.items ?? []);
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState<QueueItem | null>(initial?.items[0] ?? null);
  const [locutores, setLocutores] = useState<LocutorSummary[]>(initial?.locutores ?? []);
  const [switchingLocutor, setSwitchingLocutor] = useState<LocutorId | null>(null);
  const [block, setBlock] = useState<PublicBlock | null>(initial?.block ?? null);
  const [context, setContext] = useState<LocalContext | null>(initial?.context ?? null);
  const [sponsor, setSponsor] = useState<Sponsor | null>(initial?.sponsor ?? null);
  const [emergencyBanner, setEmergencyBanner] = useState<string | null>(
    initial?.emergency?.emergency_banner ?? null,
  );
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<"live" | "demo" | null>(null);
  const [lastAmbientEffect, setLastAmbientEffect] = useState<DomesticSfxKind | null>(null);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [volume, setVolumeState] = useState(0.84);
  const [muted, setMuted] = useState(false);
  const [networkQuality, setNetworkQuality] = useState<NetworkQuality>("high");
  const [startupMs, setStartupMs] = useState<number | null>(null);
  const [waveformPeaks, setWaveformPeaks] = useState<number[] | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [activeListeners, setActiveListeners] = useState<number>(
    initial?.sessionStatus?.activeListeners ?? 0,
  );
  const [songsPerIntervention, setSongsPerIntervention] = useState<number>(
    initial?.songsPerIntervention ?? 6,
  );
  const [dataMode, setDataMode] = useState<"supabase" | "local">(initial?.mode ?? "local");

  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainARef = useRef<GainNode | null>(null);
  const gainBRef = useRef<GainNode | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const activeRef = useRef<"a" | "b">("a");
  const itemsRef = useRef<QueueItem[]>(initial?.items ?? []);
  const indexRef = useRef(0);
  const statusRef = useRef<EngineStatus>("idle");
  const transitioningRef = useRef(false);
  const switchingRef = useRef<LocutorId | null>(null);
  const segmentsRef = useRef<Map<string, SegmentEntry>>(new Map());
  const prefetchingRef = useRef<Set<string>>(new Set());
  const preloadedSongsRef = useRef<Set<string>>(new Set());
  const blockRef = useRef<PublicBlock | null>(initial?.block ?? null);
  const proxyOriginsRef = useRef<Set<string>>(new Set());
  const syncedDurationsRef = useRef<Set<string>>(new Set());
  const qualityRef = useRef<NetworkQuality>("high");

  const setEngineStatus = useCallback((next: EngineStatus) => {
    statusRef.current = next;
    setStatus(next);
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState =
        next === "playing" ? "playing" : next === "paused" ? "paused" : "none";
    }
  }, []);

  // Detecta calidad de red adaptativa (96k en red lenta, 128k en red buena)
  useEffect(() => {
    const syncQuality = () => {
      const q = detectNetworkQuality();
      qualityRef.current = q;
      setNetworkQuality(q);
    };
    syncQuality();
    const conn = (navigator as Navigator & { connection?: EventTarget }).connection;
    conn?.addEventListener?.("change", syncQuality);
    return () => conn?.removeEventListener?.("change", syncQuality);
  }, []);

  const applySongDuration = useCallback(
    (songId: string, durationSec: number, persistIfChanged = true) => {
      const rounded = Math.round(durationSec);
      if (!Number.isFinite(rounded) || rounded < 1 || rounded > 10800) return;

      let previousDuration: number | null = null;
      let changed = false;
      const nextList = itemsRef.current.map((entry) => {
        if (entry.type === "song" && entry.song.id === songId) {
          previousDuration = entry.song.duration_sec;
          if (Math.abs(entry.song.duration_sec - rounded) >= 1) {
            changed = true;
            return { ...entry, song: { ...entry.song, duration_sec: rounded } };
          }
        }
        return entry;
      });

      if (changed) {
        itemsRef.current = nextList;
        setItems(nextList);
        const active = nextList[indexRef.current];
        if (active?.type === "song" && active.song.id === songId) {
          setCurrent(active);
          setProgress((prev) => ({
            current: prev.current,
            duration: prev.duration && Math.abs(prev.duration - rounded) < 1 ? prev.duration : rounded,
          }));
        }
      }

      if (
        persistIfChanged &&
        previousDuration !== null &&
        Math.abs(previousDuration - rounded) >= 2 &&
        !syncedDurationsRef.current.has(songId)
      ) {
        syncedDurationsRef.current.add(songId);
        void fetch("/api/songs/duration", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ songId }),
        }).catch(() => undefined);
      }
    },
    [],
  );

  const masterVolume = useCallback(() => {
    if (masterRef.current && ctxRef.current) {
      const target = muted ? 0 : volume;
      masterRef.current.gain.setTargetAtTime(target, ctxRef.current.currentTime, 0.05);
    }
  }, [muted, volume]);

  const ensureGraph = useCallback((): boolean => {
    if (typeof window === "undefined") return false;
    const a = audioARef.current;
    const b = audioBRef.current;
    if (!a || !b) return false;

    if (!ctxRef.current) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      master.connect(analyser);
      analyser.connect(ctx.destination);

      const gainA = ctx.createGain();
      const gainB = ctx.createGain();
      gainA.gain.value = 0;
      gainB.gain.value = 0;
      const srcA = ctx.createMediaElementSource(a);
      const srcB = ctx.createMediaElementSource(b);
      srcA.connect(gainA).connect(master);
      srcB.connect(gainB).connect(master);

      ctxRef.current = ctx;
      masterRef.current = master;
      analyserRef.current = analyser;
      gainARef.current = gainA;
      gainBRef.current = gainB;
    }

    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    masterVolume();
    return true;
  }, [masterVolume, muted, volume]);

  /**
   * Precarga en segundo plano del primer bloque (64 KB) de la siguiente canción
   * para conseguir inicio <800ms y transiciones gapless sin descargar todo el archivo.
   */
  const preloadFirstChunk = useCallback((song: SongWithArtist) => {
    if (typeof window === "undefined" || preloadedSongsRef.current.has(song.id)) return;
    preloadedSongsRef.current.add(song.id);
    const url = selectOptimalSongUrl(song, qualityRef.current);
    const target = shouldPreferAudioProxy(url)
      ? `/api/audio-proxy?songId=${encodeURIComponent(song.id)}&quality=${qualityRef.current}`
      : url;
    void fetch(target, {
      method: "GET",
      headers: { range: "bytes=0-65535" },
    }).catch(() => undefined);
  }, []);

  const fetchSegment = useCallback(async (item: QueueItem): Promise<SegmentEntry | undefined> => {
    if (item.type !== "voice") return undefined;
    const cached = segmentsRef.current.get(item.id);
    if (cached) return cached;
    if (prefetchingRef.current.has(item.id)) return undefined;

    prefetchingRef.current.add(item.id);
    const sid = sessionId();
    try {
      try {
        const dialogueRes = await fetch("/api/dialogue", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            mode: "rutina_libre",
            locutorId: item.locutorId,
            nextSongId: item.nextSongId,
            previousSongId: item.previousSongId,
            sessionId: sid,
          }),
        });
        if (dialogueRes.ok) {
          const dialogue = (await dialogueRes.json()) as DialogueResult;
          if (dialogue.pausedIdle) {
            const entry: SegmentEntry = { skip: true, error: "" };
            segmentsRef.current.set(item.id, entry);
            return entry;
          }
          if (dialogue.audioUrl && dialogue.mode === "live") {
            const entry: SegmentResult = {
              id: dialogue.id,
              locutor: item.locutorId,
              locutorName: dialogue.locutors.map((l) => l.name).join(" + "),
              text: dialogue.text,
              audioUrl: dialogue.audioUrl,
              mode: "live",
              sponsor: null,
              ambientEffect: dialogue.ambientEffects?.[0] ?? null,
              recycled: dialogue.recycled,
              clipId: dialogue.clipId,
              storageBackend: dialogue.storageBackend,
            };
            segmentsRef.current.set(item.id, entry);
            if (dialogue.notice) setWarning(dialogue.notice);
            return entry;
          }
        }
      } catch {
        /* fallback a segmento individual */
      }

      const res = await fetch("/api/segment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locutorId: item.locutorId,
          nextSongId: item.nextSongId,
          previousSongId: item.previousSongId,
          sessionId: sid,
        }),
      });
      const data = (await res.json()) as SegmentResult & { error?: string };
      if (data.pausedIdle) {
        const entry: SegmentEntry = { skip: true, error: "" };
        segmentsRef.current.set(item.id, entry);
        return entry;
      }
      if (!res.ok) {
        const entry: SegmentEntry = {
          skip: true,
          error: data.error ?? "No se pudo generar el segmento.",
        };
        segmentsRef.current.set(item.id, entry);
        setWarning(entry.error);
        return entry;
      }
      segmentsRef.current.set(item.id, data);
      return data;
    } catch {
      const entry: SegmentEntry = { skip: true, error: "Sin conexión con el generador de voz." };
      segmentsRef.current.set(item.id, entry);
      return entry;
    } finally {
      prefetchingRef.current.delete(item.id);
    }
  }, []);

  const prefetchNeighbour = useCallback(
    (at: number) => {
      const list = itemsRef.current;
      if (!list.length) return;
      const isActivelyListening = statusRef.current === "playing" || statusRef.current === "loading";
      for (let offset = 1; offset <= Math.min(4, list.length - 1); offset += 1) {
        const candidate = list[(at + offset) % list.length];
        if (candidate.type === "voice" && isActivelyListening) void fetchSegment(candidate);
        if (offset === 1 && candidate.type === "song") preloadFirstChunk(candidate.song);
      }
    },
    [fetchSegment, preloadFirstChunk],
  );

  const sendHeartbeat = useCallback(
    (event: "heartbeat" | "song_start" | "pause" | "session_end", songId?: string, durationDeltaSec = 0) => {
      if (typeof window === "undefined") return;
      const currentItem = itemsRef.current[indexRef.current];
      const artist = currentItem?.type === "song" ? currentItem.song.artist?.name : undefined;
      const genre = currentItem?.type === "song" ? currentItem.song.genre : undefined;
      const activeLoc = blockRef.current?.locutor;
      const payload = {
        sessionId: sessionId(),
        city: "San José Tenería",
        currentBlock: blockRef.current?.label,
        currentArtist: artist,
        locutorId: activeLoc?.id,
        locutorName: activeLoc?.name,
        genre,
        section: "radio",
        durationDeltaSec,
        state: event === "session_end" ? "ended" : statusRef.current === "paused" ? "paused" : "playing",
        songId,
        event,
      };

      if (event === "session_end" && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        try {
          const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
          navigator.sendBeacon("/api/heartbeat", blob);
          return;
        } catch {
          /* fallback fetch keepalive */
        }
      }

      void fetch("/api/heartbeat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: JSON.stringify(payload),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { sessionStatus?: ActiveSessionStatus } | null) => {
          if (typeof data?.sessionStatus?.activeListeners === "number") {
            setActiveListeners(data.sessionStatus.activeListeners);
          }
        })
        .catch(() => undefined);
    },
    [],
  );

  const fade = useCallback((gain: GainNode | null, to: number, seconds: number) => {
    const ctx = ctxRef.current;
    if (!gain || !ctx) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
    gain.gain.linearRampToValueAtTime(to, now + Math.max(seconds, 0.05));
  }, []);

  const elementFor = (which: "a" | "b") => (which === "a" ? audioARef.current : audioBRef.current);
  const gainFor = (which: "a" | "b") => (which === "a" ? gainARef.current : gainBRef.current);

  const startOn = useCallback(
    async (
      which: "a" | "b",
      url: string,
      fadeSeconds: number,
      proxyUrl?: string,
    ): Promise<{ ok: boolean; error?: string; elapsedMs?: number }> => {
      const el = elementFor(which);
      const gain = gainFor(which);
      if (!el || !gain) return { ok: false, error: "Reproductor no inicializado." };

      const started = performance.now();

      const tryPlay = async (src: string): Promise<{ ok: boolean; errName?: string }> => {
        try {
          el.crossOrigin = "anonymous";
          el.preload = "metadata";
          el.src = src;
          el.volume = 1;
          gain.gain.value = 0;
          el.load();
          await el.play();
          fade(gain, 1, fadeSeconds);
          return { ok: true };
        } catch (err) {
          return { ok: false, errName: err instanceof Error ? err.name : undefined };
        }
      };

      let origin = "";
      let isCrossOrigin = false;
      try {
        const absolute = new URL(url, window.location.href);
        origin = absolute.origin;
        isCrossOrigin = absolute.origin !== window.location.origin;
      } catch {
        /* url relativa */
      }

      const preferProxy =
        isCrossOrigin &&
        Boolean(proxyUrl) &&
        (shouldPreferAudioProxy(url) || proxyOriginsRef.current.has(origin));

      if (preferProxy && proxyUrl) {
        const proxied = await tryPlay(proxyUrl);
        if (proxied.ok) return { ok: true, elapsedMs: Math.round(performance.now() - started) };
        if (proxied.errName === "NotAllowedError") {
          return { ok: false, error: "Toca Play una vez más para iniciar el audio." };
        }
      } else {
        const direct = await tryPlay(url);
        if (direct.ok) return { ok: true, elapsedMs: Math.round(performance.now() - started) };

        if (isCrossOrigin && proxyUrl) {
          proxyOriginsRef.current.add(origin);
          const proxied = await tryPlay(proxyUrl);
          if (proxied.ok) return { ok: true, elapsedMs: Math.round(performance.now() - started) };
          if (proxied.errName === "NotAllowedError") {
            return { ok: false, error: "Toca Play una vez más para iniciar el audio." };
          }
        }
      }

      if (proxyUrl) {
        try {
          const probe = await fetch(proxyUrl, { method: "HEAD", cache: "no-store" });
          if (probe.status === 404) return { ok: false, error: "El archivo de audio no existe (HTTP 404)." };
          if (probe.status === 403) return { ok: false, error: "El link no es público (HTTP 403)." };
          if (probe.status === 422) {
            return { ok: false, error: "El enlace no apunta a un archivo de audio público válido." };
          }
        } catch {
          /* ignore */
        }
      }

      return { ok: false, error: "No se pudo reproducir el audio. Revisa el formato o disponibilidad." };
    },
    [fade],
  );

  const resolveNextPlayable = useCallback(
    async (fromIndex: number): Promise<{ item: QueueItem; index: number; segment?: SegmentEntry } | null> => {
      const list = itemsRef.current;
      if (!list.length) return null;
      let cursor = fromIndex;
      for (let hop = 0; hop < list.length; hop += 1) {
        cursor = (cursor + 1) % list.length;
        const candidate = list[cursor];
        if (candidate.type === "song") return { item: candidate, index: cursor };
        const segment = await fetchSegment(candidate);
        if (segment && !("skip" in segment)) return { item: candidate, index: cursor, segment };
      }
      return null;
    },
    [fetchSegment],
  );

  const playAt = useCallback(
    async (targetIndex: number, fadeSeconds = 0.8) => {
      const list = itemsRef.current;
      const item = list[targetIndex];
      if (!item) return;

      const which = activeRef.current;
      const other = which === "a" ? "b" : "a";

      let segment: SegmentEntry | undefined;
      if (item.type === "voice") {
        segment = await fetchSegment(item);
        if (!segment || "skip" in segment) {
          const next = await resolveNextPlayable(targetIndex);
          if (next) {
            indexRef.current = next.index;
            setIndex(next.index);
            await playAt(next.index, 0.4);
          }
          return;
        }
      }

      const url = audioUrlForItem(item, segment, qualityRef.current);
      if (!url) {
        const next = await resolveNextPlayable(targetIndex);
        if (next) {
          indexRef.current = next.index;
          setIndex(next.index);
          await playAt(next.index, 0.4);
        }
        return;
      }

      if (!ensureGraph()) {
        setEngineStatus("error");
        setWarning("El navegador no pudo iniciar el audio.");
        return;
      }

      setEngineStatus("loading");
      const proxyUrl =
        item.type === "song"
          ? `/api/audio-proxy?songId=${encodeURIComponent(item.song.id)}&quality=${qualityRef.current}`
          : undefined;
      const result = await startOn(other, url, fadeSeconds, proxyUrl);
      if (!result.ok) {
        setEngineStatus("error");
        setWarning(result.error ?? "No se pudo reproducir el audio.");
        return;
      }
      setWarning(null);
      if (typeof result.elapsedMs === "number") setStartupMs(result.elapsedMs);

      fade(gainFor(which), 0, fadeSeconds);
      window.setTimeout(() => {
        const old = elementFor(which);
        if (old && activeRef.current === other) old.pause();
      }, fadeSeconds * 1000 + 120);

      activeRef.current = other;
      indexRef.current = targetIndex;
      setIndex(targetIndex);
      setCurrent(item);

      const activeEl = elementFor(other);
      const liveDuration =
        activeEl && Number.isFinite(activeEl.duration) && activeEl.duration > 0
          ? activeEl.duration
          : item.type === "song"
            ? item.song.duration_sec
            : 0;
      setProgress({ current: activeEl?.currentTime ?? 0, duration: liveDuration });

      if (item.type === "song") {
        setVoiceText(null);
        setVoiceMode(null);
        setLastAmbientEffect(null);
        sendHeartbeat("song_start", item.song.id, 0);
        if (activeEl && Number.isFinite(activeEl.duration) && activeEl.duration >= 1) {
          applySongDuration(item.song.id, activeEl.duration);
        }
        // Carga waveform JSON ligero si la canción ya fue procesada
        if (item.song.waveform_url) {
          void fetch(item.song.waveform_url)
            .then((r) => (r.ok ? r.json() : null))
            .then((json: { peaks?: number[] } | null) => {
              if (Array.isArray(json?.peaks) && json.peaks.length > 0) {
                setWaveformPeaks(json.peaks);
              }
            })
            .catch(() => setWaveformPeaks(null));
        } else {
          setWaveformPeaks(null);
        }
      } else {
        setWaveformPeaks(null);
        const segText = segment && "text" in segment ? segment.text : null;
        const segMode = segment && "mode" in segment ? segment.mode : null;
        const fx = segment && "ambientEffect" in segment ? (segment.ambientEffect ?? null) : null;
        setVoiceText(segText);
        setVoiceMode(segMode);
        setLastAmbientEffect(fx);
        if (fx) {
          playDomesticSfxInBrowser(ctxRef.current, masterRef.current, fx);
        }
      }

      setEngineStatus("playing");
      prefetchNeighbour(targetIndex);

      // Media Session API completa para continuidad en pantalla bloqueada y móvil
      if (
        typeof navigator !== "undefined" &&
        "mediaSession" in navigator &&
        typeof MediaMetadata !== "undefined"
      ) {
        const artworkSrc =
          item.type === "song"
            ? item.song.cover_800_url || item.song.cover_url || "/icon-512.png"
            : blockRef.current?.locutor.photo_url || "/icon-512.png";
        navigator.mediaSession.metadata = new MediaMetadata(
          item.type === "song"
            ? {
                title: item.song.title,
                artist: item.song.artist?.name ?? "La Freqüencia",
                album: `La Freqüencia · ${blockRef.current?.locutor.name ?? "En llamada"}`,
                artwork: [
                  { src: artworkSrc, sizes: "512x512" },
                  { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
                ],
              }
            : {
                title: `En llamada: ${blockRef.current?.locutor.name ?? item.locutorId.toUpperCase()}`,
                artist: "La Freqüencia",
                album: "Conversación en vivo",
                artwork: [
                  { src: artworkSrc, sizes: "512x512" },
                  { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
                ],
              },
        );
      }
    },
    [
      applySongDuration,
      ensureGraph,
      fade,
      fetchSegment,
      prefetchNeighbour,
      resolveNextPlayable,
      sendHeartbeat,
      setEngineStatus,
      startOn,
    ],
  );

  const advance = useCallback(async () => {
    if (transitioningRef.current) return;
    transitioningRef.current = true;
    try {
      const next = await resolveNextPlayable(indexRef.current);
      const nextIndex = next ? next.index : (indexRef.current + 1) % Math.max(1, itemsRef.current.length);
      if (itemsRef.current[nextIndex]) await playAt(nextIndex, 0.9);
    } finally {
      transitioningRef.current = false;
    }
  }, [playAt, resolveNextPlayable]);

  const load = useCallback(async () => {
    try {
      setEngineStatus("loading");
      const storedLocutor =
        typeof window !== "undefined" ? localStorage.getItem("fq_locutor") : null;
      const query = storedLocutor ? `?locutor=${encodeURIComponent(storedLocutor)}` : "";
      const res = await fetch(`/api/queue${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar la programación.");
      const data = (await res.json()) as QueueResponse;
      itemsRef.current = data.items;
      setItems(data.items);
      setBlock(data.block);
      blockRef.current = data.block;
      setLocutores(data.locutores ?? []);
      setContext(data.context);
      setSponsor(data.sponsor);
      setEmergencyBanner(data.emergency?.emergency_banner ?? null);
      if (typeof data.songsPerIntervention === "number") {
        setSongsPerIntervention(data.songsPerIntervention);
      }
      if (typeof data.sessionStatus?.activeListeners === "number") {
        setActiveListeners(data.sessionStatus.activeListeners);
      }
      setDataMode(data.mode);
      indexRef.current = 0;
      setIndex(0);
      setCurrent(data.items[0] ?? null);
      setEngineStatus("idle");
      if (data.items[0]?.type === "song") preloadFirstChunk(data.items[0].song);
      prefetchNeighbour(0);
    } catch (error) {
      setEngineStatus("error");
      setWarning(error instanceof Error ? error.message : "Error al cargar la radio.");
    }
  }, [prefetchNeighbour, preloadFirstChunk, setEngineStatus]);

  const toggle = useCallback(() => {
    const el = elementFor(activeRef.current);
    if (!el) return;
    if (statusRef.current === "playing") {
      el.pause();
      setEngineStatus("paused");
      sendHeartbeat("pause");
      return;
    }
    if (statusRef.current === "paused") {
      ensureGraph();
      void el.play().then(() => {
        setEngineStatus("playing");
        masterVolume();
        sendHeartbeat("heartbeat", undefined, 0);
      });
      return;
    }
    if (!itemsRef.current.length) {
      void load();
      return;
    }
    ensureGraph();
    sendHeartbeat("heartbeat", undefined, 0);
    void playAt(indexRef.current, 0.55);
  }, [ensureGraph, load, masterVolume, playAt, sendHeartbeat, setEngineStatus]);

  const skip = useCallback(() => {
    void advance();
  }, [advance]);

  const previous = useCallback(() => {
    const el = elementFor(activeRef.current);
    if (el && statusRef.current === "playing" && el.currentTime > 3) {
      el.currentTime = 0;
      setProgress((p) => ({ ...p, current: 0 }));
      return;
    }
    const list = itemsRef.current;
    if (!list.length) return;
    let cursor = indexRef.current;
    for (let hop = 0; hop < list.length; hop += 1) {
      cursor = (cursor - 1 + list.length) % list.length;
      if (list[cursor]?.type === "song") {
        void playAt(cursor, 0.5);
        return;
      }
    }
  }, [playAt]);

  const playIndex = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= itemsRef.current.length) return;
      void playAt(targetIndex, 0.45);
    },
    [playAt],
  );

  const seek = useCallback((seconds: number) => {
    const el = elementFor(activeRef.current);
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const clamped = Math.min(Math.max(0, seconds), el.duration);
    el.currentTime = clamped;
    setProgress({ current: clamped, duration: el.duration });
  }, []);

  const getFrequencyData = useCallback((target: Uint8Array<ArrayBuffer>): boolean => {
    const analyser = analyserRef.current;
    if (!analyser || statusRef.current !== "playing") return false;
    analyser.getByteFrequencyData(target);
    return true;
  }, []);

  const retry = useCallback(() => {
    setWarning(null);
    void load();
  }, [load]);

  /**
   * Cambio manual de locutor (NO altera la paleta global del sitio; actualiza el
   * distintivo del locutor y reproduce la transición de relevo por llamada si hay
   * una sesión activa escuchando).
   */
  const selectLocutor = useCallback(
    (locutorId: LocutorId) => {
      const currentLocId = blockRef.current?.locutor.id;
      if (!currentLocId || locutorId === currentLocId || switchingRef.current) return;

      switchingRef.current = locutorId;
      setSwitchingLocutor(locutorId);
      try {
        localStorage.setItem("fq_locutor", locutorId);
      } catch {
        /* modo privado */
      }

      void (async () => {
        try {
          const mix = Date.now();
          const hasActivePlayback = statusRef.current === "playing" || statusRef.current === "paused";
          const queuePromise = fetch(`/api/queue?locutor=${encodeURIComponent(locutorId)}&mix=${mix}`, {
            cache: "no-store",
          });
          const dialoguePromise = hasActivePlayback
            ? fetch("/api/dialogue", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  mode: "interrupcion_cambio",
                  locutorId,
                  incoming: dialogueIdFor(locutorId),
                  outgoing: dialogueIdFor(currentLocId),
                  sessionId: sessionId(),
                }),
              })
            : Promise.resolve(null);

          const [queueResult, dialogueResult] = await Promise.allSettled([
            queuePromise,
            dialoguePromise,
          ]);

          if (queueResult.status !== "fulfilled" || !queueResult.value.ok) {
            throw new Error("No se pudo cargar el mix del locutor.");
          }

          const data = (await queueResult.value.json()) as QueueResponse;
          const nextItems = [...data.items];
          let notice: string | null = null;

          if (dialogueResult.status === "fulfilled" && dialogueResult.value && dialogueResult.value.ok) {
            const dialogue = (await dialogueResult.value.json()) as DialogueResult;
            if (!dialogue.pausedIdle && dialogue.audioUrl && dialogue.mode === "live") {
              const firstSong = nextItems.find((item) => item.type === "song");
              const transitionItem: QueueItem = {
                type: "voice",
                id: `transition-${dialogue.id}`,
                locutorId,
                nextSongId: firstSong?.type === "song" ? firstSong.song.id : "",
              };
              segmentsRef.current.set(transitionItem.id, {
                id: dialogue.id,
                locutor: locutorId,
                locutorName: dialogue.locutors.map((l) => l.name).join(" + "),
                text: dialogue.text,
                audioUrl: dialogue.audioUrl,
                mode: "live",
                sponsor: null,
                ambientEffect: dialogue.ambientEffects?.[0] ?? "signal_glitch",
                recycled: dialogue.recycled,
                clipId: dialogue.clipId,
                storageBackend: dialogue.storageBackend,
              });
              nextItems.unshift(transitionItem);
            } else if (!dialogue.pausedIdle && dialogue.notice) {
              notice = dialogue.notice;
            }
          }

          itemsRef.current = nextItems;
          setItems(nextItems);
          setBlock(data.block);
          blockRef.current = data.block;
          setLocutores(data.locutores ?? []);
          setContext(data.context);
          setSponsor(data.sponsor);
          if (typeof data.songsPerIntervention === "number") {
            setSongsPerIntervention(data.songsPerIntervention);
          }
          if (typeof data.sessionStatus?.activeListeners === "number") {
            setActiveListeners(data.sessionStatus.activeListeners);
          }
          setWarning(notice);

          if (hasActivePlayback) {
            await playAt(0, 0.55);
          } else {
            indexRef.current = 0;
            setIndex(0);
            setCurrent(nextItems[0] ?? null);
          }
        } catch (err) {
          setWarning(err instanceof Error ? err.message : "No se pudo cambiar de locutor.");
        } finally {
          switchingRef.current = null;
          setSwitchingLocutor(null);
        }
      })();
    },
    [playAt],
  );

  // Listeners permanentes en ambos decks A/B + crossfade solo en canciones (nunca corta voces)
  useEffect(() => {
    const a = audioARef.current;
    const b = audioBRef.current;
    if (!a || !b) return;

    const attach = (el: HTMLAudioElement, which: "a" | "b") => {
      const onMeta = () => {
        if (activeRef.current !== which) return;
        const item = itemsRef.current[indexRef.current];
        if (Number.isFinite(el.duration) && el.duration > 0) {
          setProgress({ current: el.currentTime, duration: el.duration });
          if (item?.type === "song") applySongDuration(item.song.id, el.duration);
        }
      };

      const onTime = () => {
        if (activeRef.current !== which) return;
        const duration = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
        setProgress({ current: el.currentTime, duration });

        // Actualiza posición en la pantalla de bloqueo móvil (Media Session)
        if (
          duration > 0 &&
          typeof navigator !== "undefined" &&
          "mediaSession" in navigator &&
          typeof navigator.mediaSession.setPositionState === "function"
        ) {
          try {
            navigator.mediaSession.setPositionState({
              duration,
              playbackRate: el.playbackRate || 1,
              position: Math.min(el.currentTime, duration),
            });
          } catch {
            /* ignorar */
          }
        }

        const item = itemsRef.current[indexRef.current];
        if (
          item?.type === "song" &&
          duration > 10 &&
          duration - el.currentTime <= 3.2 &&
          !transitioningRef.current
        ) {
          void advance();
        }
      };

      const onEnded = () => {
        if (activeRef.current !== which) return;
        void advance();
      };

      el.addEventListener("loadedmetadata", onMeta);
      el.addEventListener("durationchange", onMeta);
      el.addEventListener("timeupdate", onTime);
      el.addEventListener("ended", onEnded);

      return () => {
        el.removeEventListener("loadedmetadata", onMeta);
        el.removeEventListener("durationchange", onMeta);
        el.removeEventListener("timeupdate", onTime);
        el.removeEventListener("ended", onEnded);
      };
    };

    const detachA = attach(a, "a");
    const detachB = attach(b, "b");
    return () => {
      detachA();
      detachB();
    };
  }, [advance, applySongDuration]);

  // Continuidad en móvil: nunca pausa al cambiar pestaña o bloquear pantalla;
  // recupera AudioContext si el SO lo suspendió temporalmente y registra controles Media Session.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onVisibility = () => {
      if (statusRef.current === "playing" && ctxRef.current?.state === "suspended") {
        void ctxRef.current.resume().catch(() => undefined);
      }
    };

    // Solo libera al cerrar definitivamente la pestaña o la app del navegador
    // (nunca al bloquear pantalla o minimizar en móvil, evitando sesiones fantasma).
    const onPageHide = (event: PageTransitionEvent) => {
      if (!event.persisted) {
        sendHeartbeat("session_end");
      }
    };
    const onBeforeUnload = () => {
      sendHeartbeat("session_end");
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onBeforeUnload);

    if ("mediaSession" in navigator) {
      const safeHandler = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
        try {
          navigator.mediaSession.setActionHandler(action, fn);
        } catch {
          /* acción no soportada */
        }
      };
      safeHandler("play", () => {
        if (statusRef.current !== "playing") toggle();
      });
      safeHandler("pause", () => {
        if (statusRef.current === "playing") toggle();
      });
      safeHandler("nexttrack", () => skip());
      safeHandler("previoustrack", () => previous());
      safeHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") seek(details.seekTime);
      });
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [previous, seek, sendHeartbeat, skip, toggle]);

  // Heartbeat cada 15 s mientras está sonando (alimenta sesiones activas + Rewind por IP)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (statusRef.current === "playing") {
        sendHeartbeat("heartbeat", undefined, 15);
      }
    }, HEARTBEAT_MS);
    return () => window.clearInterval(id);
  }, [sendHeartbeat]);

  useEffect(() => {
    masterVolume();
  }, [masterVolume]);

  useEffect(() => {
    if (!initial?.items?.length) {
      void load();
    } else if (initial.items[0]?.type === "song") {
      preloadFirstChunk(initial.items[0].song);
    }
  }, [initial, load, preloadFirstChunk]);

  const setVolume = useCallback((value: number) => {
    const clamped = Math.min(1, Math.max(0, value));
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  return {
    status,
    audioRefs: { a: audioARef, b: audioBRef },
    items,
    index,
    current,
    locutor: block?.locutor ?? null,
    locutores,
    switchingLocutor,
    block,
    context,
    sponsor,
    emergencyBanner,
    voiceText,
    voiceMode,
    lastAmbientEffect,
    progress,
    volume,
    muted,
    networkQuality,
    startupMs,
    waveformPeaks,
    warning,
    activeListeners,
    songsPerIntervention,
    dataMode,
    toggle,
    skip,
    previous,
    playIndex,
    seek,
    selectLocutor,
    setVolume,
    toggleMute,
    retry,
    getFrequencyData,
  };
}
