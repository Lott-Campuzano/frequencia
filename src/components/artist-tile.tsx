import type { Artist } from "@/lib/types";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function hash(name: string): number {
  let value = 0;
  for (let i = 0; i < name.length; i += 1) value = (value * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(value);
}

export function ArtistTile({
  artist,
  size = "md",
  className = "",
}: {
  artist: Artist | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const name = artist?.name ?? "FREQUENCIA";
  const h = hash(name);
  const rotation = (h % 9) - 4;
  const dimension =
    size === "lg" ? "text-[clamp(3rem,8vw,6rem)]" : size === "sm" ? "text-3xl" : "text-5xl";

  return (
    <div
      className={`art-tile grid place-items-center border border-line ${className}`}
      aria-hidden="true"
    >
      <span
        className={`display relative z-10 text-paper/90 ${dimension}`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        {initials(name)}
      </span>
      <span className="absolute bottom-2 left-2 z-10 font-mono text-[9px] uppercase tracking-[0.18em] text-paper/60">
        {artist?.genre ?? "Señal"}
      </span>
      <span
        className="absolute right-2 top-2 z-10 h-2 w-2 rounded-full"
        style={{ background: h % 2 === 0 ? "var(--signal)" : "var(--acid)" }}
      />
    </div>
  );
}
