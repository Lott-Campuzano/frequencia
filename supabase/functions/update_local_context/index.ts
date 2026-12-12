// Edge Function: update_local_context
//
// Por qué existe:
// - Alimenta la tabla `local_context` con clima real (Open-Meteo) y titulares reales
//   (Google News RSS) para que los locutores hablen de hechos actuales sin inventar nada.
// - Si una fuente externa falla o expira el timeout (8 s), reutiliza el último dato real
//   guardado; si ambas fallan, no inserta texto sintético y conserva el contexto anterior.
//
// Cómo y cuándo se ejecuta:
// - Disparada cada 2 horas por `pg_cron` (ver `supabase/migrations/0001_init.sql`) o de
//   forma manual desde `/admin` con `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`.
import { createClient } from "npm:@supabase/supabase-js@2";
import { CORS_HEADERS, json } from "../_shared/radio.ts";

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=19.40&longitude=-98.99&current=temperature_2m,precipitation,weather_code&timezone=America%2FMexico_City";
const NEWS_URL =
  "https://news.google.com/rss/search?q=Nezahualc%C3%B3yotl+OR+Ecatepec+OR+Chimalhuac%C3%A1n&hl=es-419&gl=MX&ceid=MX:es-419";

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

function weatherFor(code: number) {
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

async function fetchWeather() {
  try {
    const res = await fetch(Deno.env.get("OPEN_METEO_URL") || WEATHER_URL, {
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Frequencia/2.0" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const current = data?.current;
    if (!current || typeof current.temperature_2m !== "number") return null;
    const mapped = weatherFor(Number(current.weather_code ?? 0));
    return {
      temp: Math.round(current.temperature_2m),
      condition: mapped.condition,
      tip: mapped.tip,
    };
  } catch {
    return null;
  }
}

async function fetchNews(): Promise<string | null> {
  try {
    const res = await fetch(Deno.env.get("NEWS_RSS_URL") || NEWS_URL, {
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Frequencia/2.0" },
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const auth = req.headers.get("authorization") ?? "";
  if (serviceKey && auth !== `Bearer ${serviceKey}`) {
    return json({ error: "No autorizado." }, 401);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    serviceKey,
    { auth: { persistSession: false } },
  );

  const { data: latest } = await supabase
    .from("local_context")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const [weather, news] = await Promise.all([fetchWeather(), fetchNews()]);
  const weatherOk = Boolean(weather);
  const newsOk = Boolean(news);

  if (!weatherOk && !newsOk) {
    return json({
      context: latest ?? null,
      reused: true,
      weatherOk,
      newsOk,
      message: latest
        ? "Open-Meteo y Google News fallaron; se reutiliza el último contexto válido."
        : "Open-Meteo y Google News fallaron y no existe contexto previo.",
    });
  }

  const row = {
    weather_temp: weather?.temp ?? latest?.weather_temp ?? null,
    weather_condition: weather?.condition ?? latest?.weather_condition ?? null,
    weather_tip: weather?.tip ?? latest?.weather_tip ?? null,
    local_news: news ?? latest?.local_news ?? null,
    local_event: latest?.local_event ?? null,
    city_focus: latest?.city_focus ?? "Nezahualcóyotl",
    source: weatherOk && newsOk ? "open-meteo+rss" : "cache",
  };

  const { data: stored, error } = await supabase
    .from("local_context")
    .insert(row)
    .select()
    .single();

  if (error) {
    return json({
      context: latest ?? null,
      reused: true,
      weatherOk,
      newsOk,
      message: `No se pudo guardar el contexto (${error.message}); se mantiene el último válido.`,
    });
  }

  return json({
    context: stored,
    reused: false,
    weatherOk,
    newsOk,
    message:
      weatherOk && newsOk
        ? "Contexto local actualizado."
        : "Contexto actualizado parcialmente; el campo faltante viene del último válido.",
  });
});
