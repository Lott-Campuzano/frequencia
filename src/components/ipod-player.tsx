"use client";

import { useEffect, useState } from "react";
import { useRadio } from "./player-provider";
import { CoverArt } from "./cover-art";
import { Spectrogram } from "./spectrogram";
import {
  MicIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  SkipIcon,
  VolumeIcon,
} from "./icons";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function hostPhotoSrc(hostId: string | undefined, photoUrl?: string | null): string {
  if (photoUrl) return photoUrl;
  return `/hosts/${hostId || "xander"}-square.jpg`;
}

/**
 * Reproductor principal estilo iPod Classic:
 * - Izquierda: canción en reproducción, espectrograma en vivo, barra de progreso y controles.
 * - Derecha: carátula (autogenerada si la canción no tiene imagen) o fotografía del locutor cuando habla.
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
    host,
    warning,
    dataMode,
  } = useRadio();

  const [imgError, setImgError] = useState(false);

  const isVoice = current?.type === "voice";
  const song = current?.type === "song" ? current.song : null;
  const artist = song?.artist ?? null;

  const songCoverUrl = !isVoice ? song?.cover_url ?? null : null;
  const hostPhoto = hostPhotoSrc(host?.id, host?.photo_url);

  // Reinicia el estado de error al cambiar de canción o locutor.
  useEffect(() => {
    setImgError(false);
  }, [songCoverUrl, hostPhoto, isVoice, song?.id]);

  const title = isVoice
    ? `Habla ${host?.name ?? "Locutor"}`
    : (song?.title ?? "La Freqüencia");

  const subtitle = isVoice
    ? host?.block_hours || "Al aire"
    : artist
      ? `${artist.name} · ${artist.city}`
      : "Dale play para escuchar";

  const duration = progress.duration || song?.duration_sec || 0;
  const currentSec = Math.min(progress.current, duration || progress.current);
  const percent = duration > 0 ? Math.min(100, (currentSec / duration) * 100) : 0;

  const statusText =
    status === "playing"
      ? isVoice
        ? "Locutor al aire"
        : "Sonando"
      : status === "loading"
        ? "Cargando…"
        : status === "paused"
          ? "En pausa"
          : status === "error"
            ? "Sin señal"
            : "Listo";

  return (
    <section aria-label="Reproductor de radio" className="ipod-chassis rounded-xl p-4 sm:p-6">
      {/* Barra superior minimalista tipo iPod */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "playing" ? "bg-signal animate-pulse-live" : "bg-line-strong"
            }`}
            aria-hidden="true"
          />
          <span className="font-medium text-paper">{statusText}</span>
          {host ? <span className="text-muted">· {host.name}</span> : null}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted">
          {song?.genre && !isVoice ? <span>{song.genre}</span> : null}
          {dataMode === "local" ? (
            <span className="rounded border border-line px-1.5 py-0.5 text-[10px]">Demo</span>
          ) : null}
        </div>
      </div>

      {/* Izquierda: título, espectrograma, progreso y controles · Derecha: carátula o foto del locutor */}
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
              <span>{isVoice ? "Voz" : formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={previous}
                className="ipod-btn grid h-9 w-9 place-items-center rounded-full transition-colors"
                aria-label="Canción anterior"
              >
                <PrevIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggle}
                className="grid h-11 w-11 place-items-center rounded-full bg-signal text-[var(--on-signal)] transition-opacity hover:opacity-90 active:scale-95"
                aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
              >
                {status === "playing" ? (
                  <PauseIcon className="h-5 w-5" />
                ) : (
                  <PlayIcon className="ml-0.5 h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={skip}
                className="ipod-btn grid h-9 w-9 place-items-center rounded-full transition-colors"
                aria-label="Siguiente canción"
              >
                <SkipIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="grid h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-paper"
                aria-label={muted ? "Activar sonido" : "Silenciar"}
              >
                {muted ? <MuteIcon className="h-4 w-4" /> : <VolumeIcon className="h-4 w-4" />}
              </button>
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
            <p className="rounded-lg border border-line bg-surface-2/60 px-3 py-2 text-xs leading-relaxed text-paper-dim">
              <MicIcon className="mr-1.5 inline h-3.5 w-3.5 text-signal" />
              {voiceText}
            </p>
          ) : null}

          {warning ? (
            <p className="text-xs text-signal" role="status">
              {warning}
            </p>
          ) : null}
        </div>

        <div className="md:col-span-5">
          <div className="relative mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-lg border border-line bg-surface-2">
            {isVoice ? (
              <>
                <img
                  src={imgError ? `/hosts/${host?.id || "xander"}-square.jpg` : hostPhoto}
                  alt={`Foto de ${host?.name ?? "locutor"}`}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded bg-ink/85 px-2 py-0.5 text-[11px] font-medium text-paper backdrop-blur">
                  <MicIcon className="h-3 w-3 text-signal" />
                  {host?.name ?? "Locutor"}
                </span>
              </>
            ) : songCoverUrl && !imgError ? (
              <img
                src={songCoverUrl}
                alt={`Carátula de ${song?.title ?? "canción"}`}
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
          </div>
        </div>
      </div>
    </section>
  );
}
