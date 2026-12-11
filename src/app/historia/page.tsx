import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, MicIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Historia",
  description:
    "Cómo nació La Frequencia en San José Tenería y quiénes son Xander, Sari, Bry y Jai, los cuatro locutores sintéticos. Lore ficticio, proyecto de código abierto.",
};

const HOSTS = [
  {
    name: "XANDER",
    hours: "20:00 — 08:00",
    focus: "EDM / Electrónica",
    accent: "text-signal",
    border: "border-signal",
    story:
      "Xander llegó a la cabina una madrugada con una USB llena de edits y ninguna intención de irse. Es el locutor de la noche: habla rápido, se ríe de sus propios errores y siempre está a punto de perder el hilo. Sari lo regaña por dejar los cables tirados; él responde con un chiste y vuelve a subir el volumen. Su mixtape es pura energía de pista: house, techno y electrónica que no pide permiso.",
    phrase: "Wey, neta",
  },
  {
    name: "SARI",
    hours: "08:00 — 12:00",
    focus: "Folk, regional, alternativo y bedroom pop",
    accent: "text-acid",
    border: "border-acid",
    story:
      "Sari abre la mañana con la libreta en la mano. Es la que ordena la programación, apunta qué artista suena y explica por qué una rola entra al bloque. Tiene poca paciencia para el desorden de Xander, pero le guarda café. Su mixtape es el más tranquilo de la casa: folk, regional mexicano, alternativo y bedroom pop para empezar el día sin prisa.",
    phrase: "A ver, escucha bien",
  },
  {
    name: "BRY",
    hours: "12:00 — 16:00",
    focus: "Pop, urbano y rap",
    accent: "text-live",
    border: "border-live",
    story:
      "Bry dice las cosas en corto y sin adornos. Le gusta la biología y la botánica, así que de repente explica una canción con un dato de plantas o animales y luego sigue como si nada. Es el que pone el pop y el urbano de la tarde, y el único que de verdad escucha a Jai cuando se emociona con la cultura pop.",
    phrase: "Mira, te lo digo en corto",
  },
  {
    name: "JAI",
    hours: "16:00 — 20:00",
    focus: "Rock, metal y música retro",
    accent: "text-paper",
    border: "border-paper",
    story:
      "Jai colecciona datos curiosos como otros coleccionan discos. Habla de películas, videojuegos, anime e historia del rock, y siempre intenta conectar el dato con la rola que acaba de sonar. Bry dice que habla demasiado; Jai lo toma como un cumplido. Su mixtape es el del atardecer: guitarras, metal y clásicos que no necesitan presentación.",
    phrase: "Dato curioso:",
  },
] as const;

export default function HistoriaPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="meta">{SITE.origin}</p>
            <p className="meta">Lore ficticio · Proyecto abierto</p>
          </div>

          <h1 className="display mt-6 text-[clamp(3.6rem,11vw,8rem)] leading-[0.76]">
            LA
            <br />
            <span className="text-signal">HISTORIA</span>
          </h1>

          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <p className="text-pretty text-sm leading-relaxed text-paper/85 lg:col-span-7">
              La Frequencia nació en San José Tenería, Tenancingo, Estado de México,
              con una idea sencilla: que la música que se hace en el pueblo tenga un
              lugar donde sonar. No hay cabina de cristal ni programas en vivo. Hay
              cuatro locutores sintéticos, un catálogo de artistas locales y una
              radio que corre todo el día.
            </p>

            <aside className="border border-signal/60 bg-signal/5 p-4 lg:col-span-5">
              <p className="meta text-signal">Aviso de ficción</p>
              <p className="mt-2 text-pretty text-sm leading-relaxed text-paper/85">
                La historia de Xander, Sari, Bry y Jai es <strong>ficción</strong>.
                Son personajes y voces sintéticas creadas para la estación; no son
                personas reales ni representan a nadie. Los datos de artistas y
                canciones que suenan sí vienen del catálogo real de La Frequencia.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <div className="shell">
        <section className="py-10 sm:py-14" aria-labelledby="origen">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="origen" className="display text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.82]">
                Cómo nació
              </h2>
            </div>
            <div className="space-y-4 text-pretty text-sm leading-relaxed text-muted lg:col-span-8">
              <p>
                Todo empezó como un experimento: una computadora vieja, una bocina
                prestada y una lista de bandas de la zona que nadie estaba tocando en
                la radio. La idea era armar una estación que no dependiera de un
                horario humano. Canciones locales, una voz cada tres rolas y cero
                programas en vivo.
              </p>
              <p>
                Con el tiempo el experimento se volvió un proyecto de código abierto.
                Cualquiera puede revisar cómo funciona, proponer cambios o levantar su
                propia versión. La Frequencia no cobra por sonar: la selección se arma
                con el catálogo y con lo que el equipo va escuchando. Si un artista
                quiere participar, manda su material y el equipo decide si entra a la
                rotación.
              </p>
              <p>
                La estación toma su nombre de la frecuencia: un lugar en el dial que no
                existe en la banda real, pero que sirve para recordar que toda radio
                empieza con alguien que sintoniza algo que no estaba ahí antes.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-10 sm:py-14" aria-labelledby="locutores">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="locutores" className="display text-[clamp(2.8rem,7vw,5.4rem)] leading-[0.82]">
              Los cuatro<span className="text-signal">.</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              Cada uno tiene un horario, un carácter y su propio mixtape. La voz cambia
              con la hora; la música también.
            </p>
          </div>

          <div className="mt-6 space-y-0">
            {HOSTS.map((host) => (
              <article
                key={host.name}
                className="grid gap-4 border-t border-line py-6 lg:grid-cols-12 lg:gap-8"
              >
                <div className="lg:col-span-4">
                  <h3 className={`display text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.8] ${host.accent}`}>
                    {host.name}
                  </h3>
                  <p className="meta mt-3">{host.hours}</p>
                  <p className="meta mt-1.5">{host.focus}</p>
                </div>
                <div className={`border-l-2 pl-4 lg:col-span-8 ${host.border}`}>
                  <p className="text-pretty text-sm leading-relaxed text-paper/85">
                    {host.story}
                  </p>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    “{host.phrase}”
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-line py-10 sm:py-14" aria-labelledby="proyecto">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 id="proyecto" className="display text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.82]">
                Proyecto
                <br />
                abierto
              </h2>
              <a
                href={SITE.github}
                target="_blank"
                rel="noreferrer noopener"
                className="rail-link mt-6"
              >
                Ver el código en GitHub <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="space-y-4 text-pretty text-sm leading-relaxed text-muted lg:col-span-7">
              <p>
                La Frequencia es software libre bajo licencia MIT. El código del sitio,
                el motor de radio, la integración con Supabase y la documentación están
                en el repositorio. Puedes clonarlo, adaptarlo a tu comunidad y levantar
                tu propia estación.
              </p>
              <p>
                El proyecto no vende datos, no cobra por entrar a la rotación y no
                promete más de lo que puede cumplir. La música pertenece a sus autores;
                el código pertenece a quien lo quiera mejorar.
              </p>
              <dl className="grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
                <div>
                  <dt className="meta">Licencia</dt>
                  <dd className="display mt-1.5 text-3xl leading-none">MIT</dd>
                </div>
                <div>
                  <dt className="meta">Rotación</dt>
                  <dd className="display mt-1.5 text-3xl leading-none">3 + 1</dd>
                </div>
                <div>
                  <dt className="meta">Programas en vivo</dt>
                  <dd className="display mt-1.5 text-3xl leading-none text-acid">0</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-10 sm:py-14" aria-labelledby="es-y-no-es">
          <h2 id="es-y-no-es" className="display text-[clamp(2.4rem,5.5vw,4rem)] leading-[0.82]">
            Lo que sí y lo que no
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="border border-line bg-surface p-5">
              <p className="meta text-acid">Sí</p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-paper/85">
                <li>Música de artistas locales, elegida por el equipo.</li>
                <li>Cuatro locutores sintéticos con su propio mixtape.</li>
                <li>Una intervención de voz cada tres canciones.</li>
                <li>Un catálogo que crece con las solicitudes que llegan.</li>
              </ul>
            </div>
            <div className="border border-line bg-surface p-5">
              <p className="meta text-signal">No</p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-paper/85">
                <li>Programas en vivo ni locutores reales.</li>
                <li>TTS del navegador ni voces improvisadas.</li>
                <li>Datos de artistas inventados para rellenar.</li>
                <li>Pago por aparecer en la rotación.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-10 sm:py-14">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="meta flex items-center gap-2 text-signal">
                <MicIcon className="h-3.5 w-3.5" /> Convocatoria abierta
              </p>
              <h2 className="display mt-3 text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.82]">
                ¿Haces música?
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
                Manda tus datos y tus rolas. Si tu material encaja con la programación,
                el equipo te contacta. También puedes escribir si tienes un negocio y
                quieres patrocinar un bloque.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/participa" className="btn btn-signal">
                Enviar mi música <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/patrocinios" className="btn btn-ghost">
                Patrocinar
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
