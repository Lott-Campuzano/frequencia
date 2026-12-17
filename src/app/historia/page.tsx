import type { Metadata } from "next";
import Link from "next/link";
import { StaggerItem, StaggerReveal } from "@/design-system/awwwards-motion";
import { LocutorSealBadge } from "@/design-system/primitives";
import { listLocutores } from "@/lib/repo";
import { HIDE_AUTHOR_IN_PROD_UI, SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Conoce la historia real detrás de La Freqüencia: cuatro amigos conectados por videollamada y audiollamada desde sus casas en el Estado de México compartiendo música independiente.",
};

function verticalPortrait(id: string, photoUrl?: string | null, gallery?: string[]): string {
  if (gallery && gallery.length > 0 && gallery[0]) return gallery[0];
  if (photoUrl) return photoUrl;
  return `/locutores/${id}-vertical.jpg`;
}

export default async function HistoriaPage() {
  const locutores = await listLocutores(false);

  return (
    <div className="shell space-y-10 py-6 sm:py-10">
      <header className="space-y-4 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-signal">
          Sin cabina física · En llamada desde casa · 24/7
        </p>
        <h1 className="text-3xl font-bold text-paper sm:text-5xl">
          Cuatro amigos, una llamada y música independiente
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-paper-dim sm:text-base">
          La Freqüencia no transmite desde una cabina profesional con vidrios blindados ni consolas
          millonarias. Nació entre cuatro estudiantes de ingeniería del {SITE.school} que se
          conectaban todas las noches por videollamada y audiollamada desde sus propias casas para
          compartir canciones independientes, platicar de sus carreras y reírse de lo cotidiano.
        </p>
      </header>

      <StaggerReveal className="space-y-8" staggerSec={0.09}>
        {locutores.map((loc) => {
          const displayName =
            loc.full_name && loc.full_name.toLowerCase() !== loc.name.toLowerCase()
              ? `${loc.full_name} (${loc.name})`
              : loc.name;
          const mainPhoto = verticalPortrait(loc.id, loc.photo_url, loc.gallery_urls);

          return (
            <StaggerItem key={loc.id}>
              <article className="panel overflow-hidden">
                <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-4">
                    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-2">
                      <img
                        src={mainPhoto}
                        alt={`Fotografía de ${displayName}`}
                        loading="lazy"
                        className="aspect-[3/4] w-full object-cover object-top"
                      />
                      <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-3.5 py-2.5">
                        <LocutorSealBadge
                          symbol={loc.badge_symbol}
                          color={loc.badge_color}
                          name={loc.name}
                          active
                          isPermanent={loc.is_permanent}
                        />
                        <span className="font-mono text-[11px] text-muted">{loc.block_hours}</span>
                      </div>
                    </div>

                    {loc.gallery_urls && loc.gallery_urls.length > 1 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {loc.gallery_urls.slice(0, 3).map((imgUrl, idx) => (
                          <img
                            key={`${loc.id}-gal-${idx}`}
                            src={imgUrl}
                            alt={`Momento de ${displayName} ${idx + 1}`}
                            loading="lazy"
                            className="aspect-square w-full rounded-lg border border-line object-cover object-top"
                          />
                        ))}
                      </div>
                    ) : null}

                    <blockquote className="rounded-xl border border-line bg-surface-2/70 p-4 text-xs italic leading-relaxed text-paper-dim">
                      “{loc.catchphrase}”
                    </blockquote>
                  </div>

                <div className="space-y-5 md:col-span-8">
                  <div className="border-b border-line pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold text-paper sm:text-3xl">{displayName}</h2>
                      <span className="pill font-mono text-[11px] text-muted">
                        {loc.is_permanent ? "Residente" : "Invitado especial"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {loc.career ? `${loc.career} · ` : ""}
                      {loc.hometown || SITE.origin}
                    </p>
                    <p className="mt-1 font-mono text-xs text-signal">
                      {loc.block_hours} · {loc.genre_focus}
                    </p>
                  </div>

                  {loc.bio_long ? (
                    <p className="text-sm leading-relaxed text-paper-dim">{loc.bio_long}</p>
                  ) : loc.bio_short ? (
                    <p className="text-sm leading-relaxed text-paper-dim">{loc.bio_short}</p>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-2">
                    {loc.story_origin ? (
                      <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
                        <h3 className="text-sm font-bold text-paper">Dónde creció</h3>
                        <p className="mt-1 text-xs leading-relaxed text-paper-dim">
                          {loc.story_origin}
                        </p>
                      </div>
                    ) : null}

                    {loc.story_turning_point ? (
                      <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
                        <h3 className="text-sm font-bold text-paper">Qué marcó su vocación</h3>
                        <p className="mt-1 text-xs leading-relaxed text-paper-dim">
                          {loc.story_turning_point}
                        </p>
                      </div>
                    ) : null}

                    {loc.story_radio_birth ? (
                      <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
                        <h3 className="text-sm font-bold text-paper">Cómo nació la radio en llamada</h3>
                        <p className="mt-1 text-xs leading-relaxed text-paper-dim">
                          {loc.story_radio_birth}
                        </p>
                      </div>
                    ) : null}

                    {loc.story_shared_memory ? (
                      <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
                        <h3 className="text-sm font-bold text-paper">Un recuerdo compartido</h3>
                        <p className="mt-1 text-xs leading-relaxed text-paper-dim">
                          {loc.story_shared_memory}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {loc.story_dreams ? (
                    <div className="rounded-xl border border-line bg-surface-2/50 p-4">
                      <h3 className="text-sm font-bold text-paper">Sueños y metas a futuro</h3>
                      <p className="mt-1 text-xs leading-relaxed text-paper-dim">
                        {loc.story_dreams}
                      </p>
                    </div>
                  ) : null}

                  {loc.sketch_url ? (
                    <details className="rounded-xl border border-line bg-surface-2/30 px-4 py-2.5 text-xs">
                      <summary className="cursor-pointer font-mono uppercase tracking-wider text-muted hover:text-paper">
                        Ver boceto original de libreta ({loc.name})
                      </summary>
                      <div className="mt-3">
                        <img
                          src={loc.sketch_url}
                          alt={`Boceto original de ${displayName}`}
                          loading="lazy"
                          className="max-h-96 rounded-lg border border-line object-contain"
                        />
                      </div>
                    </details>
                  ) : null}
                </div>
                </div>
              </article>
            </StaggerItem>
          );
        })}
      </StaggerReveal>

      <section className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-signal">
            Proyecto abierto · Licencia MIT
          </p>
          <p className="mt-1 max-w-xl text-sm text-paper-dim">
            {HIDE_AUTHOR_IN_PROD_UI
              ? "Todo el código, migraciones y arquitectura de La Freqüencia son abiertos para que la comunidad aprenda, proponga mejoras o monte su propia estación independiente."
              : "Todo el código, migraciones y arquitectura de La Freqüencia son abiertos en GitHub para la comunidad."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/participa" className="fq-tactile-btn fq-tactile-btn-signal">
            Mandar música
          </Link>
          <a
            href={SITE.github}
            target="_blank"
            rel="noreferrer noopener"
            className="fq-tactile-btn"
          >
            Ver en GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
