"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "@/design-system/audaz";
import {
  SOFT_SPRING,
  TACTILE_SPRING,
  TactileButton,
  TactileSurface,
} from "@/design-system/primitives";
import type { RewindSummary } from "@/lib/types";

type SlideId = "overview" | "locutor" | "genres";

function formatDuration(seconds: number): string {
  if (!seconds || seconds < 60) return `${Math.max(0, Math.round(seconds))} s`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} h ${mins} min`;
  return `${mins} min`;
}

export function RewindExperience() {
  const [data, setData] = useState<RewindSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slide, setSlide] = useState<SlideId>("overview");

  useEffect(() => {
    let active = true;
    void fetch("/api/rewind", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("No se pudo cargar tu Rewind.");
        return (await res.json()) as RewindSummary;
      })
      .then((summary) => {
        if (active) setData(summary);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error cargando Rewind.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <TactileSurface className="p-8 text-center">
        <p className="font-mono text-xs text-muted">Calculando tu historial de señal…</p>
      </TactileSurface>
    );
  }

  if (error || !data) {
    return (
      <TactileSurface className="p-6">
        <p className="text-sm text-signal">{error ?? "Sin datos de Rewind todavía."}</p>
        <Link href="/" className="fq-tactile-btn mt-4 inline-flex text-xs">
          Volver a la radio
        </Link>
      </TactileSurface>
    );
  }

  const empty = data.totalEvents === 0 && data.totalSeconds === 0;

  return (
    <div className="space-y-5">
      {/* Selector táctil de tarjetas interactivas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Capítulos de tu Rewind">
          {(
            [
              { id: "overview", label: "Resumen" },
              { id: "locutor", label: "Tu locutor" },
              { id: "genres", label: "Géneros y secciones" },
            ] as const
          ).map((item) => (
            <TactileButton
              key={item.id}
              size="sm"
              role="tab"
              aria-selected={slide === item.id}
              variant={slide === item.id ? "signal" : "default"}
              onClick={() => setSlide(item.id)}
            >
              {item.label}
            </TactileButton>
          ))}
        </div>
        <span className="font-mono text-[11px] text-muted">
          Huella anónima IP: {data.ipFingerprint}
        </span>
      </div>

      {empty ? (
        <TactileSurface elevated className="p-8 text-center">
          <h2 className="text-2xl font-bold text-paper">Todavía no registras tiempo al aire</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
            Dale play a La Freqüencia unos minutos, cambia entre Bry, Sari, Jai y Xander o explora
            nuestros géneros. Tu Rewind se arma en automático con tu IP sin pedirte correo ni cuenta.
          </p>
          <div className="mt-5">
            <Link href="/" className="fq-tactile-btn fq-tactile-btn-signal">
              Ir a escuchar la radio
            </Link>
          </div>
        </TactileSurface>
      ) : (
        <AnimatePresence mode="wait">
          {slide === "overview" ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={SOFT_SPRING}
              className="grid gap-4 sm:grid-cols-3"
            >
              <TactileSurface elevated className="p-5">
                <p className="font-mono text-xs uppercase text-muted">Tiempo acumulado</p>
                <p className="display mt-3 text-4xl text-signal">
                  {formatDuration(data.totalSeconds)}
                </p>
                <p className="mt-2 text-xs text-muted">
                  {data.totalEvents} pulsos de escucha registrados desde esta conexión.
                </p>
              </TactileSurface>

              <TactileSurface elevated className="p-5">
                <p className="font-mono text-xs uppercase text-muted">Locutor más escuchado</p>
                <p className="display mt-3 text-4xl text-paper">
                  {data.topLocutor?.name ?? "Sin definir"}
                </p>
                <p className="mt-2 text-xs text-muted">
                  {data.topLocutor
                    ? `${data.topLocutor.sharePercent}% de tu tiempo total (${formatDuration(data.topLocutor.seconds)})`
                    : "Escucha un bloque completo para descubrir tu favorito."}
                </p>
              </TactileSurface>

              <TactileSurface elevated className="p-5">
                <p className="font-mono text-xs uppercase text-muted">Género principal</p>
                <p className="display mt-3 text-4xl text-paper">
                  {data.topGenres[0]?.name ?? "Variado"}
                </p>
                <p className="mt-2 text-xs text-muted">
                  Sección favorita: {data.topSections[0]?.name ?? "Radio"}
                </p>
              </TactileSurface>
            </motion.div>
          ) : null}

          {slide === "locutor" ? (
            <motion.div
              key="locutor"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={SOFT_SPRING}
            >
              <TactileSurface elevated className="p-6">
                <h2 className="text-2xl font-bold text-paper">Distribución por locutor</h2>
                <p className="mt-1 text-xs text-muted">
                  Con quién pasaste más tiempo conectado en llamada.
                </p>
                <ul className="mt-5 space-y-4">
                  {data.locutorsBreakdown.map((item) => (
                    <li key={item.id}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-paper">{item.name}</span>
                        <span className="font-mono text-xs text-muted">
                          {item.sharePercent}% · {formatDuration(item.seconds)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-3">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(4, item.sharePercent)}%` }}
                          transition={TACTILE_SPRING}
                          className="h-full rounded-full bg-signal"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </TactileSurface>
            </motion.div>
          ) : null}

          {slide === "genres" ? (
            <motion.div
              key="genres"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={SOFT_SPRING}
              className="grid gap-4 md:grid-cols-2"
            >
              <TactileSurface elevated className="p-6">
                <h2 className="text-xl font-bold text-paper">Géneros más escuchados</h2>
                {data.topGenres.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">Aún sin géneros registrados.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {data.topGenres.map((g, idx) => (
                      <li key={g.name} className="flex items-center justify-between text-sm">
                        <span className="text-paper">
                          <span className="mr-2 font-mono text-xs text-signal">0{idx + 1}</span>
                          {g.name}
                        </span>
                        <span className="font-mono text-xs text-muted">
                          {formatDuration(g.seconds)} ({g.count})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </TactileSurface>

              <TactileSurface elevated className="p-6">
                <h2 className="text-xl font-bold text-paper">Secciones y temas frecuentes</h2>
                <ul className="mt-4 space-y-2.5">
                  {data.topSections.map((s) => (
                    <li key={s.name} className="flex items-center justify-between text-sm">
                      <span className="capitalize text-paper">{s.name}</span>
                      <span className="font-mono text-xs text-muted">{s.count} visitas</span>
                    </li>
                  ))}
                </ul>
                {data.topTopics.length > 0 ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-xs font-medium text-muted">Temas destacados</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {data.topTopics.map((t) => (
                        <span key={t.name} className="pill text-xs text-paper">
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </TactileSurface>
            </motion.div>
          ) : null}
        </AnimatePresence>
      )}
    </div>
  );
}
