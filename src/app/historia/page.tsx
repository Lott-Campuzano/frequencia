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
    fullName: "Alexander",
    nickname: "Xander",
    career: "Ingeniería en Sistemas",
    hometown: "San José Chalmita, Zumpahuacán, Edomex",
    hours: "20:00 – 00:00",
    genres: "EDM · Electrónica · Glitch",
    demo: "Script para análisis de red y ataque Hombre en el Medio (MITM)",
    phrase: "¡Órale!, ya casi hackeo el WiFi... me falta ver un tutorial.",
    photo: "/hosts/xander-vertical.jpg",
    sketch: "/hosts/xander-boceto.jpg",
    bio: "Se cree hacker, ama Linux y Kali (aunque todavía busca tutoriales), las historias detrás de videojuegos, películas, series y el mundo de la programación. En la radio es el alma del relajo: llega tarde y deja cables hechos bola, pero levanta la noche con EDM, electrónica y glitch.",
  },
  {
    id: "sari",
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
    bio: "Creció en familia humilde, por eso es la más altruista y cálida del grupo. Siempre trae café mexicano extra y le encanta platicar de café de especialidad, deportes de contacto, anime y arte expresionista. Pone orden y hace que la radio jale como línea de producción.",
  },
  {
    id: "jai",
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
    bio: "Neurodivergente y apasionado de la animación tradicional, el cine retro, la serigrafía y los eventos de arte y cine en México, además de Espressif, MicroPython y los robots sumo. En su casa en San José Tenería nació la radio, y él es quien mantiene todo el equipo vivo.",
  },
  {
    id: "bry",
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
    bio: "Ama los animales, la biodiversidad mexicana y tiene su propio jardín botánico en casa, donde clasifica plantas por familia, género y especie. Su flow urbano viene del graffiti: su tío hacía muralismo inspirándose en flores, y además crea arte digital en Linux.",
  },
] as const;

export default function HistoriaPage() {
  return (
    <div className="shell space-y-8 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-3xl font-bold text-paper sm:text-4xl">Nosotros</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
          La Freqüencia es un proyecto de radio en línea hecho por{" "}
          <strong className="text-paper">Lott Campuzano</strong>. Los personajes y la historia que
          vas a leer aquí son ficticios y están ambientados en el{" "}
          <strong className="text-paper">{SITE.school}</strong>.
        </p>
      </header>

      <section className="panel space-y-3 p-5 text-sm leading-relaxed text-paper-dim sm:p-6" aria-labelledby="origen">
        <h2 id="origen" className="text-xl font-bold text-paper">
          Cómo empezó la historia
        </h2>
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
          Enojadísimo por la ThinkPad mojada, Xander agarró la planta de Bry y la aventó a la
          cadena de producción de Sari. Bry se agüitó machín porque esa planta era su proyecto de
          cómo el suelo afecta el crecimiento. En pleno silencio incómodo, Jai solo soltó:
        </p>
        <blockquote className="border-l-2 border-signal pl-4 italic text-paper">
          “Dato curioso: el sensor no detectó la línea porque la mesa era blanca.”
        </blockquote>
        <p>
          Ahí se soltó la risa, limpiaron todo el relajo juntos y se hicieron grandes amigos. Poco
          después juntaron sus cosas y armaron <strong className="text-paper">La Freqüencia</strong>{" "}
          en casa de Jai, en <strong className="text-paper">San José Tenería</strong>.
        </p>
      </section>

      <section className="space-y-4" aria-labelledby="locutores-fichas">
        <h2 id="locutores-fichas" className="text-2xl font-bold text-paper">
          Los 4 locutores
        </h2>

        <div className="grid gap-6 md:grid-cols-2">
          {HOSTS.map((host) => (
            <article key={host.id} className="panel flex flex-col overflow-hidden">
              <div className="flex flex-1 flex-col sm:flex-row">
                <div className="aspect-[9/16] w-full shrink-0 overflow-hidden border-b border-line bg-surface-2 sm:w-44 sm:border-b-0 sm:border-r">
                  <img
                    src={host.photo}
                    alt={`Retrato vertical de ${host.fullName} (${host.nickname})`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xl font-bold text-paper">
                        {host.fullName}{" "}
                        <span className="text-base font-normal text-signal">({host.nickname})</span>
                      </h3>
                      <span className="font-mono text-[11px] text-muted">{host.hours}</span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-paper-dim">{host.career}</p>
                    <p className="text-xs text-muted">{host.hometown}</p>
                  </div>

                  <p className="text-xs font-medium text-signal">{host.genres}</p>
                  <p className="text-xs leading-relaxed text-paper-dim">{host.bio}</p>

                  <p className="text-xs text-muted">
                    <span className="font-medium text-paper-dim">Proyecto:</span> {host.demo}.
                  </p>

                  <blockquote className="mt-auto border-t border-line pt-2.5 text-xs italic text-paper">
                    “{host.phrase}”
                  </blockquote>
                </div>
              </div>

              <details className="border-t border-line px-4 py-2.5 text-xs">
                <summary className="cursor-pointer text-muted hover:text-paper">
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

      <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-xs leading-relaxed text-paper-dim">
          Código abierto bajo licencia MIT. Hecho por Lott Campuzano, con ayuda de Antigravity
          (Gemini) y OpenCode con DeepSeek v4.0 free.
        </p>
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
            GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
