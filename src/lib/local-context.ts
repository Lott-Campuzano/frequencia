/**
 * Actualizador de contexto local verificado (clima + titular regional).
 *
 * Por qué existe:
 * - Los locutores mencionan clima o una noticia local real, pero nunca deben inventar
 *   temperaturas ni titulares si falla la red o una fuente externa cambia de formato.
 *
 * Cómo funciona y cuándo se ejecuta:
 * - Consulta Open-Meteo (clima en vivo sin API key) y Google News RSS en español.
 * - Si alguna fuente falla, conserva el último registro válido en `local_context`
 *   marcando `source: "cache"` en lugar de inventar datos.
 * - En paralelo refresca los temas por locutor (`refreshAllHostTopics`).
 * - Corre automáticamente cada 2 horas vía `pg_cron` / Edge Function en Supabase, o
 *   manualmente desde `/admin → Contexto local`.
 */
import type { LocalContext } from "./types";
import { getLatestContext, insertContext } from "./repo";
import { refreshAllHostTopics } from "./host-topics";

const DEFAULT_WEATHER =
  "https://api.open-meteo.com/v1/forecast?latitude=18.96&longitude=-99.59&current=temperature_2m,precipitation,weather_code&timezone=America%2FMexico_City";

const DEFAULT_NEWS =
  "https://news.google.com/rss/search?q=Tenancingo+OR+%22San+Jos%C3%A9+Tener%C3%ADa%22+OR+%22Estado+de+M%C3%A9xico%22&hl=es-419&gl=MX&ceid=MX:es-419";

const WMO: Record<number, { condition: string; tip: string }> = {
  0: { condition: "Cielo despejado", tip: "Hay sol: si vas a caminar, lleva agua." },
  1: { condition: "Mayormente despejado", tip: "Buen clima para salir sin paraguas." },
  2: { condition: "Parcialmente nublado", tip: "Nublado pero tranquilo; no hace falta paraguas." },
  3: { condition: "Nublado", tip: "Gris y fresco, ideal para café." },
  45: { condition: "Neblina", tip: "Hay neblina: maneja con luces bajas." },
  48: { condition: "Neblina con escarcha", tip: "Neblina densa, abrígate y maneja despacio." },
  51: { condition: "Llovizna ligera", tip: "Llovizna: llévate una chamarra con capucha." },
  53: { condition: "Llovizna", tip: "Llovizna constante, no te confíes." },
  55: { condition: "Llovizna intensa", tip: "Cae agua: paraguas obligatorio." },
  61: { condition: "Lluvia ligera", tip: "Llueve suave; cuidado con los charcos." },
  63: { condition: "Lluvia moderada", tip: "Lluvia de verdad: busca dónde resguardarte." },
  65: { condition: "Lluvia fuerte", tip: "Llueve fuerte, evita cruzar avenidas inundadas." },
  71: { condition: "Nieve ligera", tip: "Cae nieve: abrígate bien." },
  80: { condition: "Chubascos ligeros", tip: "Chubascos intermitentes, lleva paraguas." },
  81: { condition: "Chubascos", tip: "Chubascos fuertes por ratos, no dejes el paraguas." },
  82: { condition: "Chubascos violentos", tip: "Agua fuerte: mejor espera a que baje." },
  95: { condition: "Tormenta eléctrica", tip: "Hay tormenta: no te quedes en espacios abiertos." },
  96: { condition: "Tormenta con granizo", tip: "Granizo posible: resguarda el coche." },
  99: { condition: "Tormenta fuerte con granizo", tip: "Tormenta severa: quédate bajo techo." },
};

function weatherFor(code: number): { condition: string; tip: string } {
  return WMO[code] ?? { condition: "Clima variable", tip: "Revisa el cielo antes de salir." };
}

function decodeEntities(value: string): string {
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

async function fetchJson(url: string, timeout = 8000): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeout),
      headers: { "user-agent": "LaFrequencia/2.4 (+https://github.com/Lott-Campuzano/frequencia)" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchWeather(): Promise<{ temp: number; condition: string; tip: string } | null> {
  const url = process.env.OPEN_METEO_URL || DEFAULT_WEATHER;
  const data = (await fetchJson(url)) as
    | { current?: { temperature_2m?: number; weather_code?: number } }
    | null;
  const current = data?.current;
  if (!current || typeof current.temperature_2m !== "number") return null;
  const mapped = weatherFor(Number(current.weather_code ?? 0));
  return {
    temp: Math.round(current.temperature_2m),
    condition: mapped.condition,
    tip: mapped.tip,
  };
}

async function fetchNews(): Promise<string | null> {
  const url = process.env.NEWS_RSS_URL || DEFAULT_NEWS;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Frequencia/2.0 (+https://github.com/Lott-Campuzano/frequencia)" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const item = xml.match(/<item>([\s\S]*?)<\/item>/i);
    if (!item) return null;
    const title = item[1].match(/<title>([\s\S]*?)<\/title>/i);
    if (!title) return null;
    let clean = decodeEntities(title[1]);
    clean = clean.replace(/\s+-\s+[^-]{2,60}$/, "").trim();
    if (clean.length < 8) return null;
    return clean.slice(0, 220);
  } catch {
    return null;
  }
}

export type ContextRefreshResult = {
  context: LocalContext | null;
  reused: boolean;
  weatherOk: boolean;
  newsOk: boolean;
  message: string;
};

/**
 * Nunca inventa clima ni noticias. Si un origen falla, conserva el último
 * valor válido; si ambos fallan, reutiliza el último contexto completo.
 */
export async function refreshLocalContext(): Promise<ContextRefreshResult> {
  const latest = await getLatestContext();
  const [weather, news] = await Promise.all([
    fetchWeather(),
    fetchNews(),
    refreshAllHostTopics().catch(() => []),
  ]);
  const weatherOk = Boolean(weather);
  const newsOk = Boolean(news);

  if (!weatherOk && !newsOk) {
    return {
      context: latest,
      reused: true,
      weatherOk,
      newsOk,
      message: latest
        ? "Open-Meteo y Google News fallaron; se reutiliza el último contexto válido."
        : "Open-Meteo y Google News fallaron y no existe contexto previo.",
    };
  }

  const ctx: LocalContext = {
    id: 0,
    created_at: new Date().toISOString(),
    weather_temp: weather?.temp ?? latest?.weather_temp ?? null,
    weather_condition: weather?.condition ?? latest?.weather_condition ?? null,
    weather_tip: weather?.tip ?? latest?.weather_tip ?? null,
    local_news: news ?? latest?.local_news ?? null,
    local_event: latest?.local_event ?? null,
    city_focus: latest?.city_focus ?? "San José Tenería",
    source: weatherOk && newsOk ? "open-meteo+rss" : "cache",
  };

  try {
    const stored = await insertContext(ctx);
    return {
      context: stored,
      reused: false,
      weatherOk,
      newsOk,
      message: weatherOk && newsOk
        ? "Contexto local actualizado."
        : "Contexto actualizado parcialmente; el campo faltante viene del último válido.",
    };
  } catch {
    return {
      context: latest,
      reused: true,
      weatherOk,
      newsOk,
      message: "No se pudo guardar el contexto; se mantiene el último válido.",
    };
  }
}
