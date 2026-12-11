"use client";

import { useMemo, useState } from "react";
import type { Artist } from "@/lib/types";
import { ArtistCard } from "./artist-card";

type Entry = {
  artist: Artist;
  plays: number;
  retention: number;
  songs: number;
};

export function ArtistExplorer({ entries }: { entries: Entry[] }) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("Todos");

  const genres = useMemo(() => {
    const set = new Set(entries.map((e) => e.artist.genre));
    return ["Todos", ...Array.from(set).sort((a, b) => a.localeCompare(b, "es"))];
  }, [entries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const genreOk = genre === "Todos" || entry.artist.genre === genre;
      const textOk =
        !needle ||
        entry.artist.name.toLowerCase().includes(needle) ||
        entry.artist.city.toLowerCase().includes(needle) ||
        entry.artist.genre.toLowerCase().includes(needle);
      return genreOk && textOk;
    });
  }, [entries, genre, query]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por género">
          {genres.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setGenre(option)}
              aria-pressed={genre === option}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                genre === option
                  ? "border-signal bg-signal text-[var(--on-signal)]"
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-paper"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <input
          id="artist-search"
          type="search"
          aria-label="Buscar artista o ciudad"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por nombre o ciudad…"
          className="field sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="panel mt-6 p-8 text-center">
          <p className="text-sm font-medium text-paper">No encontramos artistas con ese filtro.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setGenre("Todos");
            }}
            className="btn mt-4"
          >
            Ver todos
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => (
            <ArtistCard
              key={entry.artist.id}
              artist={entry.artist}
              plays={entry.plays}
              retention={entry.retention}
              songs={entry.songs}
            />
          ))}
        </div>
      )}
    </div>
  );
}
