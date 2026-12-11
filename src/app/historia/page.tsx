import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Cómo nació La Freqüencia en la Semana del Ingeniero del TESVG y las fichas de Alexander (Xander), Sarahí (Sari), Jairo (Jai) y Bryan (Bry).",
};

const HOSTS = [
  {
    id: "xander",
    code: "CH-04",
    fullName: "Alexander",
    nickname: "Xander",
    career: "Ingeniería en Sistemas",
    hometown: "San José Chalmita, Zumpahuacán, Edomex",
    hours: "20:00 – 00:00",
    genres: "EDM · Electrónica · Glitch",
    demo: "Script para análisis de red y ataque Hombre en el Medio (MITM)",
    phrase: "Wey, ya casi hackeo el WiFi... me falta ver un tutorial.",
    photo: "/hosts/xander-vertical.jpg",
    sketch: "/hosts/xander-boceto.jpg",
    gear: ["Arch / Kali / Gentoo", "Lenovo ThinkPad", "Koss / Moondrop", "Nothing / CMF", "Ropa hecha por él"],
    bio: "Se cree hacker, ama Linux y Kali, aunque todavía no sabe instalar un paquete en Kali sin abrir un tutorial. En la radio es el desmadre: llega tarde, deja todos los cables hechos bola, pero prende el mic y levanta la noche con EDM, electrónica y glitch.",
  },
  {
    id: "sari",
    code: "CH-01",
    fullName: "Sarahí",
    nickname: "Sari",
    career: "Ingeniería Industrial",
    hometown: "Colonia Ixtapita, Ixtapan de la Sal, Edomex",
    hours: "08:00 – 12:00",
    genres: "Folk · Regional · Bedroom Pop",
    demo: "Línea de producción simulada de café explicando KPI",
    phrase: "A ver, si nos cooperamos de a 10 pesos, nos alcanza para café para todos.",
    photo: "/hosts/sari-vertical.jpg",
    sketch: "/hosts/sari-boceto.jpg",
    gear: ["Windows / macOS / iOS", "Asus ProArt", "Soundcore by Anker", "Deportes de contacto", "Vintage / Café"],
    bio: "Creció en familia humilde, por eso es la más altruista y cálida del grupo. Siempre trae café extra y no para de hablar de deportes y café. Es la mandona que pone orden y hace que la radio jale como línea de producción.",
  },
  {
    id: "jai",
    code: "CH-03",
    fullName: "Jairo",
    nickname: "Jai",
    career: "Ingeniería Electrónica",
    hometown: "San José Tenería, Tenancingo de Degollado, Edomex",
    hours: "16:00 – 20:00",
    genres: "Rock · Metal · Retro",
    demo: "Robot sumo con sensores y MicroPython",
    phrase: "No es que no te quiera hablar, es que mi cerebro está compilando.",
    photo: "/hosts/jai-vertical.jpg",
    sketch: "/hosts/jai-boceto.jpg",
    gear: ["Espressif / MicroPython", "Robots sumo", "Lenovo Legion", "Audiófilo / Cinéfilo", "Serigrafía / 2D"],
    bio: "Neurodivergente y socialmente torpe; habla mejor con robots que con personas. Ama Espressif, MicroPython y los robots sumo. En su casa en San José Tenería nació la radio, y él es quien mantiene todo el equipo vivo.",
  },
  {
    id: "bry",
    code: "CH-02",
    fullName: "Bryan",
    nickname: "Bry",
    career: "Ingeniería en Innovación Agrícola",
    hometown: "Zacanguillo, Coatepec Harinas, Edomex",
    hours: "12:00 – 16:00",
    genres: "Pop · Urbano · Rap",
    demo: "Cómo afecta el tipo de suelo al crecimiento de una planta",
    phrase: "Si tu rola no es real, se va a morir como mi primer cactus.",
    photo: "/hosts/bry-vertical.jpg",
    sketch: "/hosts/bry-boceto.jpg",
    gear: ["Jardín botánico en casa", "Debian / Pop!_OS / CachyOS", "Graffiti / Muralismo", "Columbia / CAT / Sony"],
    bio: "Ama los animales, tiene su propio jardín botánico en casa y se sabe la clasificación de plantas por familia, género y especie. Su flow urbano viene del graffiti: su tío hacía muralismo inspirándose en flores.",
  },
] as const;

export default function HistoriaPage() {
  return (
    <div className="shell space-y-8 py-6 sm:py-8">
      {/* Encabezado tipo manual técnico */}
      <header className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-4 py-2 font-mono text-[11px] uppercase text-muted">
          <span>DOC-01 // NOSOTROS Y ORIGEN</span>
          <span>TESVG · SAN JOSÉ TENERÍA</span>
        </div>
        <div className="p-5 sm:p-6">
          <h1 className="text-2xl font-bold tracking-tight text-paper sm:text-3xl">
            Nosotros — La Freqüencia
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-paper-dim">
            Radio universitaria armada por 4 estudiantes de ingeniería del{" "}
            <strong className="text-paper">{SITE.school}</strong>. Sin cabinas caras ni rollo de
            startup: pura placa, cables, compas y música local corriendo desde San José Tenería.
          </p>
        </div>
      </header>

      {/* Sección ORIGEN — Semana del Ingeniero */}
      <section className="panel overflow-hidden" aria-labelledby="origen">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-4 py-2.5 font-mono text-[11px] uppercase text-muted">
          <span id="origen">INCIDENTE DE ORIGEN // SEMANA DEL INGENIERO · TESVG</span>
          <span>REGISTRO HISTÓRICO</span>
        </div>
        <div className="space-y-3 p-5 text-sm leading-relaxed text-paper-dim sm:p-6">
          <p>
            Todo empezó en la <strong className="text-paper">Semana del Ingeniero</strong> en el{" "}
            <strong className="text-paper">Tecnológico de Estudios Superiores de Villa Guerrero</strong>,
            durante una visita guiada de chavos de prepa.
          </p>
          <p>
            Jai dejó un robot sumo prendido y sin supervisión. El robot se siguió de largo y tiró el
            café de la línea de producción simulada de Sari (donde ella andaba explicando KPI). El
            café fue a caer directo encima de la ThinkPad de Xander justo cuando presumía su demo de
            análisis de red y ataque Hombre en el Medio (MITM).
          </p>
          <p>
            Encabronado por la ThinkPad mojada, Xander agarró la planta de Bry y la aventó a la
            cadena de producción de Sari. Bry se agüitó machín porque esa planta era su proyecto de
            cómo el suelo afecta el crecimiento. En pleno silencio incómodo, Jai solo soltó:
          </p>
          <blockquote className="rounded border-l-2 border-signal bg-surface-2/60 px-4 py-2.5 font-mono text-xs text-paper">
            “Dato curioso: el sensor no detectó la línea porque la mesa era blanca.”
          </blockquote>
          <p>
            Ahí se soltó la risa, limpiaron todo el desmadre juntos y se hicieron compas. Poco
            después juntaron sus cosas y armaron <strong className="text-paper">La Freqüencia</strong>{" "}
            en casa de Jai, en <strong className="text-paper">San José Tenería</strong>.
          </p>
        </div>
      </section>

      {/* Los 4 locutores — fichas técnicas + retrato vertical + boceto de libreta */}
      <section className="space-y-4" aria-labelledby="locutores-fichas">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
          <h2 id="locutores-fichas" className="text-lg font-bold text-paper">
            Los 4 ingenieros al mic
          </h2>
          <span className="font-mono text-[11px] uppercase text-muted">
            4 canales · rotación 24/7
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {HOSTS.map((host) => (
            <article key={host.id} className="panel flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-surface-2/60 px-4 py-2 font-mono text-[11px] text-muted">
                <span>
                  {host.code} // {host.nickname.toUpperCase()}
                </span>
                <span>{host.hours}</span>
              </div>

              <div className="flex flex-1 flex-col sm:flex-row">
                <div className="aspect-[9/16] w-full shrink-0 overflow-hidden border-b border-line bg-surface-2 sm:w-44 sm:border-b-0 sm:border-r">
                  <img
                    src={host.photo}
                    alt={`Retrato vertical de ${host.fullName} (${host.nickname})`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="text-lg font-bold text-paper">
                      {host.fullName}{" "}
                      <span className="font-mono text-sm font-normal text-signal">
                        ({host.nickname})
                      </span>
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-paper-dim">{host.career}</p>
                    <p className="mt-0.5 text-xs text-muted">{host.hometown}</p>
                  </div>

                  <p className="font-mono text-[11px] uppercase text-signal">{host.genres}</p>

                  <p className="text-xs leading-relaxed text-paper-dim">{host.bio}</p>

                  <div className="rounded border border-line bg-surface-2/50 p-2.5 text-xs">
                    <span className="block font-mono text-[10px] uppercase text-muted">
                      Proyecto Semana del Ingeniero
                    </span>
                    <span className="mt-0.5 block text-paper">{host.demo}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {host.gear.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-line bg-surface-2/40 px-2 py-0.5 font-mono text-[10px] text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <blockquote className="mt-auto border-t border-line pt-2.5 font-mono text-[11px] text-paper">
                    “{host.phrase}”
                  </blockquote>
                </div>
              </div>

              <details className="border-t border-line bg-surface-2/30 px-4 py-2.5 text-xs">
                <summary className="cursor-pointer font-mono text-[11px] uppercase text-muted hover:text-paper">
                  Ver boceto original de libreta ({host.nickname})
                </summary>
                <div className="mt-3 overflow-hidden rounded border border-line bg-surface">
                  <img
                    src={host.sketch}
                    alt={`Boceto original a mano de ${host.fullName} (${host.nickname})`}
                    className="mx-auto max-h-96 w-auto object-contain"
                  />
                </div>
              </details>
            </article>
          ))}
        </div>
      </section>

      {/* Pie de código abierto */}
      <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase text-muted">LICENCIA MIT // CÓDIGO ABIERTO</p>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-paper-dim">
            Todo el código, SQL y diagramas están abiertos en GitHub. Este código fue hecho en
            colaboración por Lott Campuzano, con Antigravity (Gemini) y OpenCode con DeepSeek v4.0
            free.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/participa" className="btn btn-signal">
            Mandar rolas
          </Link>
          <a
            href={SITE.github}
            target="_blank"
            rel="noreferrer noopener"
            className="btn"
          >
            GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
