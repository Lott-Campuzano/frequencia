"use client";

import Link from "next/link";
import { useRadio } from "./player-provider";

/**
 * Tarjeta compacta con el clima local y el patrocinador del bloque activo.
 * Se actualiza en vivo cuando el oyente cambia de locutor.
 */
export function StationContextCard() {
  const { context, sponsor, block } = useRadio();

  return (
    <div className="flex flex-col gap-3">
      {context ? (
        <section aria-label="Clima local" className="panel p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">{context.city_focus}</span>
            {context.weather_temp != null ? (
              <span className="font-mono text-lg font-semibold text-paper">
                {context.weather_temp}°C
              </span>
            ) : null}
          </div>
          {context.weather_condition ? (
            <p className="mt-1 text-xs text-muted">
              {context.weather_condition}
              {context.weather_tip ? ` · ${context.weather_tip}` : ""}
            </p>
          ) : null}
          {context.local_news ? (
            <p className="mt-2.5 border-t border-line pt-2.5 text-xs leading-relaxed text-paper-dim">
              {context.local_news}
            </p>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Patrocinio" className="panel p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">
            {block ? `Horario ${block.starts} – ${block.ends}` : "Patrocinio"}
          </span>
          <Link href="/patrocinios" className="text-xs text-signal hover:underline">
            Anúnciate aquí
          </Link>
        </div>
        <p className="mt-1.5 text-sm font-medium text-paper">
          {sponsor?.name ?? "Espacio abierto para negocio local"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {sponsor?.message_text ??
            "Los patrocinios por horario ayudan a mantener la señal al aire."}
        </p>
      </section>
    </div>
  );
}
