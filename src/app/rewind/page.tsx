import type { Metadata } from "next";
import { RewindExperience } from "@/components/rewind-experience";

export const metadata: Metadata = {
  title: "Rewind",
  description:
    "Tu resumen interactivo de escucha en La Freqüencia: el locutor que más escuchaste, tu tiempo total acumulado y tus géneros y secciones favoritas, sin crear cuentas.",
};

export default function RewindPage() {
  return (
    <div className="shell space-y-6 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <p className="font-mono text-xs uppercase tracking-widest text-signal">
          Rewind · Sin cuentas
        </p>
        <h1 className="mt-1 text-3xl font-bold text-paper sm:text-4xl">Tu Rewind en La Freqüencia</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Resumen personal de escucha generado únicamente con la huella anónima de tu dirección IP,
          sin registros, contraseñas ni datos personales.
        </p>
      </header>

      <RewindExperience />
    </div>
  );
}
