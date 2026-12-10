"use client";

import { useRadio } from "./player-provider";
import { MicIcon, MusicIcon, PauseIcon, PlayIcon, SkipIcon, WarningIcon } from "./icons";

function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function QueuePanel() {
  const { items, index, current, host, context, sponsor, status, toggle, skip, warning } = useRadio();
  const len = Math.max(items.length, 1);
  const upcoming = items.length
    ? Array.from({ length: Math.min(7, items.length) }, (_, offset) => {
        const at = (index + offset) % len;
        return { item: items[at], at };
      })
    : [];

  return (
    <aside className="flex h-full flex-col gap-4">
      <section className="border border-line bg-surface" aria-label="Fila de reproducción">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper">
            A continuación
          </h2>
          <span className="font-mono text-[10px] text-muted">{items.length} en fila</span>
        </div>

        {warning ? (
          <div className="flex items-start gap-2 border-b border-line bg-signal/10 px-4 py-3 text-xs leading-relaxed text-signal">
            <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{warning}</span>
          </div>
        ) : null}

        <ol className="divide-y divide-line">
          {upcoming.length === 0 ? (
            <li className="px-4 py-6 text-sm text-muted">Cargando la programación…</li>
          ) : (
            upcoming.map(({ item, at }) => {
              const active = at === index;
              const isVoice = item.type === "voice";
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-3 px-3 py-2.5 ${active ? "bg-surface-2" : ""}`}
                >
                  <span className="w-5 font-mono text-[10px] tabular-nums text-muted">
                    {String(at + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center border ${
                      isVoice ? "border-acid/50 text-acid" : "border-line text-muted"
                    }`}
                    aria-hidden="true"
                  >
                    {isVoice ? <MicIcon className="h-3.5 w-3.5" /> : <MusicIcon className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[13px] ${active ? "text-acid" : "text-paper/90"}`}>
                      {isVoice ? `Intervención · ${item.hostId.toUpperCase()}` : item.song.title}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {isVoice
                        ? "Segmento de voz"
                        : (item.song.artist?.name ?? "Artista local")}
                    </p>
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                    {isVoice ? "Voz" : mmss(item.song.duration_sec)}
                  </span>
                </li>
              );
            })
          )}
        </ol>

        <div className="flex items-center gap-2 border-t border-line p-2.5">
          <button
            type="button"
            onClick={toggle}
            className="btn btn-ghost flex-1 text-[10px]"
            aria-label={status === "playing" ? "Pausar" : "Reproducir"}
          >
            {status === "playing" ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />}
            {status === "playing" ? "Pausar" : "Escuchar"}
          </button>
          <button
            type="button"
            onClick={skip}
            className="btn btn-ghost text-[10px]"
            aria-label="Siguiente"
          >
            <SkipIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      <section className="border border-line bg-surface" aria-label="Contexto local">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em]">Contexto local</h2>
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
            <span className="h-1.5 w-1.5 bg-acid" />
            {context ? context.city_focus : "Neza"}
          </span>
        </div>
        {context ? (
          <div className="space-y-3 p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="display text-5xl leading-none">{context.weather_temp ?? "—"}°</p>
                <p className="mt-1 text-xs text-muted">{context.weather_condition ?? "Sin dato"}</p>
              </div>
              <p className="max-w-[18ch] text-right text-[11px] leading-snug text-muted">
                {context.weather_tip ?? "Sin recomendación"}
              </p>
            </div>
            {context.local_news ? (
              <div className="border-t border-line pt-3">
                <p className="label mb-1">En la zona</p>
                <p className="text-xs leading-relaxed text-paper/80">{context.local_news}</p>
              </div>
            ) : null}
            {context.local_event ? (
              <div className="border-t border-line pt-3">
                <p className="label mb-1">Agenda</p>
                <p className="text-xs leading-relaxed text-paper/80">{context.local_event}</p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="p-4 text-sm text-muted">
            Sin contexto verificado todavía. La radio no inventa clima ni noticias.
          </p>
        )}
      </section>

      <section
        className="border border-line bg-acid p-4 text-ink"
        aria-label="Patrocinador del bloque"
      >
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] opacity-70">Bloque presentado por</p>
        <p className="display mt-2 text-2xl leading-none">{sponsor?.name ?? "Tu negocio local"}</p>
        <p className="mt-2 text-xs leading-relaxed opacity-80">
          {sponsor?.message_text ??
            "Los patrocinios por bloque mantienen la señal arriba. Escríbenos para aparecer aquí."}
        </p>
      </section>

      <p className="mt-auto font-mono text-[9px] uppercase leading-relaxed tracking-[0.14em] text-muted">
        Señal automatizada. {host ? `Host actual: ${host.name}.` : ""} La voz entra cada 3 canciones.
        {current?.type === "voice" ? " Ahora: intervención." : ""}
      </p>
    </aside>
  );
}
