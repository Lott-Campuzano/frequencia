/**
 * Recolector y gestor de temas reales por identidad y lugar de origen (`locutor_topics`).
 *
 * Por qué existe:
 * - Para que los locutores no repitan siempre las mismas frases ni dependan de datos
 *   inventados, este módulo recopila noticias y curiosidades reales alineadas a los
 *   intereses y pueblos de cada personaje usando fuentes públicas gratuitas sin API key
 *   (Google News RSS, Reddit JSON público, Fandom MediaWiki, Jikan, iNaturalist,
 *   Wikipedia ES, Open-Meteo y OpenStreetMap Overpass), con conector opcional para
 *   `GOOGLE_MAPS_API_KEY`.
 *
 * Cómo funciona y cuándo se ejecuta:
 * - Mantiene la lógica pura separada en `src/lib/locutor-topics-core.ts` (perfiles,
 *   semillas y rotación `selectLeastUsedTopic`) para facilitar pruebas unitarias.
 * - Al pedir el siguiente tema (`getNextTopicForLocutor`), respeta un TTL de 4 horas y
 *   deduplica refrescos concurrentes (`inFlightRefresh`) para no saturar APIs externas.
 * - Si alguna fuente externa falla o tarda demasiado, se ignora en silencio y se rota
 *   sobre los temas ya guardados en Supabase/local o las semillas verificadas.
 */
import {
  formatLocutorTopicForPrompt,
  LOCUTOR_PROFILES,
  normalizeTitleKey,
  seedTopicsForLocutor,
  selectLeastUsedTopic,
  type LocutorIdentityProfile,
} from "./locutor-topics-core";
import { listLocutorTopics, markLocutorTopicUsed, upsertLocutorTopics } from "./repo";
import type { LocutorId, LocutorTopic, LocutorTopicCategory } from "./types";

export {
  formatLocutorTopicForPrompt,
  LOCUTOR_PROFILES,
  normalizeTitleKey,
  seedTopicsForLocutor,
  selectLeastUsedTopic,
  type LocutorIdentityProfile,
};

export type NewLocutorTopic = Omit<LocutorTopic, "id" | "used_count" | "last_used_at">;

const USER_AGENT = "LaFrequencia/3.0.0 (+https://github.com/Lott-Campuzano/frequencia)";
const REFRESH_TTL_MS = 4 * 60 * 60 * 1000; // 4 horas
const inFlightRefresh = new Map<string, Promise<unknown>>();

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchJsonSafe(url: string, timeout = 6500): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeout),
      headers: {
        "user-agent": USER_AGENT,
        accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchGoogleNews(
  locutorId: LocutorId,
  query: string,
  category: LocutorTopicCategory,
  max = 3,
  sourceTag = "google_news",
): Promise<NewLocutorTopic[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
      query,
    )}&hl=es-419&gl=MX&ceid=MX:es-419`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6500),
      headers: { "user-agent": USER_AGENT },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, max + 2);
    const out: NewLocutorTopic[] = [];
    const now = new Date().toISOString();

    for (const m of matches) {
      if (out.length >= max) break;
      const rawTitle = m[1].match(/<title>([\s\S]*?)<\/title>/i)?.[1];
      const rawLink = m[1].match(/<link>([\s\S]*?)<\/link>/i)?.[1];
      const rawDesc = m[1].match(/<description>([\s\S]*?)<\/description>/i)?.[1];
      if (!rawTitle) continue;
      let title = decodeXml(rawTitle).replace(/\s+-\s+[^-]{2,60}$/, "").trim();
      if (title.length < 10) continue;
      title = title.slice(0, 220);
      const key = normalizeTitleKey(title);
      if (key.length < 4) continue;

      const cleanDesc = rawDesc ? decodeXml(rawDesc).slice(0, 260) : "";
      const hasExtraContext =
        cleanDesc.length > title.length + 25 &&
        !cleanDesc.toLowerCase().startsWith(title.toLowerCase().slice(0, 40));
      const summary = hasExtraContext
        ? `Noticia reciente real: ${title}. Detalle: ${cleanDesc}`.slice(0, 620)
        : `Noticia reciente real: ${title}.`;

      out.push({
        locutor_id: locutorId,
        category,
        source: sourceTag,
        title_key: key,
        title,
        summary,
        url: rawLink ? decodeXml(rawLink).slice(0, 480) : null,
        fetched_at: now,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchRedditHot(
  locutorId: LocutorId,
  subreddit: string,
  max = 2,
): Promise<NewLocutorTopic[]> {
  const url = `https://www.reddit.com/r/${encodeURIComponent(
    subreddit,
  )}/hot.json?limit=8&raw_json=1`;
  const data = (await fetchJsonSafe(url, 6000)) as {
    data?: {
      children?: {
        data?: {
          title?: string;
          stickied?: boolean;
          over_18?: boolean;
          permalink?: string;
          score?: number;
        };
      }[];
    };
  } | null;

  const children = data?.data?.children ?? [];
  const now = new Date().toISOString();
  const out: NewLocutorTopic[] = [];

  for (const child of children) {
    if (out.length >= max) break;
    const post = child.data;
    if (!post?.title || post.stickied || post.over_18) continue;
    const title = post.title.replace(/\s+/g, " ").trim().slice(0, 220);
    const key = normalizeTitleKey(title);
    if (key.length < 6) continue;
    out.push({
      locutor_id: locutorId,
      category: "interest",
      source: `reddit:r/${subreddit}`,
      title_key: key,
      title,
      summary: `Tendencia real en r/${subreddit} (${post.score ?? 0} votos): "${title}".`,
      url: post.permalink ? `https://www.reddit.com${post.permalink}`.slice(0, 480) : null,
      fetched_at: now,
    });
  }
  return out;
}

/**
 * Fandom MediaWiki API pública (sin API key): trae artículos activos recientemente
 * en wikis de cultura pop, cyberpunk, anime, videojuegos o hip-hop según el locutor.
 */
async function fetchFandomRecent(
  locutorId: LocutorId,
  wikiHost: string,
  wikiLabel: string,
  max = 2,
): Promise<NewLocutorTopic[]> {
  const url = `https://${wikiHost}/api.php?action=query&list=recentchanges&rcnamespace=0&rctype=edit|new&rclimit=10&format=json`;
  const data = (await fetchJsonSafe(url, 5500)) as {
    query?: {
      recentchanges?: { title?: string; pageid?: number }[];
    };
  } | null;

  const changes = data?.query?.recentchanges ?? [];
  const now = new Date().toISOString();
  const out: NewLocutorTopic[] = [];
  const seen = new Set<string>();

  for (const item of changes) {
    if (out.length >= max) break;
    const raw = item.title?.trim();
    if (!raw || raw.includes(":") || raw.length < 3 || seen.has(raw)) continue;
    seen.add(raw);
    const title = `Tema activo en ${wikiLabel}: ${raw}`.slice(0, 220);
    const key = normalizeTitleKey(title);
    if (key.length < 4) continue;
    out.push({
      locutor_id: locutorId,
      category: "interest",
      source: `fandom:${wikiHost}`,
      title_key: key,
      title,
      summary: `Artículo con actividad reciente en ${wikiLabel}: "${raw}".`,
      url: `https://${wikiHost}/wiki/${encodeURIComponent(raw.replace(/\s+/g, "_"))}`.slice(0, 480),
      fetched_at: now,
    });
  }
  return out;
}

/** Jikan v4 (MyAnimeList abierto, sin API key): estrenos actuales de temporada para Jai y Sari (otaku). */
async function fetchJikanSeasonalAnime(locutorId: LocutorId, max = 3): Promise<NewLocutorTopic[]> {
  const data = (await fetchJsonSafe(
    `https://api.jikan.moe/v4/seasons/now?limit=${max + 2}&sfw=true`,
    6500,
  )) as {
    data?: {
      title?: string;
      score?: number | null;
      genres?: { name?: string }[];
      url?: string;
    }[];
  } | null;

  const list = data?.data ?? [];
  const now = new Date().toISOString();
  const out: NewLocutorTopic[] = [];

  for (const item of list) {
    if (out.length >= max) break;
    if (!item.title) continue;
    const title = `Anime en emisión: ${item.title}`.slice(0, 220);
    const genres = (item.genres ?? [])
      .map((g) => g.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(", ");
    const scorePart = typeof item.score === "number" ? ` (calificación ${item.score} en MyAnimeList)` : "";
    const key = normalizeTitleKey(title);
    if (key.length < 4) continue;
    out.push({
      locutor_id: locutorId,
      category: "interest",
      source: "jikan_mal",
      title_key: key,
      title,
      summary: `${item.title} está en emisión esta temporada${genres ? ` (${genres})` : ""}${scorePart}.`,
      url: item.url ? item.url.slice(0, 480) : null,
      fetched_at: now,
    });
  }
  return out;
}

/** iNaturalist v1 (sin API key): observaciones reales recientes de flora y fauna en Edomex para Bry. */
async function fetchINaturalistEdomex(locutorId: LocutorId, max = 3): Promise<NewLocutorTopic[]> {
  const url =
    "https://api.inaturalist.org/v1/observations?place_id=10256&per_page=8&order=desc&order_by=created_at&locale=es&quality_grade=research";
  const data = (await fetchJsonSafe(url, 6500)) as {
    results?: {
      uri?: string;
      place_guess?: string;
      taxon?: {
        name?: string;
        preferred_common_name?: string;
      };
    }[];
  } | null;

  const list = data?.results ?? [];
  const now = new Date().toISOString();
  const out: NewLocutorTopic[] = [];
  const seen = new Set<string>();

  for (const obs of list) {
    if (out.length >= max) break;
    const sci = obs.taxon?.name?.trim();
    const common = obs.taxon?.preferred_common_name?.trim();
    if (!sci || seen.has(sci)) continue;
    seen.add(sci);
    const display = common ? `${common} (${sci})` : sci;
    const place = obs.place_guess?.trim() || "Estado de México";
    const title = `Avistamiento real en Edomex: ${display}`.slice(0, 220);
    const key = normalizeTitleKey(title);
    if (key.length < 4) continue;
    out.push({
      locutor_id: locutorId,
      category: "interest",
      source: "inaturalist",
      title_key: key,
      title,
      summary: `Observación científica verificada en iNaturalist: ${display}, registrada recientemente en ${place}.`,
      url: obs.uri ? obs.uri.slice(0, 480) : null,
      fetched_at: now,
    });
  }
  return out;
}

/** Wikipedia ES REST summary: contexto geográfico/cultural real del municipio de origen. */
async function fetchWikipediaHometown(profile: LocutorIdentityProfile): Promise<NewLocutorTopic | null> {
  const url = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    profile.wikiSlug,
  )}`;
  const data = (await fetchJsonSafe(url, 6000)) as {
    title?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
  } | null;

  if (!data?.extract || data.extract.length < 30) return null;
  const title = `Origen real: ${data.title || profile.municipality}`.slice(0, 220);
  return {
    locutor_id: profile.id,
    category: "hometown",
    source: "wikipedia_es",
    title_key: normalizeTitleKey(title),
    title,
    summary: data.extract.replace(/\s+/g, " ").trim().slice(0, 560),
    url: data.content_urls?.desktop?.page?.slice(0, 480) ?? null,
    fetched_at: new Date().toISOString(),
  };
}

/** Open-Meteo (sin API key): clima actual exacto en el pueblo de cada locutor. */
async function fetchHometownWeather(profile: LocutorIdentityProfile): Promise<NewLocutorTopic | null> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${profile.lat}&longitude=${profile.lon}&current=temperature_2m,precipitation,weather_code&timezone=America%2FMexico_City`;
  const data = (await fetchJsonSafe(url, 6000)) as {
    current?: { temperature_2m?: number; precipitation?: number; weather_code?: number };
  } | null;
  const cur = data?.current;
  if (!cur || typeof cur.temperature_2m !== "number") return null;
  const temp = Math.round(cur.temperature_2m);
  const rain = typeof cur.precipitation === "number" && cur.precipitation > 0;
  const title = `Clima hoy en ${profile.municipality}`.slice(0, 220);
  const summary = `En ${profile.hometown} ahorita están a ${temp}°C${
    rain ? " con lluvia" : ""
  } (dato real de Open-Meteo).`;
  return {
    locutor_id: profile.id,
    category: "weather",
    source: "open_meteo",
    title_key: normalizeTitleKey(title),
    title,
    summary,
    url: null,
    fetched_at: new Date().toISOString(),
  };
}

/**
 * Lugares reales cercanos al pueblo de origen:
 * - Si el usuario configura GOOGLE_MAPS_API_KEY, usa Google Places Nearby Search.
 * - Si no hay llave (por defecto), usa OpenStreetMap Overpass API gratis sin API key.
 */
async function fetchNearbyPlaces(profile: LocutorIdentityProfile): Promise<NewLocutorTopic | null> {
  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  const now = new Date().toISOString();

  if (googleKey) {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${profile.lat},${profile.lon}&radius=4000&language=es&key=${encodeURIComponent(
      googleKey,
    )}`;
    const data = (await fetchJsonSafe(url, 6000)) as {
      results?: { name?: string; vicinity?: string }[];
    } | null;
    const names = (data?.results ?? [])
      .map((p) => p.name?.trim())
      .filter((n): n is string => Boolean(n && n.length > 2))
      .slice(0, 5);
    if (names.length >= 2) {
      const title = `Lugares reales cerca de ${profile.municipality}`;
      return {
        locutor_id: profile.id,
        category: "hometown",
        source: "google_maps",
        title_key: normalizeTitleKey(title),
        title,
        summary: `Puntos reales cercanos a ${profile.hometown}: ${names.join(", ")}.`,
        url: null,
        fetched_at: now,
      };
    }
  }

  try {
    const query = `[out:json][timeout:5];(node["name"]["amenity"~"cafe|marketplace|place_of_worship|school|park"](around:3500,${profile.lat},${profile.lon});node["name"]["leisure"="park"](around:3500,${profile.lat},${profile.lon}););out 6;`;
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "user-agent": USER_AGENT,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      elements?: { tags?: { name?: string } }[];
    };
    const names = [...new Set((data.elements ?? []).map((e) => e.tags?.name?.trim()).filter(Boolean))].slice(0, 5);
    if (names.length < 1) return null;
    const title = `Lugares reales cerca de ${profile.municipality}`;
    return {
      locutor_id: profile.id,
      category: "hometown",
      source: "openstreetmap",
      title_key: normalizeTitleKey(title),
      title,
      summary: `Sitios reales mapeados alrededor de ${profile.hometown}: ${names.join(", ")}.`,
      url: null,
      fetched_at: now,
    };
  } catch {
    return null;
  }
}

export type LocutorTopicsRefreshResult = {
  locutorId: LocutorId;
  fetched: number;
  sources: string[];
};

export async function refreshTopicsForLocutor(locutorId: LocutorId): Promise<LocutorTopicsRefreshResult> {
  const profile = LOCUTOR_PROFILES[locutorId];
  if (!profile) return { locutorId, fetched: 0, sources: [] };
  const now = new Date().toISOString();

  const tasks: Promise<NewLocutorTopic[]>[] = [
    fetchGoogleNews(locutorId, profile.interestNewsQuery, "interest", 3, "google_news"),
    fetchGoogleNews(locutorId, profile.eventsAndDeepDiveQuery, "interest", 3, "google_news_mx_events"),
    fetchGoogleNews(locutorId, profile.hometownNewsQuery, "hometown", 2, "google_news"),
    ...profile.subreddits.map((sub) => fetchRedditHot(locutorId, sub, 2)),
    ...profile.fandomWikis.map((wiki) => fetchFandomRecent(locutorId, wiki.domain, wiki.label, 2)),
    fetchWikipediaHometown(profile).then((t) => (t ? [t] : [])),
    fetchHometownWeather(profile).then((t) => (t ? [t] : [])),
    fetchNearbyPlaces(profile).then((t) => (t ? [t] : [])),
  ];

  if (profile.enableJikanAnime) {
    tasks.push(fetchJikanSeasonalAnime(locutorId, 3));
  }
  if (profile.enableINaturalistEdomex) {
    tasks.push(fetchINaturalistEdomex(locutorId, 3));
  }

  const settled = await Promise.allSettled(tasks);
  const collected: NewLocutorTopic[] = profile.seeds.map((s) => ({
    locutor_id: locutorId,
    category: s.category,
    source: `${s.category}_profile`,
    title_key: normalizeTitleKey(s.title),
    title: s.title,
    summary: s.summary,
    url: null,
    fetched_at: now,
  }));

  for (const res of settled) {
    if (res.status === "fulfilled" && res.value.length) {
      collected.push(...res.value);
    }
  }

  const unique = new Map<string, NewLocutorTopic>();
  for (const item of collected) {
    if (!unique.has(item.title_key)) unique.set(item.title_key, item);
  }
  const rows = [...unique.values()];
  await upsertLocutorTopics(rows).catch(() => undefined);

  const liveSources = [...new Set(rows.map((r) => r.source).filter((s) => !s.endsWith("_profile")))];
  return {
    locutorId,
    fetched: rows.length,
    sources: liveSources,
  };
}

export async function refreshAllLocutorTopics(): Promise<LocutorTopicsRefreshResult[]> {
  const ids: LocutorId[] = ["xander", "sari", "jai", "bry"];
  return Promise.all(ids.map((id) => refreshTopicsForLocutor(id)));
}

/**
 * Obtiene el siguiente tema en rotación para el locutor y lo marca como usado.
 * Si no hay temas en vivo recientes (>4h), dispara una actualización en segundo plano
 * sin frenar la reproducción de audio.
 */
export async function getNextTopicForLocutor(locutorId: LocutorId): Promise<LocutorTopic | null> {
  let topics = await listLocutorTopics(locutorId, 40).catch(() => []);

  const hasFreshLive = topics.some(
    (t) =>
      (t.category === "interest" || t.category === "weather") &&
      Date.now() - new Date(t.fetched_at).getTime() < REFRESH_TTL_MS,
  );

  if (!hasFreshLive && !inFlightRefresh.has(locutorId)) {
    const job = refreshTopicsForLocutor(locutorId).finally(() => {
      inFlightRefresh.delete(locutorId);
    });
    inFlightRefresh.set(locutorId, job);
    if (topics.length === 0) {
      await Promise.race([job, new Promise((resolve) => setTimeout(resolve, 2500))]);
      topics = await listLocutorTopics(locutorId, 40).catch(() => []);
    }
  }

  if (topics.length === 0) {
    topics = seedTopicsForLocutor(locutorId);
  }

  const picked = selectLeastUsedTopic(topics, locutorId);
  if (picked) {
    void markLocutorTopicUsed(picked.id).catch(() => undefined);
  }
  return picked;
}
