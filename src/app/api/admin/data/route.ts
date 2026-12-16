import { bad, guardAdmin, json } from "@/lib/api";
import {
  getEmergencyState,
  getLatestContext,
  listAnnouncements,
  listArtistStats,
  listArtists,
  listAudit,
  listLocutores,
  listMediaSecurityLogs,
  listMessages,
  listModerationLogs,
  listModerationTerms,
  listSongs,
  listSponsors,
  listSubmissions,
  listVoiceSegments,
  sessionSummary,
} from "@/lib/repo";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  try {
    const [
      locutores,
      artists,
      songs,
      sponsors,
      announcements,
      moderationTerms,
      moderationLogs,
      mediaSecurityLogs,
      emergency,
      context,
      stats,
      segments,
      sessions,
      audit,
      submissions,
      messages,
    ] = await Promise.all([
      listLocutores(true),
      listArtists(false),
      listSongs(false),
      listSponsors(),
      listAnnouncements(false),
      listModerationTerms(false),
      listModerationLogs(40),
      listMediaSecurityLogs(40),
      getEmergencyState(),
      getLatestContext(),
      listArtistStats(),
      listVoiceSegments(25),
      sessionSummary(),
      listAudit(40),
      listSubmissions(60),
      listMessages(60),
    ]);

    return json({
      locutores,
      artists,
      songs,
      sponsors,
      announcements,
      moderationTerms,
      moderationLogs,
      mediaSecurityLogs,
      emergency,
      context,
      stats,
      segments,
      sessions,
      audit,
      submissions,
      messages,
      mode: dataMode(),
    });
  } catch {
    return bad("No se pudieron cargar los datos de administración.", 500);
  }
}
