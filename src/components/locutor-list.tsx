"use client";

import { motion } from "@/design-system/audaz";
import { LocutorSealBadge, TACTILE_SPRING, TactileSurface } from "@/design-system/primitives";
import type { LocutorSummary } from "@/lib/types";
import { useRadio } from "./player-provider";

function locutorPortrait(locutor: LocutorSummary): string {
  if (locutor.photo_url) return locutor.photo_url;
  if (locutor.id === "xander") return "/locutores/xander-avatar.jpg";
  return `/locutores/${locutor.id}-square.jpg`;
}

/**
 * Lista de locutores conectados a la llamada (columna derecha debajo del reproductor).
 *
 * Cambio v3.0.0:
 * - Ya no fuerza un cambio global de color de la interfaz al cambiar de locutor.
 * - Cada locutor porta su propio `LocutorSealBadge` (distintivo visual con color y
 *   siglas propias) y admite tanto locutores permanentes como invitados temporales.
 */
export function LocutorList({ fallbackLocutores }: { fallbackLocutores: LocutorSummary[] }) {
  const { locutor: activeLocutor, locutores: engineLocutores, switchingLocutor, selectLocutor } =
    useRadio();
  const list = engineLocutores.length ? engineLocutores : fallbackLocutores;

  return (
    <TactileSurface className="flex flex-col overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-lg font-bold text-paper">Locutores</h2>
          <p className="text-[11px] text-muted">Conectados en llamada desde casa</p>
        </div>
        <span className="font-mono text-xs text-muted">{list.length} al aire</span>
      </div>

      <ul className="divide-y divide-line" aria-label="Lista de locutores">
        {list.map((loc) => {
          const isCurrent = loc.id === activeLocutor?.id;
          const isSwitching = switchingLocutor === loc.id;
          const displayName =
            loc.full_name && loc.full_name.toLowerCase() !== loc.name.toLowerCase()
              ? `${loc.full_name} (${loc.name})`
              : loc.name;

          return (
            <li key={loc.id}>
              <motion.button
                type="button"
                whileHover={isCurrent || Boolean(switchingLocutor) ? undefined : { x: 2 }}
                whileTap={isCurrent || Boolean(switchingLocutor) ? undefined : { scale: 0.99 }}
                transition={TACTILE_SPRING}
                onClick={() => selectLocutor(loc.id)}
                disabled={isCurrent || Boolean(switchingLocutor)}
                className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors disabled:cursor-default ${
                  isCurrent ? "bg-surface-2/90" : "hover:bg-surface-2/60"
                }`}
                aria-pressed={isCurrent}
              >
                <div className="relative h-12 w-12 shrink-0">
                  <img
                    src={locutorPortrait(loc)}
                    alt={`Retrato de ${displayName}`}
                    loading="lazy"
                    data-ui-media="true"
                    className="fq-media h-12 w-12 border object-cover object-top"
                    style={{
                      borderColor: isCurrent ? loc.badge_color : "var(--line)",
                      borderRadius: "var(--ui-radius-media, 10px)",
                    }}
                  />
                  <span
                    className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-surface"
                    style={{ backgroundColor: loc.badge_color }}
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-paper">{displayName}</span>
                    <LocutorSealBadge
                      symbol={loc.badge_symbol}
                      color={loc.badge_color}
                      name={loc.name}
                      active={isCurrent}
                      isPermanent={loc.is_permanent}
                      compact
                    />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {loc.genre_focus} · <span className="font-mono text-[11px]">{loc.block_hours}</span>
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    isCurrent
                      ? "bg-signal text-[var(--on-signal)]"
                      : "border border-line text-muted"
                  }`}
                >
                  {isSwitching ? "Conectando…" : isCurrent ? "En llamada" : "Elegir"}
                </span>
              </motion.button>
            </li>
          );
        })}
      </ul>
    </TactileSurface>
  );
}
