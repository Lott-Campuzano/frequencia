"use client";

/**
 * Motor de reproducción de La Freqüencia en el navegador (React + HTML5 Audio + Web Audio API).
 *
 * Por qué usa dos decks (`audioA` y `audioB`) conectados a un grafo Web Audio:
 * - Dos elementos `<audio>` con `GainNode` individuales permiten hacer *crossfade*
 *   suave (~0.9 s) entre canciones y cortes de voz sin silencios bruscos, mientras un
 *   `AnalyserNode` compartido alimenta el espectrograma en tiempo real por
 *   `requestAnimationFrame` sin disparar re-renders de React.
 *
 * Decisiones clave y errores reales que resuelve:
 * 1. Listeners en ambos decks A/B: ambos elementos escuchan permanentemente
 *    `loadedmetadata`, `durationchange`, `timeupdate` y `ended`, filtrando por
 *    `activeRef.current === which`. Esto evita un bug histórico donde al iniciar la
 *    primera pista en el deck B los eventos quedaban pegados al deck A (barra congelada
 *    en `0:00 / 0:30`).
 * 2. Fallback inteligente a `/api/audio-proxy`: los enlaces de Drive/Dropbox/OneDrive
 *    entran directo al proxy *same-origin*; los de Cloudflare R2 u otros CDN intentan
 *    reproducción directa primero y, si falta CORS, caen al proxy recordando ese origen.
 * 3. Precarga y auto-curación de duración: antes de pulsar Play, las canciones externas
 *    con duración por defecto (`<= 1` o `30` s) consultan `POST /api/songs/duration`
 *    (con respaldo `<audio preload="metadata">`).
 * 4. Pre-generación de voz: mientras suena la música, el motor pide por adelantado el
 *    siguiente corte de voz (hasta 4 lugares adelante) para evitar silencios al cerrar
 *    el bloque de 3 canciones.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { shouldPreferAudioProxy } from "@/lib/audio-meta";
import type {
  DialogueLocutorId,
  DialogueResult,
  HostId,
  HostSummary,
  LocalContext,
  PublicBlock,
  QueueItem,
  SegmentResult,
  Sponsor,
} from "@/lib/types";

export type EngineStatus = "idle" | "loading" | "playing" | "paused" | "error";

export type QueueResponse = {
  items: QueueItem[];
  block: PublicBlock;
  hosts?: HostSummary[];
  context: LocalContext | null;
  sponsor: Sponsor | null;
  mode: "supabase" | "local";
};

const HOST_LOCUTOR: Record<HostId, DialogueLocutorId> = {
  xander: "locutor_1",
  sari: "locutor_2",
  jai: "locutor_3",
  bry: "locutor_4",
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
  host: HostSummary | null;
  hosts: HostSummary[];
  switchingHost: HostId | null;
  block: PublicBlock | null;
  context: LocalContext | null;
  sponsor: Sponsor | null;
  voiceText: string | null;
  voiceMode: "live" | "demo" | null;
  progress: { current: number; duration: number };
  volume: number;
  muted: boolean;
  warning: string | null;
  dataMode: "supabase" | "local";
  toggle: () => void;
  skip: () => void;
  previous: () => void;
  playIndex: (targetIndex: number) => void;
  seek: (seconds: number) => void;
  selectHost: (hostId: HostId) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  retry: () => void;
  getFrequencyData: (target: Uint8Array<ArrayBuffer>) => boolean;
};

const HEARTBEAT_MS = 15000;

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

function audioUrl(item: QueueItem, segment: SegmentEntry | undefined): string | null {
  if (item.type === "song") return item.song.file_url;
  if (segment && "audioUrl" in segment) return segment.audioUrl;
  return null;
}

export function useRadioEngine(initial?: QueueResponse): RadioEngine {
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [items, setItems] = useState<QueueItem[]>(initial?.items ?? []);
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState<QueueItem | null>(initial?.items[0] ?? null);
  const [hosts, setHosts] = useState<HostSummary[]>(initial?.hosts ?? []);
  const [switchingHost, setSwitchingHost] = useState<HostId | null>(null);
  const [block, setBlock] = useState<PublicBlock | null>(initial?.block ?? null);
  const [context, setContext] = useState<LocalContext | null>(initial?.context ?? null);
  const [sponsor, setSponsor] = useState<Sponsor | null>(initial?.sponsor ?? null);
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<"live" | "demo" | null>(null);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [volume, setVolumeState] = useState(0.82);
  const [muted, setMuted] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [dataMode, setDataMode] = useState<"supabase" | "local">(initial?.mode ?? "local");

  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainARef = useRef<GainNode | null>(null);
  const gainBRef = useRef<GainNode | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const activeRef = useRef<"a" | "b">("a");
  const itemsRef = useRef<QueueItem[]>([]);
  const indexRef = useRef(0);
  const statusRef = useRef<EngineStatus>("idle");
  const transitioningRef = useRef(false);
  const switchingHostRef = useRef<HostId | null>(null);
  const segmentsRef = useRef<Map<string, SegmentEntry>>(new Map());
  const prefetchingRef = useRef<Set<string>>(new Set());
  const blockRef = useRef<PublicBlock | null>(initial?.block ?? null);
  const proxyOriginsRef = useRef<Set<string>>(new Set());
  const syncedDurationsRef = useRef<Set<string>>(new Set());
  const probedSongsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const hasInitialRef = useRef(Boolean(initial));
  if (itemsRef.current.length === 0 && initial?.items.length) {
    itemsRef.current = initial.items;
    blockRef.current = initial.block;
  }

  const setEngineStatus = useCallback((next: EngineStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  /**
   * Actualiza la duración real de una canción en la cola local y, si difiere de
   * la guardada en base de datos, dispara la verificación en servidor para curarla.
   */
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

  const fetchSegment = useCallback(async (item: QueueItem): Promise<SegmentEntry | undefined> => {
    if (item.type !== "voice") return undefined;
    const cached = segmentsRef.current.get(item.id);
    if (cached) return cached;
    if (prefetchingRef.current.has(item.id)) return undefined;

    prefetchingRef.current.add(item.id);
    try {
      // Primero el diálogo de dos locutores. Si las claves no están puestas,
      // cae al segmento de un solo host de siempre (modo demo incluido).
      try {
        const dialogueRes = await fetch("/api/dialogue", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            mode: "rutina_libre",
            hostId: item.hostId,
            nextSongId: item.nextSongId,
            previousSongId: item.previousSongId,
          }),
        });
        if (dialogueRes.ok) {
          const dialogue = (await dialogueRes.json()) as DialogueResult;
          if (dialogue.audioUrl && dialogue.mode === "live") {
            const entry: SegmentResult = {
              id: dialogue.id,
              host: item.hostId,
              hostName: dialogue.locutors.map((locutor) => locutor.name).join(" + "),
              text: dialogue.text,
              audioUrl: dialogue.audioUrl,
              mode: "live",
              sponsor: null,
            };
            segmentsRef.current.set(item.id, entry);
            if (dialogue.notice) setWarning(dialogue.notice);
            return entry;
          }
        }
      } catch {
        /* fallback al segmento clásico */
      }

      const res = await fetch("/api/segment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          hostId: item.hostId,
          nextSongId: item.nextSongId,
          previousSongId: item.previousSongId,
        }),
      });
      const data = (await res.json()) as SegmentResult & { error?: string };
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
      // La voz que cierra el bloque está hasta 3 pistas adelante: se genera
      // mientras suena la música para no dejar silencio al terminar el bloque.
      for (let offset = 1; offset <= Math.min(4, list.length - 1); offset += 1) {
        const candidate = list[(at + offset) % list.length];
        if (candidate.type === "voice") void fetchSegment(candidate);
      }
    },
    [fetchSegment],
  );

  const sendHeartbeat = useCallback(
    (event: "heartbeat" | "song_start" | "pause", songId?: string) => {
      if (typeof window === "undefined") return;
      const currentItem = itemsRef.current[indexRef.current];
      const artist =
        currentItem?.type === "song" ? currentItem.song.artist?.name : undefined;
      void fetch("/api/heartbeat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          sessionId: sessionId(),
          city: "San José Tenería",
          currentBlock: blockRef.current?.label,
          currentArtist: artist,
          state: statusRef.current === "paused" ? "paused" : "playing",
          songId,
          event,
        }),
      }).catch(() => undefined);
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

  const elementFor = (which: "a" | "b") =>
    which === "a" ? audioARef.current : audioBRef.current;
  const gainFor = (which: "a" | "b") =>
    which === "a" ? gainARef.current : gainBRef.current;

  const startOn = useCallback(
    async (
      which: "a" | "b",
      url: string,
      fadeSeconds: number,
      proxyUrl?: string,
    ): Promise<{ ok: boolean; error?: string }> => {
      const el = elementFor(which);
      const gain = gainFor(which);
      if (!el || !gain) return { ok: false, error: "Reproductor no inicializado." };

      const tryPlay = async (src: string): Promise<{ ok: boolean; errName?: string }> => {
        try {
          el.crossOrigin = "anonymous";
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

      // Si el proveedor bloquea CORS/enlaces compartidos (Drive, Dropbox, OneDrive)
      // o ya falló antes, vamos directo al proxy same-origin.
      const preferProxy =
        isCrossOrigin &&
        Boolean(proxyUrl) &&
        (shouldPreferAudioProxy(url) || proxyOriginsRef.current.has(origin));

      if (preferProxy && proxyUrl) {
        const proxied = await tryPlay(proxyUrl);
        if (proxied.ok) return { ok: true };
        if (proxied.errName === "NotAllowedError") {
          return { ok: false, error: "Toca Play una vez más para iniciar el audio." };
        }
      } else {
        const direct = await tryPlay(url);
        if (direct.ok) return { ok: true };

        if (isCrossOrigin && proxyUrl) {
          proxyOriginsRef.current.add(origin);
          const proxied = await tryPlay(proxyUrl);
          if (proxied.ok) return { ok: true };
          if (proxied.errName === "NotAllowedError") {
            return { ok: false, error: "Toca Play una vez más para iniciar el audio." };
          }
        }
      }

      // Diagnóstico puntual si el archivo remoto devolvió 404/403/422.
      if (proxyUrl) {
        try {
          const probe = await fetch(proxyUrl, { method: "HEAD", cache: "no-store" });
          if (probe.status === 404) {
            return {
              ok: false,
              error: "El archivo de audio no existe en esa URL (HTTP 404). Revisa el enlace.",
            };
          }
          if (probe.status === 403) {
            return {
              ok: false,
              error: "Acceso denegado al archivo (HTTP 403). Verifica que el archivo sea público.",
            };
          }
          if (probe.status === 422) {
            return {
              ok: false,
              error: "El enlace devolvió una página web en vez de audio. Verifica que el archivo sea público y directo.",
            };
          }
          if (!probe.ok) {
            return {
              ok: false,
              error: `No se pudo leer el audio remoto (HTTP ${probe.status}). Revisa la URL del archivo.`,
            };
          }
        } catch {
          /* ignore */
        }
      }

      return { ok: false, error: "No se pudo reproducir el audio. Revisa la URL o el formato del archivo." };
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
        // Si falta bio o falla el generador, se salta la voz y sigue la música.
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

      const url = audioUrl(item, segment);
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
        item.type === "song" ? `/api/audio-proxy?songId=${encodeURIComponent(item.song.id)}` : undefined;
      const result = await startOn(other, url, fadeSeconds, proxyUrl);
      if (!result.ok) {
        setEngineStatus("error");
        setWarning(result.error ?? "No se pudo reproducir el audio. Revisa la URL del archivo.");
        return;
      }
      setWarning(null);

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
      if (item.type === "song" && activeEl && Number.isFinite(activeEl.duration) && activeEl.duration >= 1) {
        applySongDuration(item.song.id, activeEl.duration);
      }

      if (item.type === "voice") {
        setVoiceText(segment && "text" in segment ? segment.text : null);
        setVoiceMode(segment && "mode" in segment ? segment.mode : null);
      } else {
        setVoiceText(null);
        setVoiceMode(null);
        sendHeartbeat("song_start", item.song.id);
      }

      setEngineStatus("playing");
      prefetchNeighbour(targetIndex);

      if (
        typeof navigator !== "undefined" &&
        "mediaSession" in navigator &&
        typeof MediaMetadata !== "undefined"
      ) {
        const md = new MediaMetadata(
          item.type === "song"
            ? {
                title: item.song.title,
                artist: item.song.artist?.name ?? "La Freqüencia",
                album: "La Freqüencia",
              }
            : {
                title: `${voiceModeLabel(blockRef.current)} · segmento`,
                artist: item.hostId.toUpperCase(),
                album: "La Freqüencia",
              },
        );
        navigator.mediaSession.metadata = md;
      }
    },
    [applySongDuration, ensureGraph, fade, fetchSegment, prefetchNeighbour, resolveNextPlayable, sendHeartbeat, setEngineStatus, startOn],
  );

  const nextPlayableIndex = useCallback(async () => {
    const list = itemsRef.current;
    if (!list.length) return -1;
    const next = await resolveNextPlayable(indexRef.current);
    if (next) return next.index;
    return (indexRef.current + 1) % list.length;
  }, [resolveNextPlayable]);

  const advance = useCallback(async () => {
    if (transitioningRef.current) return;
    transitioningRef.current = true;
    try {
      const nextIndex = await nextPlayableIndex();
      if (nextIndex >= 0) await playAt(nextIndex, 0.9);
    } finally {
      transitioningRef.current = false;
    }
  }, [nextPlayableIndex, playAt]);

  const load = useCallback(async () => {
    try {
      setEngineStatus("loading");
      const storedHost =
        typeof window !== "undefined" ? localStorage.getItem("fq_host") : null;
      const query = storedHost ? `?host=${encodeURIComponent(storedHost)}` : "";
      const res = await fetch(`/api/queue${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar la programación.");
      const data = (await res.json()) as QueueResponse;
      itemsRef.current = data.items;
      setItems(data.items);
      setBlock(data.block);
      blockRef.current = data.block;
      setHosts(data.hosts ?? []);
      setContext(data.context);
      setSponsor(data.sponsor);
      setDataMode(data.mode);
      indexRef.current = 0;
      setIndex(0);
      setCurrent(data.items[0] ?? null);
      setEngineStatus("idle");
      if (data.items[0]?.type === "voice") void fetchSegment(data.items[0]);
      prefetchNeighbour(0);
    } catch (error) {
      setEngineStatus("error");
      setWarning(error instanceof Error ? error.message : "Error al cargar la radio.");
    }
  }, [fetchSegment, prefetchNeighbour, setEngineStatus]);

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
      });
      return;
    }
    if (!itemsRef.current.length) {
      void load();
      return;
    }
    ensureGraph();
    void playAt(indexRef.current, 0.6);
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
      const list = itemsRef.current;
      if (targetIndex < 0 || targetIndex >= list.length) return;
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
   * Cambio manual de locutor:
   * 1. Pide un mix nuevo del host elegido.
   * 2. Genera (si se puede) el clip de interrupción de 12–25 s.
   * 3. Deja el clip al frente de la cola y arranca el mix nuevo.
   */
  const selectHost = useCallback(
    (hostId: HostId) => {
      const currentHost = blockRef.current?.host.id;
      if (!currentHost || hostId === currentHost || switchingHostRef.current) return;

      switchingHostRef.current = hostId;
      setSwitchingHost(hostId);
      if (typeof document !== "undefined") {
        document.documentElement.dataset.host = hostId;
      }
      try {
        localStorage.setItem("fq_host", hostId);
      } catch {
        /* modo privado */
      }

      void (async () => {
        try {
          const mix = Date.now();
          const [queueResult, dialogueResult] = await Promise.allSettled([
            fetch(`/api/queue?host=${encodeURIComponent(hostId)}&mix=${mix}`, {
              cache: "no-store",
            }),
            fetch("/api/dialogue", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                mode: "interrupcion_cambio",
                hostId,
                incoming: HOST_LOCUTOR[hostId],
                outgoing: HOST_LOCUTOR[currentHost],
              }),
            }),
          ]);

          if (queueResult.status !== "fulfilled" || !queueResult.value.ok) {
            throw new Error("No se pudo cargar el mix del locutor.");
          }

          const data = (await queueResult.value.json()) as QueueResponse;
          const nextItems = [...data.items];
          let notice: string | null = null;

          if (dialogueResult.status === "fulfilled" && dialogueResult.value.ok) {
            const dialogue = (await dialogueResult.value.json()) as DialogueResult;
            if (dialogue.audioUrl && dialogue.mode === "live") {
              const firstSong = nextItems.find((item) => item.type === "song");
              const transitionItem: QueueItem = {
                type: "voice",
                id: `transition-${dialogue.id}`,
                hostId,
                nextSongId: firstSong?.type === "song" ? firstSong.song.id : "",
                previousSongId: "",
              };
              segmentsRef.current.set(transitionItem.id, {
                id: dialogue.id,
                host: hostId,
                hostName: dialogue.locutors.map((locutor) => locutor.name).join(" + "),
                text: dialogue.text,
                audioUrl: dialogue.audioUrl,
                mode: "live",
                sponsor: null,
              });
              nextItems.unshift(transitionItem);
            } else if (dialogue.notice) {
              notice = dialogue.notice;
            }
          }

          itemsRef.current = nextItems;
          setItems(nextItems);
          setBlock(data.block);
          blockRef.current = data.block;
          setHosts(data.hosts ?? []);
          setContext(data.context);
          setSponsor(data.sponsor);
          setDataMode(data.mode);
          setWarning(notice);
          indexRef.current = 0;
          setIndex(0);
          setCurrent(nextItems[0] ?? null);
          try {
            localStorage.setItem("fq_host", hostId);
          } catch {
            /* modo privado */
          }
          prefetchNeighbour(0);
          await playAt(0, 0.4);
        } catch (error) {
          setWarning(
            error instanceof Error ? error.message : "No se pudo cambiar de locutor.",
          );
        } finally {
          switchingHostRef.current = null;
          setSwitchingHost(null);
        }
      })();
    },
    [playAt, prefetchNeighbour],
  );

  const changeVolume = useCallback(
    (value: number) => {
      const clamped = Math.min(1, Math.max(0, value));
      setVolumeState(clamped);
      if (masterRef.current && ctxRef.current) {
        masterRef.current.gain.setTargetAtTime(
          muted ? 0 : clamped,
          ctxRef.current.currentTime,
          0.05,
        );
      }
    },
    [muted],
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (masterRef.current && ctxRef.current) {
        masterRef.current.gain.setTargetAtTime(
          next ? 0 : volume,
          ctxRef.current.currentTime,
          0.05,
        );
      }
      return next;
    });
  }, [volume]);

  // Carga inicial (si el usuario ya había elegido otro locutor, carga su mix)
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const storedHost =
      typeof window !== "undefined" ? localStorage.getItem("fq_host") : null;
    const validStored =
      storedHost === "xander" ||
      storedHost === "sari" ||
      storedHost === "jai" ||
      storedHost === "bry"
        ? storedHost
        : null;
    if (hasInitialRef.current && (!validStored || validStored === blockRef.current?.host.id)) {
      prefetchNeighbour(0);
      return;
    }
    void load();
  }, [load, prefetchNeighbour]);

  // Sincroniza el color de acento global según el locutor activo
  useEffect(() => {
    if (typeof document === "undefined" || !block?.host.id) return;
    document.documentElement.dataset.host = block.host.id;
  }, [block?.host.id]);

  // Progreso + metadatos de duración + crossfade (escucha ambos decks A/B para no perder eventos al alternar)
  useEffect(() => {
    const a = audioARef.current;
    const b = audioBRef.current;
    const decks: { which: "a" | "b"; el: HTMLAudioElement }[] = [];
    if (a) decks.push({ which: "a", el: a });
    if (b) decks.push({ which: "b", el: b });
    if (!decks.length) return;

    const cleanups = decks.map(({ which, el }) => {
      const readSafeDuration = (): number => {
        if (Number.isFinite(el.duration) && el.duration > 0) return el.duration;
        const activeItem = itemsRef.current[indexRef.current];
        return activeItem?.type === "song" ? activeItem.song.duration_sec : 0;
      };

      const onMeta = () => {
        if (activeRef.current !== which) return;
        const dur = readSafeDuration();
        if (dur > 0) {
          setProgress({ current: el.currentTime || 0, duration: dur });
        }
        const activeItem = itemsRef.current[indexRef.current];
        if (
          activeItem?.type === "song" &&
          Number.isFinite(el.duration) &&
          el.duration >= 1
        ) {
          applySongDuration(activeItem.song.id, el.duration);
        }
      };

      const onTime = () => {
        if (activeRef.current !== which) return;
        const dur = readSafeDuration();
        setProgress({ current: el.currentTime || 0, duration: dur });

        const activeItem = itemsRef.current[indexRef.current];
        if (
          activeItem?.type === "song" &&
          Number.isFinite(el.duration) &&
          el.duration >= 1 &&
          Math.abs(el.duration - activeItem.song.duration_sec) >= 2
        ) {
          applySongDuration(activeItem.song.id, el.duration);
        }

        if (statusRef.current !== "playing" || transitioningRef.current) return;
        // El crossfade anticipado (3.4 s) solo aplica a canciones con cierre musical.
        // En intervenciones/transiciones de voz dejamos que el locutor termine su frase
        // hasta `ended` para no amputar los últimos 2–3 segundos al anunciar la siguiente rola.
        if (activeItem?.type !== "song") return;
        if (!Number.isFinite(el.duration) || el.duration <= 12) return;
        const remaining = el.duration - el.currentTime;
        if (remaining <= 3.4 && remaining > 0) {
          const list = itemsRef.current;
          const next = list[(indexRef.current + 1) % Math.max(list.length, 1)];
          if (!next) return;
          if (next.type === "song") {
            void advance();
          } else {
            const cached = segmentsRef.current.get(next.id);
            if (cached && !("skip" in cached) && cached.audioUrl) void advance();
          }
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
    });

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [advance, applySongDuration]);

  // Precarga automática de duración para enlaces externos (R2, Drive, Dropbox, etc.) antes de dar Play
  useEffect(() => {
    if (typeof window === "undefined" || !items.length) return;
    let cancelled = false;

    const candidates: { id: string; duration_sec: number }[] = [];
    const seen = new Set<string>();
    for (const entry of items) {
      if (entry.type !== "song") continue;
      const { id, file_url, duration_sec } = entry.song;
      if (seen.has(id) || probedSongsRef.current.has(id)) continue;
      if (!/^https?:\/\//i.test(file_url)) continue;
      // Precargamos solo canciones con duración sospechosa de default (<= 1 o 30s)
      if (duration_sec <= 1 || duration_sec === 30) {
        seen.add(id);
        candidates.push({ id, duration_sec });
      }
    }

    if (!candidates.length) return;

    const probeBrowserMeta = (songId: string): Promise<number | null> =>
      new Promise((resolve) => {
        const audio = new Audio();
        audio.preload = "metadata";
        const timeout = window.setTimeout(() => {
          audio.src = "";
          resolve(null);
        }, 6000);
        audio.addEventListener(
          "loadedmetadata",
          () => {
            window.clearTimeout(timeout);
            const dur =
              Number.isFinite(audio.duration) && audio.duration >= 1
                ? Math.round(audio.duration)
                : null;
            audio.src = "";
            resolve(dur);
          },
          { once: true },
        );
        audio.addEventListener(
          "error",
          () => {
            window.clearTimeout(timeout);
            resolve(null);
          },
          { once: true },
        );
        audio.src = `/api/audio-proxy?songId=${encodeURIComponent(songId)}`;
      });

    void (async () => {
      for (const song of candidates.slice(0, 6)) {
        if (cancelled) break;
        probedSongsRef.current.add(song.id);
        try {
          const res = await fetch("/api/songs/duration", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ songId: song.id }),
          });
          if (cancelled) break;
          if (res.ok) {
            const data = (await res.json()) as { durationSec?: number; updated?: boolean };
            if (data.durationSec && data.durationSec !== song.duration_sec) {
              applySongDuration(song.id, data.durationSec, false);
              continue;
            }
          }
        } catch {
          /* fallback a metadatos del navegador */
        }

        // Si el servidor no pudo detectar el códec por cabecera, el navegador lee el encabezado vía proxy
        if (!cancelled) {
          const browserDur = await probeBrowserMeta(song.id);
          if (!cancelled && browserDur && browserDur !== song.duration_sec) {
            applySongDuration(song.id, browserDur, false);
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [items, applySongDuration]);

  // Heartbeat
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (statusRef.current === "playing") sendHeartbeat("heartbeat");
    }, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [sendHeartbeat]);

  // Media Session
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.setActionHandler("play", () => {
      if (statusRef.current !== "playing") toggle();
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      if (statusRef.current === "playing") toggle();
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => skip());
    navigator.mediaSession.setActionHandler("previoustrack", () => previous());
    return () => {
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
      navigator.mediaSession.setActionHandler("nexttrack", null);
      navigator.mediaSession.setActionHandler("previoustrack", null);
    };
  }, [previous, skip, toggle]);

  // Limpieza
  useEffect(() => {
    return () => {
      void ctxRef.current?.close().catch(() => undefined);
    };
  }, []);

  return {
    status,
    audioRefs: {
      a: audioARef as RefObject<HTMLAudioElement | null>,
      b: audioBRef as RefObject<HTMLAudioElement | null>,
    },
    items,
    index,
    current,
    host: block?.host ?? null,
    hosts,
    switchingHost,
    block,
    context,
    sponsor,
    voiceText,
    voiceMode,
    progress,
    volume,
    muted,
    warning,
    dataMode,
    toggle,
    skip,
    previous,
    playIndex,
    seek,
    selectHost,
    setVolume: changeVolume,
    toggleMute,
    retry,
    getFrequencyData,
  };
}

export function voiceModeLabel(block: PublicBlock | null): string {
  return block?.label ?? "La Frequencia";
}
