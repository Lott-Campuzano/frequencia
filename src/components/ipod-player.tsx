"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  LocutorSealBadge,
  SOFT_SPRING,
  TACTILE_SPRING,
  TactileButton,
} from "@/design-system/primitives";
import { CoverArt } from "./cover-art";
import { ExternalMiniPlayerTrigger } from "./external-mini-player";
import {
  MicIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  SkipIcon,
  VolumeIcon,
} from "./icons";
import { useRadio } from "./player-provider";
import { Spectrogram } from "./spectrogram";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function locutorPhotoSrc(locutorId: string | undefined, photoUrl?: string | null): string {
  if (photoUrl) return photoUrl;
  return `/locutores/${locutorId || "xander"}-square.jpg`;
}

/**
 * Reproductor principal táctil estilo consola / iPod Classic (v3.0.0):
 * - Mantiene estrictamente la estructura izquierda (información + espectrograma + controles)
 *   y derecha (carátula WebP optimizada o retrato del locutor en llamada).
 * - Incorpora físicas elásticas con Framer Motion, nuevo distintivo `LocutorSealBadge`,
 *   indicador de bitrate adaptativo (<800ms) y botón de mini ventana externa PiP cuando el
 *   navegador lo soporta.
 */
export function IpodPlayer() {
  const {
    current,
    status,
    toggle,
    skip,
    previous,
    seek,
    progress,
    volume,
    muted,
    setVolume,
    toggleMute,
    voiceText,
    locutor,
    networkQuality,
    startupMs,
    emergencyBanner,
    warning,
    dataMode,
  } = useRadio();

  const [imgError, setImgError] = useState(false);

  const isVoice = current?.type === "voice";
  const song = current?.type === "song" ? current.song : null;
  const artist = song?.artist ?? null;

  // Prioriza siempre la portada WebP optimizada (cover_800_url) antes que cualquier fallback
  const songCoverUrl = !isVoice ? song?.cover_800_url || song?.cover_url || null : null;
  const locutorPhoto = locutorPhotoSrc(locutor?.id, locutor?.photo_url);

  useEffect(() => {
    setImgError(false);
  }, [songCoverUrl, locutorPhoto, isVoice, song?.id]);

  const title = isVoice
    ? `En llamada: ${locutor?.name ?? "Locutor"}`
    : (song?.title ?? "La Freqüencia");

  const subtitle = isVoice
    ? `${locutor?.block_hours || "Al aire"} · desde casa`
    : artist
      ? `${artist.name} · ${artist.city}`
      : "Dale play para sintonizar";

  const duration = progress.duration || song?.duration_sec || 0;
  const currentSec = Math.min(progress.current, duration || progress.current);
  const percent = duration > 0 ? Math.min(100, (currentSec / duration) * 100) : 0;

  const statusText =
    status === "playing"
      ? isVoice
        ? "Locutor en llamada"
        : "Sonando"
      : status === "loading"
        ? "Conectando…"
        : status === "paused"
          ? "En pausa"
          : status === "error"
            ? "Sin señal"
            : "Listo";

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SOFT_SPRING}
      aria-label="Reproductor principal de La Freqüencia"
      className="ipod-chassis p-4 sm:p-6"
    >
      {emergencyBanner ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-signal/50 bg-signal/10 px-3.5 py-2 text-xs font-medium text-paper"
        >
          {emergencyBanner}
        </div>
      ) : null}

      {/* Barra superior con estado en llamada, distintivo del locutor y controles rápidos */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "playing" ? "bg-signal animate-pulse-live" : "bg-line-strong"
            }`}
            aria-hidden="true"
          />
          <span className="font-medium text-paper">{statusText}</span>
          {locutor ? (
            <LocutorSealBadge
              symbol={locutor.badge_symbol}
              color={locutor.badge_color}
              name={locutor.name}
              active={status === "playing"}
              isPermanent={locutor.is_permanent}
              compact
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {song?.genre && !isVoice ? <span>{song.genre}</span> : null}
          <span
            className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px]"
            title="Bitrate adaptativo según calidad de conexión"
          >
            {networkQuality === "low" ? "96k" : "128k"}
            {startupMs !== null ? ` · ${startupMs}ms` : ""}
          </span>
          {dataMode === "local" ? (
            <span className="rounded-full border border-line px-2 py-0.5 text-[10px]">Demo</span>
          ) : null}
          <ExternalMiniPlayerTrigger />
        </div>
      </div>

      {/* Estructura fiel: Izquierda (datos, onda, controles táctiles) · Derecha (carátula o retrato) */}
      <div className="grid items-center gap-6 md:grid-cols-12">
        <div className="flex flex-col gap-4 md:col-span-7">
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-bold leading-tight text-paper sm:text-4xl">
              {title}
            </h1>
            <p className="mt-1 truncate text-sm text-muted">{subtitle}</p>
          </div>

          <Spectrogram isVoice={isVoice} />

          <div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={duration > 0 ? currentSec : 0}
              onChange={(event) => seek(Number(event.target.value))}
              disabled={isVoice || duration <= 0 || status === "idle"}
              aria-label="Progreso de reproducción"
              className="input-range w-full disabled:cursor-default disabled:opacity-70"
              style={{
                background: `linear-gradient(to right, var(--signal) ${percent}%, var(--line-strong) ${percent}%)`,
              }}
            />
            <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-muted">
              <span>{formatTime(currentSec)}</span>
              <span>{isVoice ? "Llamada en vivo" : formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <TactileButton
                variant="hardware"
                size="icon"
                onClick={previous}
                className="rounded-full"
                aria-label="Canción anterior"
              >
                <PrevIcon className="h-4 w-4" />
              </TactileButton>

              <motion.button
                type="button"
                whileHover={{ scale: 1.07, y: -1 }}
                whileTap={{ scale: 0.91, y: 1.5 }}
                transition={TACTILE_SPRING}
                onClick={toggle}
                className="grid h-12 w-12 place-items-center rounded-full bg-signal text-[var(--on-signal)] shadow-lg"
                style={{ boxShadow: "0 6px 20px rgb(var(--signal-rgb) / 0.36)" }}
                aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
              >
                {status === "playing" ? (
                  <PauseIcon className="h-5 w-5" />
                ) : (
                  <PlayIcon className="ml-0.5 h-5 w-5" />
                )}
              </motion.button>

              <TactileButton
                variant="hardware"
                size="icon"
                onClick={skip}
                className="rounded-full"
                aria-label="Siguiente canción"
              >
                <SkipIcon className="h-4 w-4" />
              </TactileButton>
            </div>

            <div className="flex items-center gap-2">
              <TactileButton
                variant="ghost"
                size="sm"
                onClick={toggleMute}
                className="h-9 w-9 p-0"
                aria-label={muted ? "Activar sonido" : "Silenciar"}
              >
                {muted ? <MuteIcon className="h-4 w-4" /> : <VolumeIcon className="h-4 w-4" />}
              </TactileButton>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(event) => setVolume(Number(event.target.value))}
                className="input-range w-24"
                aria-label="Volumen"
              />
            </div>
          </div>

          {isVoice && voiceText ? (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-line bg-surface-2/70 px-3.5 py-2.5 text-xs leading-relaxed text-paper-dim"
            >
              <MicIcon className="mr-1.5 inline h-3.5 w-3.5 text-signal" />
              {voiceText}
            </motion.p>
          ) : null}

          {warning ? (
            <p className="text-xs text-signal" role="status">
              {warning}
            </p>
          ) : null}
        </div>

        <div className="md:col-span-5">
          <motion.div
            whileHover={{ scale: 1.015 }}
            transition={SOFT_SPRING}
            className="relative mx-auto aspect-square w-full max-w-[268px] overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-md"
          >
            {isVoice ? (
              <>
                <img
                  src={imgError ? `/locutores/${locutor?.id || "xander"}-square.jpg` : locutorPhoto}
                  alt={`Foto de ${locutor?.name ?? "locutor"}`}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-top"
                />
                <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-paper backdrop-blur">
                  <MicIcon className="h-3 w-3 text-signal" />
                  {locutor?.name ?? "Locutor"} en llamada
                </span>
              </>
            ) : songCoverUrl && !imgError ? (
              <img
                src={songCoverUrl}
                alt={`Carátula de ${song?.title ?? "canción"}`}
                loading="eager"
                fetchPriority="high"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <CoverArt
                name={`${song?.title ?? "La Freqüencia"} ${artist?.name ?? ""}`}
                title={`Carátula de ${song?.title ?? "La Freqüencia"}`}
                className="h-full w-full"
              />
            )}
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}
