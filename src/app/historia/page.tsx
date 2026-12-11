import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Historia",
  description:
    "La historia de La Frequencia y de sus cuatro locutores: Sarahí (Sari), Bryan (Bry), Jairo (Jai) y Alexander (Xander).",
};

const HOSTS = [
  {
    id: "sari",
    fullName: "Sarahí",
    nickname: "Sari",
    career: "Ingeniería Industrial",
    hours: "08:00 – 12:00",
    block: "Mañana Folk",
    focus: "Folk, regional mexicano, alternativo y bedroom pop",
    phrase: "A ver, escucha bien",
    photo: "/hosts/sari-vertical.jpg",
    story: [
      "Sarahí estudia Ingeniería Industrial y es quien pone orden cuando todavía nadie se termina su café. Llega puntual a abrir el bloque de la mañana con su libreta de apuntes: le importa saber de qué pueblo sale cada artista, cómo grabó su demo y que la programación corra como reloj.",
      "Es cálida cuando habla de música, pero directa cuando algo está fuera de lugar —especialmente si Alexander dejó cables tirados y tazas vacías de la madrugada anterior. Aunque siempre lo regaña por desordenado, le guarda café y termina cuidando que el proyecto no se descarrile.",
    ],
  },
  {
    id: "bry",
    fullName: "Bryan",
    nickname: "Bry",
    career: "Ingeniería en Innovación Agrícola",
    hours: "12:00 – 16:00",
    block: "Tarde Urbana",
    focus: "Pop, urbano, rap y derivados",
    phrase: "Mira, te lo digo en corto",
    photo: "/hosts/bry-vertical.jpg",
    story: [
      "Bryan estudia Ingeniería en Innovación Agrícola y entra al mediodía sin rodeos ni poses. Si una rola le gusta lo dice claro, y si algo suena falso también. Por su carrera trae siempre en la cabeza la botánica, los cultivos y la biología, así que no es raro escucharlo explicar un verso de rap comparándolo con cómo crecen las plantas cuando sí les da el sol.",
      "Le cae bien Jairo porque es el único que de verdad escucha sus comparaciones sin cambiarle de tema. Su bloque mantiene la tarde viva con urbano, pop independiente y rap hecho en la zona.",
    ],
  },
  {
    id: "jai",
    fullName: "Jairo",
    nickname: "Jai",
    career: "Ingeniería en Electrónica",
    hours: "16:00 – 20:00",
    block: "Atardecer Rock",
    focus: "Rock, metal y música retro",
    phrase: "Dato curioso:",
    photo: "/hosts/jai-vertical.jpg",
    story: [
      "Jairo estudia Ingeniería en Electrónica y es la enciclopedia friki de la cabina. Le obsesionan los amplificadores, los circuitos de audio, la historia del rock, los videojuegos, las películas y el anime; siempre encuentra una conexión real entre una canción nueva de la escena local y algún riff o referencia clásica.",
      "Bryan siempre lo molesta diciendo que se clava demasiado con la cultura pop, pero Jairo se lo toma como cumplido. Cuando cae el atardecer, toma los controles con guitarras, metal y clásicos que no pasan de moda.",
    ],
  },
  {
    id: "xander",
    fullName: "Alexander",
    nickname: "Xander",
    career: "Ingeniería en Sistemas",
    hours: "20:00 – 08:00",
    block: "Noche EDM",
    focus: "EDM / electrónica",
    phrase: "Wey, neta",
    photo: "/hosts/xander-vertical.jpg",
    story: [
      "Alexander estudia Ingeniería en Sistemas y es el alma desvelada y medio desastrosa de La Frequencia. Entre diagramas de redes, una Raspberry Pi, su laptop y una Maruchan a medianoche, suele perder la noción del tiempo y entrar corriendo a su turno riéndose de sí mismo.",
      "Nunca dura serio más de diez segundos y Sarahí lo trae en jaque por dejar todo regado en la mesa, pero cuando suelta el bloque nocturno de electrónica, house y edits de la escena, nadie le baja el volumen.",
    ],
  },
] as const;

export default function HistoriaPage() {
  return (
    <div className="shell space-y-10 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Historia</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          La Frequencia arrancó en {SITE.origin} como un experimento entre compas: una radio online
          sencilla para que las bandas y proyectos independientes de la zona tengan dónde sonar todo
          el día.
        </p>
      </header>

      <section className="space-y-4" aria-labelledby="quienes-somos">
        <div>
          <h2 id="quienes-somos" className="text-lg font-semibold text-paper">
            Los cuatro locutores
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
            Nota: Sarahí, Bryan, Jairo y Alexander son personajes de ficción creados para acompañar
            la programación con voces sintéticas cada tres canciones. Los artistas y la música sí
            provienen del catálogo real.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {HOSTS.map((host) => (
            <article
              key={host.id}
              className="panel flex flex-col overflow-hidden sm:flex-row"
            >
              <div className="aspect-[9/16] w-full shrink-0 overflow-hidden bg-surface-2 sm:w-44">
                <img
                  src={host.photo}
                  alt={`Retrato vertical de ${host.fullName} (${host.nickname})`}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-paper">
                    {host.fullName}{" "}
                    <span className="font-normal text-muted">({host.nickname})</span>
                  </h3>
                  <span className="font-mono text-[11px] text-muted">{host.hours}</span>
                </div>

                <p className="mt-1 text-xs font-medium text-signal">
                  {host.block} · {host.focus}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-muted">
                  Estudia {host.career}
                </p>

                <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-paper-dim">
                  {host.story.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>

                <p className="mt-auto pt-4 font-mono text-xs text-muted">
                  “{host.phrase}”
                </p>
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
            o armar tu propia estación comunitaria. Este código fue hecho en colaboración por Lott
            Campuzano, con Antigravity (Gemini) y OpenCode con DeepSeek v4.0 free.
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
