"use client";

import Link from "next/link";
import { TactileSurface } from "@/design-system/primitives";
import { useRadio } from "./player-provider";

/**
 * Tarjeta compacta con el clima local, patrocinador del bloque activo y acceso
 * directo al Rewind personal por IP.
 */
export function StationContextCard() {
  const { context, sponsor, block } = useRadio();

  return (
    <div className="flex flex-col gap-3">
      {context ? (
        <TactileSurface className="p-4">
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
        </TactileSurface>
      ) : null}

      <TactileSurface className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">
            {block ? `Bloque ${block.label} · ${block.hours}` : "Patrocinio"}
          </span>
          <Link href="/patrocinios" className="text-xs font-medium text-signal hover:underline">
            Anúnciate aquí
          </Link>
        </div>
        <p className="mt-1.5 text-sm font-medium text-paper">
          {sponsor?.name ?? "Espacio abierto para negocio local"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {sponsor?.message_text ??
            "Los patrocinios por horario ayudan a mantener la señal independiente al aire."}
        </p>
      </TactileSurface>

      <TactileSurface className="p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-paper">Tu Rewind en La Freqüencia</p>
            <p className="mt-0.5 text-xs text-muted">
              Tu locutor más escuchado, minutos acumulados y géneros favoritos sin crear cuenta.
            </p>
          </div>
          <Link
            href="/rewind"
            className="fq-tactile-btn fq-tactile-btn-signal shrink-0 px-3 py-1.5 text-xs"
          >
            Abrir
          </Link>
        </div>
      </TactileSurface>
    </div>
  );
}
