import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[60vh] flex-col justify-center py-16">
      <p className="meta">Error 404</p>
      <h1 className="display mt-4 text-[clamp(4rem,14vw,10rem)] leading-[0.76]">
        140.1
        <br />
        <span className="text-acid">no existe</span>
      </h1>
      <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
        Esa frecuencia no está en el dial. Regresa a la señal principal o revisa
        el directorio de artistas.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-acid">
          Ir al aire
        </Link>
        <Link href="/artistas" className="btn btn-ghost">
          Ver artistas
        </Link>
      </div>
    </section>
  );
}
