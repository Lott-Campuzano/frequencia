"use client";

import { useRadio } from "./player-provider";
import { ArtistTile } from "./artist-tile";
import { MicIcon, MusicIcon, MuteIcon, PauseIcon, PlayIcon, SkipIcon, VolumeIcon } from "./icons";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function statusLabel(status: string): string {
  if (status === "playing") return "En vivo";
  if (status === "paused") return "En pausa";
  if (status === "loading") return "Cargando";
  if (status === "error") return "Sin señal";
  return "Listo";
}

export function NowPlaying() {
  const {
    current,
    status,
    toggle,
    skip,
    progress,
    volume,
    muted,
    setVolume,
    toggleMute,
    voiceText,
    voiceMode,
    host,
    dataMode,
  } = useRadio();

  const isVoice = current?.type === "voice";
  const song = current?.type === "song" ? current.song : null;
  const artist = song?.artist ?? null;
  const title = isVoice ? `Intervención de ${host?.name ?? "host"}` : (song?.title ?? "FREQUENCIA 140.1");
  const subtitle = isVoice
    ? "Segmento de voz · 20–25 s"
    : artist
      ? `${artist.name} · ${artist.city}`
      : "Música local seleccionada";

  const percent = progress.duration > 0 ? Math.min(100, (progress.current / progress.duration) * 100) : 0;

  return (
    <section
      aria-label="Reproductor principal"
      className="relative flex h-full flex-col overflow-hidden border border-line bg-surface"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${status === "playing" ? "bg-live animate-pulse-live" : "bg-line"}`} />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
            {statusLabel(status)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {voiceMode === "demo" ? (
            <span className="border border-line px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
              Voz demo
            </span>
          ) : null}
          <span className="border border-line px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            {dataMode === "supabase" ? "Supabase" : "Local"}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
        <div className="flex gap-4 sm:gap-5">
          <ArtistTile
            artist={isVoice ? null : artist}
            size="lg"
            className="aspect-square w-24 shrink-0 sm:w-32"
          />
          <div className="min-w-0 pt-1">
            <p className="label flex items-center gap-2">
              {isVoice ? <MicIcon className="h-3.5 w-3.5" /> : <MusicIcon className="h-3.5 w-3.5" />}
              {isVoice ? "Voz al aire" : "Ahora suena"}
            </p>
            <h2 className="display mt-2 text-balance text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[0.92]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-paper/75">{subtitle}</p>
            {artist ? (
              <span className="pill mt-3 border-signal/60 text-signal">{artist.genre}</span>
            ) : null}
          </div>
        </div>

        {isVoice ? (
          <div className="border-l-2 border-acid pl-3">
            <p className="label mb-1.5">Lo que está diciendo</p>
            <p className="text-pretty text-sm leading-relaxed text-paper/80">
              {voiceText ??
                "El host está preparando su intervención. En modo demo verás el guion aquí mientras suena la cortinilla."}
            </p>
          </div>
        ) : artist?.bio_short ? (
          <p className="border-l border-line pl-3 text-pretty text-sm leading-relaxed text-muted">
            {artist.bio_short}
          </p>
        ) : artist ? (
          <p className="border border-signal/50 bg-signal/5 p-3 text-xs leading-relaxed text-signal">
            Falta <code className="font-mono">bio_short</code> de {artist.name}. La radio no
            genera intervenciones para este artista hasta que el admin la complete.
          </p>
        ) : null}

        <div className="mt-auto space-y-3">
          <div>
            <div
              className="h-1.5 w-full overflow-hidden bg-line"
              role="progressbar"
              aria-label="Progreso de la canción"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percent)}
            >
              <div
                className="h-full bg-acid transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums text-muted">
              <span>{formatTime(progress.current)}</span>
              <span>{isVoice ? "20–25 s" : formatTime(progress.duration || song?.duration_sec || 0)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggle}
                className="grid h-16 w-16 place-items-center rounded-full border border-signal bg-signal text-ink shadow-hard-signal transition-transform hover:scale-[1.03] active:translate-y-0.5"
                aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
              >
                {status === "playing" ? (
                  <PauseIcon className="h-6 w-6" />
                ) : (
                  <PlayIcon className="ml-0.5 h-6 w-6" />
                )}
              </button>
              <button
                type="button"
                onClick={skip}
                className="grid h-11 w-11 place-items-center border border-line bg-surface transition-colors hover:border-paper"
                aria-label="Siguiente en la fila"
              >
                <SkipIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                className="grid h-9 w-9 place-items-center text-muted transition-colors hover:text-paper"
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
                className="input-range w-20 sm:w-28"
                aria-label="Volumen"
              />
            </div>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            3 canciones · 1 voz · sin programas en vivo
          </p>
        </div>
      </div>
    </section>
  );
}
