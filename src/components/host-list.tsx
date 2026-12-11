"use client";

import { useRadio } from "./player-provider";
import type { HostId, HostSummary } from "@/lib/types";

const FULL_NAMES: Record<HostId, string> = {
  sari: "Sarahí (Sari)",
  bry: "Bryan (Bry)",
  jai: "Jairo (Jai)",
  xander: "Alexander (Xander)",
};

/**
 * Lista de locutores (columna derecha debajo del reproductor).
 * Al elegir uno, cambia el turno y arma un nuevo mix con su estilo.
 */
export function HostList({ fallbackHosts }: { fallbackHosts: HostSummary[] }) {
  const { host: activeHost, hosts: engineHosts, switchingHost, selectHost } = useRadio();
  const list = engineHosts.length ? engineHosts : fallbackHosts;

  return (
    <section aria-label="Lista de locutores" className="panel flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-paper">Locutores</h2>
          <p className="text-xs text-muted">Elige quién lleva el bloque</p>
        </div>
        <span className="font-mono text-xs text-muted">{list.length}</span>
      </div>

      <ul className="divide-y divide-line">
        {list.map((host) => {
          const isCurrent = host.id === activeHost?.id;
          const isSwitching = switchingHost === host.id;
          const photo = host.photo_url || `/hosts/${host.id}-square.jpg`;

          return (
            <li key={host.id}>
              <button
                type="button"
                onClick={() => selectHost(host.id)}
                disabled={isCurrent || Boolean(switchingHost)}
                className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors disabled:cursor-default ${
                  isCurrent
                    ? "bg-surface-2"
                    : "hover:bg-surface-2/60"
                }`}
                aria-pressed={isCurrent}
              >
                <img
                  src={photo}
                  alt={`Fotografía de ${FULL_NAMES[host.id] ?? host.name}`}
                  className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-paper">
                      {FULL_NAMES[host.id] ?? host.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted">{host.block_hours}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{host.genre_focus}</p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    isCurrent
                      ? "bg-signal/15 text-signal"
                      : "border border-line text-muted"
                  }`}
                >
                  {isSwitching ? "Cambiando…" : isCurrent ? "Al aire" : "Elegir"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
