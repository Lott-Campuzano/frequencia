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
      <div className="flex flex-col gap-4 border-b border-line pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por género">
          {genres.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setGenre(option)}
              aria-pressed={genre === option}
              className={`border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                genre === option
                  ? "border-acid bg-acid text-ink"
                  : "border-line text-muted hover:border-paper hover:text-paper"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="w-full lg:w-72">
          <label htmlFor="artist-search" className="label mb-1.5 block">
            Buscar artista o ciudad
          </label>
          <input
            id="artist-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ej. Chimalhuacán, rock, Luna…"
            className="field"
          />
        </div>
      </div>

      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        {filtered.length} de {entries.length} artistas
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 border border-line bg-surface p-10 text-center">
          <p className="display text-2xl">Sin resultados</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            No hay artistas que coincidan con “{query || genre}”. Prueba con otra ciudad,
            género o limpia el filtro.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setGenre("Todos");
            }}
            className="btn btn-ghost mt-5"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry, index) => (
            <div key={entry.artist.id} className={index % 7 === 0 ? "lg:col-span-2" : ""}>
              <ArtistCard
                artist={entry.artist}
                plays={entry.plays}
                retention={entry.retention}
                songs={entry.songs}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
