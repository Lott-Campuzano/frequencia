import { json } from "@/lib/api";
import { listArtistStats, listArtists, listSongs } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  const [artists, songs, stats] = await Promise.all([
    listArtists(true),
    listSongs(true),
    listArtistStats(),
  ]);

  const enriched = artists.map((a) => {
    const stat = stats.find((s) => s.artist === a.name);
    return {
      ...a,
      songs: songs.filter((s) => s.artist_id === a.id).length,
      plays: stat?.plays ?? 0,
      avg_listeners: stat?.avg_listeners_during_song ?? 0,
      retention: stat?.retention_percent ?? 0,
    };
  });

  return json({ artists: enriched });
}
