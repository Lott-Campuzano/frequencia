import type { Metadata } from "next";
import Link from "next/link";
import { TalentBoard } from "@/components/talent-board";
import { listAnnouncements } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Anuncios",
  description:
    "Avisos oficiales, eventos culturales y convocatorias abiertas administradas desde La Freqüencia.",
};

const CATEGORY_LABELS: Record<string, string> = {
  aviso: "Aviso",
  evento: "Evento",
  convocatoria: "Convocatoria",
  patrocinio: "Patrocinio",
  comunidad: "Comunidad",
};

export default async function AnunciosPage() {
  const announcements = await listAnnouncements(true);

  return (
    <div className="shell space-y-8 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-3xl font-bold text-paper sm:text-4xl">Anuncios</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Avisos publicados desde la estación, eventos culturales y convocatorias abiertas para
          colaborar en La Freqüencia.
        </p>
      </header>

      {announcements.length > 0 ? (
        <section aria-label="Avisos publicados" className="space-y-4">
          {announcements.map((item) => (
            <article key={item.id} className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="pill font-mono text-[11px] uppercase text-signal">
                  {CATEGORY_LABELS[item.category] ?? item.category}
                </span>
                {item.is_pinned ? (
                  <span className="pill font-mono text-[11px] text-paper">Destacado</span>
                ) : null}
                <time className="ml-auto font-mono text-[11px] text-muted" dateTime={item.created_at}>
                  {new Intl.DateTimeFormat("es-MX", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  }).format(new Date(item.created_at))}
                </time>
              </div>
              <h2 className="mt-3 text-xl font-bold text-paper sm:text-2xl">{item.title}</h2>
              <p className="mt-1.5 text-sm font-medium text-paper-dim">{item.summary}</p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {item.body}
              </p>
              {item.cta_label && item.cta_url ? (
                <div className="mt-4">
                  {item.cta_url.startsWith("/") || item.cta_url.startsWith("#") ? (
                    <Link href={item.cta_url} className="fq-tactile-btn fq-tactile-btn-signal text-xs">
                      {item.cta_label}
                    </Link>
                  ) : (
                    <a
                      href={item.cta_url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="fq-tactile-btn fq-tactile-btn-signal text-xs"
                    >
                      {item.cta_label}
                    </a>
                  )}
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      <div id="convocatoria-talento">
        <TalentBoard />
      </div>
    </div>
  );
}
