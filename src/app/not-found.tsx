import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[60vh] flex-col justify-center py-16">
      <p className="text-xs text-muted">Error 404</p>
      <h1 className="mt-2 text-5xl font-bold text-paper sm:text-6xl">
        Página no encontrada
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        Esa ruta no existe. Regresa a la señal principal o revisa el directorio de artistas.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-signal">
          Ir a la radio
        </Link>
        <Link href="/artistas" className="btn">
          Ver artistas
        </Link>
      </div>
    </section>
  );
}
