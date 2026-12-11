"use client";

import { useRadio } from "./player-provider";
import type { HostId, HostSummary } from "@/lib/types";

const FULL_NAMES: Record<HostId, string> = {
  sari: "Sarahí (Sari)",
  bry: "Bryan (Bry)",
  jai: "Jairo (Jai)",
  xander: "Alexander (Xander)",
};

const HOST_PORTRAITS: Record<HostId, string> = {
  sari: "/hosts/sari-square.jpg",
  bry: "/hosts/bry-square.jpg",
  jai: "/hosts/jai-square.jpg",
  xander: "/hosts/xander-avatar.jpg",
};

/**
 * Lista de locutores (columna derecha debajo del reproductor).
 * Al elegir uno, cambia el color de acento del sitio y arma un mix con su estilo.
 */
export function HostList({ fallbackHosts }: { fallbackHosts: HostSummary[] }) {
  const { host: activeHost, hosts: engineHosts, switchingHost, selectHost } = useRadio();
  const list = engineHosts.length ? engineHosts : fallbackHosts;

  return (
    <section aria-label="Lista de locutores" className="panel flex flex-col overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <h2 className="text-lg font-bold text-paper">Locutores</h2>
        <span className="text-xs text-muted">Elige uno</span>
      </div>

      <ul className="divide-y divide-line">
        {list.map((host) => {
          const isCurrent = host.id === activeHost?.id;
          const isSwitching = switchingHost === host.id;
          const photo = HOST_PORTRAITS[host.id] ?? `/hosts/${host.id}-square.jpg`;

          return (
            <li key={host.id}>
              <button
                type="button"
                onClick={() => selectHost(host.id)}
                disabled={isCurrent || Boolean(switchingHost)}
                className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors disabled:cursor-default ${
                  isCurrent ? "bg-surface-2" : "hover:bg-surface-2/60"
                }`}
                aria-pressed={isCurrent}
              >
                <img
                  src={photo}
                  alt={`Retrato de ${FULL_NAMES[host.id] ?? host.name}`}
                  className={`h-12 w-12 shrink-0 rounded-md border object-cover object-top ${
                    isCurrent ? "border-signal" : "border-line"
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className={`font-medium ${isCurrent ? "text-signal" : "text-paper"}`}>
                      {FULL_NAMES[host.id] ?? host.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted">{host.block_hours}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{host.genre_focus}</p>
                </div>

                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                    isCurrent
                      ? "bg-signal text-[var(--on-signal)]"
                      : "text-muted"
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
