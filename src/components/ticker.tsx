export function Ticker({ items, live }: { items: string[]; live?: boolean }) {
  const line = items.filter(Boolean).join("   ✳   ");
  const content = line || "LA FREQUENCIA 140.1 · Locutores sintéticos, mixtape propio";

  return (
    <div className="overflow-hidden border-y border-line bg-acid text-ink" aria-hidden="true">
      <div className="marquee-track py-2">
        {[0, 1].map((copy) => (
          <span
            key={copy}
            className="flex whitespace-nowrap pr-10 font-mono text-[11px] font-medium uppercase tracking-[0.18em]"
          >
            {live ? <span className="mr-6 inline-flex items-center gap-2">● EN VIVO</span> : null}
            {content}
            <span className="ml-10">✳</span>
          </span>
        ))}
      </div>
    </div>
  );
}
