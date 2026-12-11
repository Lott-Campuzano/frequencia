import type { Artist } from "@/lib/types";
import { CoverArt } from "./cover-art";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
  const name = artist?.name ?? "La Frequencia";
  const badge =
    size === "lg" ? "text-[11px] px-2.5 py-1.5" : size === "sm" ? "text-[9px] px-1.5 py-1" : "text-[10px] px-2 py-1";

  return (
    <div className={`art-tile ${className}`}>
      <CoverArt name={name} title={`Portada de ${name}`} className="absolute inset-0 h-full w-full" />
      <span
        className={`absolute left-2 top-2 z-10 border border-paper/30 bg-ink/80 font-mono uppercase leading-none tracking-[0.16em] text-paper ${badge}`}
        aria-hidden="true"
      >
        {initials(name)}
      </span>
    </div>
  );
}
