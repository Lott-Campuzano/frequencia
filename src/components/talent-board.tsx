"use client";

import { useState } from "react";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { SubmissionForm } from "./submission-form";

type RoleItem = {
  title: string;
  category: string;
  summary: string;
  details: string;
  shortcut?: { href: string; label: string };
};

const ROLES: RoleItem[] = [
  {
    title: "Diseñadores gráficos",
    category: "Diseño",
    summary: "Identidad visual, portadas base, gráficos para redes y material de cada versión.",
    details: "Ideal si quieres piezas reales publicadas en un proyecto vivo y en las notas de lanzamiento.",
  },
  {
    title: "Diseñadores de interfaz (UI/UX)",
    category: "Diseño",
    summary: "Pulir la experiencia móvil y de escritorio, accesibilidad y flujos del reproductor y /admin.",
    details: "Figma, wireframes, pruebas de contraste y simplificación visual.",
  },
  {
    title: "Desarrolladores Frontend",
    category: "Código",
    summary: "Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS y Web Audio API.",
    details: "Componentes accesibles, reproductor con crossfade, espectrograma y rendimiento en móvil.",
  },
  {
    title: "Desarrolladores Backend",
    category: "Código",
    summary: "Supabase (PostgreSQL, RLS, Storage, Edge Functions en Deno), API routes, Docker y Tailscale.",
    details: "Migraciones seguras, optimización de consultas, colas de voz y observabilidad.",
  },
  {
    title: "Desarrolladores para mantener el proyecto",
    category: "Código",
    summary: "Revisión de PRs, orden de issues, pruebas automatizadas, CI/CD y documentación técnica.",
    details: "Ayudar a que el repositorio siga limpio y fácil de levantar para quien llegue nuevo.",
  },
  {
    title: "Ingeniería de audio y sonido",
    category: "Audio",
    summary: "Normalización de volumen (LUFS) entre canciones y locutores, ecualización y calidad del stream.",
    details: "Evitar saltos bruscos de volumen y mejorar las transiciones de la estación.",
  },
  {
    title: "Moderadores",
    category: "Comunidad",
    summary: "Revisar dedicatorias del buzón, validar nuevas rolas y cuidar el código de conducta.",
    details: "Mantener el espacio sano, sin spam y con respeto a los artistas.",
  },
  {
    title: "Artistas nuevos",
    category: "Música",
    summary: "Proyectos musicales independientes que quieran sonar gratis en la rotación.",
    details: "Nunca cobramos por sonar. Solo pedimos datos reales y una bio corta.",
    shortcut: { href: "/participa", label: "Ir a /participa" },
  },
  {
    title: "Curación musical y comunidad",
    category: "Música",
    summary: "Descubrir bandas y solistas locales, equilibrar la rotación y compartir el proyecto en redes.",
    details: "Darle espacio a música independiente real fuera de los algoritmos comerciales.",
  },
  {
    title: "Equipo legal y derechos de autor",
    category: "Legal",
    summary: "Licencias de difusión no exclusiva, derechos de autor en música independiente y privacidad.",
    details: "Estudiantes o profesionales de derecho que quieran asesorar un proyecto abierto sin fines de lucro.",
  },
  {
    title: "Patrocinadores",
    category: "Sostenibilidad",
    summary: "Negocios locales o marcas pequeñas que ayuden a pagar dominio, servidores y APIs.",
    details: "Mención natural al aire y presencia en portada sin intervenir en la línea editorial.",
    shortcut: { href: "/patrocinios", label: "Ir a /patrocinios" },
  },
  {
    title: "Usuarios beta (QA / probadores)",
    category: "Pruebas",
    summary: "Escuchar la radio en distintos celulares y navegadores y reportar fallos o cortes de audio.",
    details: "No necesitas saber programar: basta con usar la app y contarnos qué se rompió.",
  },
];

const ROLE_TITLES = ROLES.map((r) => r.title);

const WHAT_WE_OFFER = [
  {
    title: "Crédito público real",
    body: "Tu nombre, rol y enlaces (GitHub, portafolio, LinkedIn o Instagram) en el repositorio, en los créditos del sitio y en las notas de cada versión.",
  },
  {
    title: "Un proyecto vivo para tu portafolio",
    body: "Nada de ejercicios de juguete: código desplegado en producción con Next.js 15, Supabase con RLS, Web Audio API y Docker que puedes enseñar en entrevistas o prácticas.",
  },
  {
    title: "A tu ritmo y sin jefes",
    body: "Sin horarios obligatorios ni juntas eternas. Sirve igual mandar un solo PR al mes, diseñar una portada, revisar un texto legal o probar la app en tu teléfono.",
  },
  {
    title: "Transparencia si entra dinero",
    body: "Hoy el presupuesto es cero. Si mañana entran patrocinios o donaciones, primero se cubren costos reales de infraestructura (dominio, hosting, APIs) y todo se documenta abierto.",
  },
];

export function TalentBoard() {
  const [selectedRole, setSelectedRole] = useState<string>(ROLE_TITLES[0]);

  function pickRole(title: string) {
    setSelectedRole(title);
    const el = document.getElementById("postulacion");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <article className="space-y-8">
      {/* Anuncio #1: Convocatoria abierta */}
      <section className="panel space-y-5 p-5 sm:p-6" aria-labelledby="anuncio-talento">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs text-muted">
          <span className="font-medium text-signal">Anuncio #1 · Convocatoria abierta</span>
          <time dateTime="2026-12-11">11 de diciembre de 2026</time>
        </div>

        <div className="space-y-3">
          <h2 id="anuncio-talento" className="text-2xl font-bold text-paper sm:text-3xl">
            Buscamos gente para construir La Freqüencia juntos
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-paper-dim">
            Vamos directo al punto:{" "}
            <strong className="text-paper">no tenemos presupuesto ni sueldo que ofrecer</strong>.
            La Freqüencia es un proyecto independiente, de código abierto (licencia MIT), hecho por
            alguien que está aprendiendo en público y quiere levantar una radio musical local bien
            hecha junto con más gente que traiga ganas de crear.
          </p>
          <p className="max-w-3xl text-sm leading-relaxed text-paper-dim">
            No te vamos a prometer acciones fantasma ni “exposición mágica”. Lo que sí te ofrecemos
            es un proyecto real en producción donde tu trabajo cuenta, se ve y queda firmado con tu
            nombre:
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {WHAT_WE_OFFER.map((item) => (
            <div key={item.title} className="rounded-md border border-line bg-surface-2/50 p-3.5">
              <h3 className="text-base font-bold text-paper">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Perfiles abiertos */}
      <section className="space-y-4" aria-labelledby="perfiles-abiertos">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
          <h2 id="perfiles-abiertos" className="text-2xl font-bold text-paper">
            En qué puedes sumar
          </h2>
          <span className="text-xs text-muted">{ROLES.length} áreas abiertas</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {ROLES.map((role) => {
            const active = selectedRole === role.title;
            return (
              <div
                key={role.title}
                className={`panel flex flex-col justify-between gap-3 p-4 transition-colors ${
                  active ? "border-signal" : ""
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-paper">{role.title}</h3>
                    <span className="text-[11px] font-medium text-signal">{role.category}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-paper-dim">{role.summary}</p>
                  <p className="text-xs leading-relaxed text-muted">{role.details}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => pickRole(role.title)}
                    className={`btn min-h-8 px-3 py-1 text-xs ${active ? "btn-signal" : ""}`}
                  >
                    {active ? "Seleccionado abajo" : "Me apunto"}
                  </button>
                  {role.shortcut ? (
                    <Link
                      href={role.shortcut.href}
                      className="text-xs text-signal hover:underline"
                    >
                      {role.shortcut.label} →
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Formulario de postulación conectado a Supabase */}
      <section id="postulacion" className="scroll-mt-20 space-y-4" aria-labelledby="form-talento">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
          <div>
            <h2 id="form-talento" className="text-2xl font-bold text-paper">
              Quiero colaborar
            </h2>
            <p className="mt-1 text-xs text-muted">
              Tu mensaje llega directo a nuestra base de datos (Supabase) y lo revisamos personalmente.
            </p>
          </div>
          <a
            href={`${SITE.github}/issues`}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-signal hover:underline"
          >
            O abre un Issue / PR en GitHub →
          </a>
        </div>

        <SubmissionForm
          kind="talent"
          selectedRole={selectedRole}
          roleOptions={ROLE_TITLES}
        />
      </section>
    </article>
  );
}
