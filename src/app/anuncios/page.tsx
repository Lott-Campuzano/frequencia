import type { Metadata } from "next";
import { TalentBoard } from "@/components/talent-board";

export const metadata: Metadata = {
  title: "Anuncios",
  description:
    "Avisos y convocatorias abiertas de La Freqüencia: buscamos diseñadores, desarrolladores, moderadores, artistas nuevos, equipo legal, patrocinadores y usuarios beta.",
};

export default function AnunciosPage() {
  return (
    <div className="shell space-y-6 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-3xl font-bold text-paper sm:text-4xl">Anuncios</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Avisos del proyecto y convocatorias abiertas para colaborar en La Freqüencia.
        </p>
      </header>

      <TalentBoard />
    </div>
  );
}
