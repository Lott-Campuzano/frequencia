"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type {
  Host,
  LocalContext,
  QueueItem,
  RadioBlock,
  SegmentResult,
  Sponsor,
} from "@/lib/types";

export type EngineStatus = "idle" | "loading" | "playing" | "paused" | "error";

export type QueueResponse = {
  items: QueueItem[];
  block: RadioBlock;
  context: LocalContext | null;
  sponsor: Sponsor | null;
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
  host: Host | null;
  block: RadioBlock | null;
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
  setVolume: (value: number) => void;
  toggleMute: () => void;
  retry: () => void;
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
  const [block, setBlock] = useState<RadioBlock | null>(initial?.block ?? null);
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
  const activeRef = useRef<"a" | "b">("a");
  const itemsRef = useRef<QueueItem[]>([]);
  const indexRef = useRef(0);
  const statusRef = useRef<EngineStatus>("idle");
  const transitioningRef = useRef(false);
  const segmentsRef = useRef<Map<string, SegmentEntry>>(new Map());
  const prefetchingRef = useRef<Set<string>>(new Set());
  const blockRef = useRef<RadioBlock | null>(initial?.block ?? null);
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
      master.connect(ctx.destination);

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
          city: "Nezahualcóyotl",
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
    async (which: "a" | "b", url: string, fadeSeconds: number): Promise<boolean> => {
      const el = elementFor(which);
      const gain = gainFor(which);
      if (!el || !gain) return false;
      try {
        const absolute = new URL(url, window.location.href);
        if (absolute.origin !== window.location.origin) {
          el.crossOrigin = "anonymous";
        } else {
          el.removeAttribute("crossorigin");
        }
        el.src = url;
        el.volume = 1;
        gain.gain.value = 0;
        await el.play();
        fade(gain, 1, fadeSeconds);
        return true;
      } catch {
        return false;
      }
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
      const ok = await startOn(other, url, fadeSeconds);
      if (!ok) {
        setEngineStatus("error");
        setWarning("No se pudo reproducir el audio. Revisa la URL del archivo.");
        return;
      }

      fade(gainFor(which), 0, fadeSeconds);
      window.setTimeout(() => {
        const old = elementFor(which);
        if (old && activeRef.current === other) old.pause();
      }, fadeSeconds * 1000 + 120);

      activeRef.current = other;
      indexRef.current = targetIndex;
      setIndex(targetIndex);
      setCurrent(item);
      setProgress({ current: 0, duration: item.type === "song" ? item.song.duration_sec : 0 });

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
                artist: item.song.artist?.name ?? "FREQUENCIA",
                album: "FREQUENCIA 140.1",
              }
            : {
                title: `${voiceModeLabel(blockRef.current)} · segmento`,
                artist: item.hostId.toUpperCase(),
                album: "FREQUENCIA 140.1",
              },
        );
        navigator.mediaSession.metadata = md;
      }
    },
    [ensureGraph, fade, fetchSegment, prefetchNeighbour, resolveNextPlayable, sendHeartbeat, setEngineStatus, startOn],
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
      const res = await fetch("/api/queue", { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar la programación.");
      const data = (await res.json()) as QueueResponse;
      itemsRef.current = data.items;
      setItems(data.items);
      setBlock(data.block);
      blockRef.current = data.block;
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
    void playAt(0, 0.6);
  }, [ensureGraph, load, masterVolume, playAt, sendHeartbeat, setEngineStatus]);

  const skip = useCallback(() => {
    void advance();
  }, [advance]);

  const retry = useCallback(() => {
    setWarning(null);
    void load();
  }, [load]);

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

  // Carga inicial
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    if (hasInitialRef.current) {
      prefetchNeighbour(0);
      return;
    }
    void load();
  }, [load, prefetchNeighbour]);

  // Progreso + crossfade
  useEffect(() => {
    const el = elementFor(activeRef.current);
    if (!el) return;

    const onTime = () => {
      if (!el.duration || Number.isNaN(el.duration)) return;
      setProgress({ current: el.currentTime, duration: el.duration });
      if (statusRef.current !== "playing" || transitioningRef.current) return;
      const remaining = el.duration - el.currentTime;
      if (el.duration > 12 && remaining <= 3.4 && remaining > 0) {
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
      void advance();
    };

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
    };
  }, [advance, current]);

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
    return () => {
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
      navigator.mediaSession.setActionHandler("nexttrack", null);
    };
  }, [skip, toggle]);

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
    setVolume: changeVolume,
    toggleMute,
    retry,
  };
}

export function voiceModeLabel(block: RadioBlock | null): string {
  return block?.label ?? "FREQUENCIA";
}
