import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Historia",
  description: "De dónde salió La Frequencia y quiénes son los cuatro locutores.",
};

const HOSTS = [
  {
    id: "sari",
    name: "Sari",
    hours: "08:00 – 12:00",
    focus: "Folk, regional, alternativo y bedroom pop",
    phrase: "A ver, escucha bien",
    story:
      "Abre la mañana con todo en orden: presenta al artista, da contexto y se queja cuando Xander deja el desmadre de la noche anterior.",
  },
  {
    id: "bry",
    name: "Bry",
    hours: "12:00 – 16:00",
    focus: "Pop, urbano y rap",
    phrase: "Mira, te lo digo en corto",
    story:
      "Directo y sin adornos. Le gustan la biología y las plantas, así que de repente compara una canción con un dato de botánica.",
  },
  {
    id: "jai",
    name: "Jai",
    hours: "16:00 – 20:00",
    focus: "Rock, metal y retro",
    phrase: "Dato curioso:",
    story:
      "Fan de los videojuegos, películas y la historia del rock. Siempre busca un dato curioso real para hilar las canciones.",
  },
  {
    id: "xander",
    name: "Xander",
    hours: "20:00 – 08:00",
    focus: "EDM / electrónica",
    phrase: "Wey, neta",
    story:
      "Lleva el turno de noche. Llega tarde, se ríe de sí mismo y sube la energía cuando cae la tarde en San José Tenería.",
  },
] as const;

export default function HistoriaPage() {
  return (
    <div className="shell space-y-8 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Sobre el proyecto</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          La Frequencia arrancó en {SITE.origin} como un experimento entre compas: una radio online
          sencilla para que las bandas y proyectos independientes de la zona tengan dónde sonar todo
          el día.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-paper">Los cuatro locutores</h2>
        <p className="max-w-2xl text-xs leading-relaxed text-muted">
          Nota: los personajes de Xander, Sari, Bry y Jai son ficción (voces sintéticas que entran
          cada tres canciones). Los artistas y rolas sí salen del catálogo real.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {HOSTS.map((host) => (
            <article key={host.id} className="panel flex gap-4 p-4">
              <img
                src={`/hosts/${host.id}.svg`}
                alt={`Ilustración de ${host.name}`}
                className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-semibold text-paper">{host.name}</h3>
                  <span className="font-mono text-[11px] text-muted">{host.hours}</span>
                </div>
                <p className="mt-0.5 text-xs text-signal">{host.focus}</p>
                <p className="mt-2 text-xs leading-relaxed text-paper-dim">{host.story}</p>
                <p className="mt-2 font-mono text-[11px] text-muted">“{host.phrase}”</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-paper">Código abierto (MIT)</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            Todo el código está en GitHub por si quieres aprender cómo funciona, ayudar a mejorarlo
            o armar tu propia estación comunitaria. Este código fue hecho con Antigravity (Gemini)
            y OpenCode con DeepSeek v4.0 free.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/participa" className="btn btn-signal">
            Mandar música
          </Link>
          <a
            href={SITE.github}
            target="_blank"
            rel="noreferrer noopener"
            className="btn"
          >
            Ver GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
