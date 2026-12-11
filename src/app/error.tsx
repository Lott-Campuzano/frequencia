"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // No imprimimos el mensaje completo: puede incluir rutas internas.
    console.error("La Frequencia error", error.digest ?? error.name);
  }, [error]);

  return (
    <section className="shell flex min-h-[60vh] flex-col justify-center py-16">
      <p className="meta">Señal interrumpida</p>
      <h1 className="display mt-4 text-[clamp(3.5rem,12vw,9rem)] leading-[0.78]">
        Fuera
        <br />
        <span className="text-signal">de rango</span>
      </h1>
      <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
        Algo falló del lado del estudio. La radio sigue sonando; esta vista no.
        Vuelve a sintonizar.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" onClick={reset} className="btn btn-signal">
          Reintentar
        </button>
        <a href="/" className="btn btn-ghost">
          Volver al aire
        </a>
      </div>
    </section>
  );
}
