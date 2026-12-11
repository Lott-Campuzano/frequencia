import { randomUUID } from "node:crypto";
import type { HostId, HostTopic } from "./types";

export type HostIdentityProfile = {
  id: HostId;
  hometown: string;
  municipality: string;
  career: string;
  lat: number;
  lon: number;
  wikiSlug: string;
  interestsSummary: string;
  interestNewsQuery: string;
  hometownNewsQuery: string;
  subreddits: readonly string[];
  fandomWikis: readonly { host: string; label: string }[];
  enableJikanAnime?: boolean;
  enableINaturalistEdomex?: boolean;
  seeds: readonly {
    category: "hometown" | "daily_life";
    title: string;
    summary: string;
  }[];
};

/**
 * Perfiles completos de identidad de los 4 locutores, alineados al 100% con sus
 * historias del TESVG y sus bocetos originales de libreta.
 */
export const HOST_PROFILES: Record<HostId, HostIdentityProfile> = {
  xander: {
    id: "xander",
    hometown: "San José Chalmita, Zumpahuacán, Estado de México",
    municipality: "Zumpahuacán",
    career: "Ingeniería en Sistemas",
    lat: 18.838,
    lon: -99.585,
    wikiSlug: "Zumpahuacán",
    interestsSummary:
      "EDM, electrónica, glitch, neofuturismo, cyberpunk, hacking, cyber sigilism, Arch Linux, Kali Linux, Gentoo, Nothing, CMF, 5.11, Moondrop, Koss, Lenovo ThinkPad y ropa hecha por él.",
    interestNewsQuery:
      '"Arch Linux" OR "Kali Linux" OR ciberseguridad OR cyberpunk OR "Nothing Phone" OR "música electrónica"',
    hometownNewsQuery: 'Zumpahuacán OR "Villa Guerrero" Estado de México',
    subreddits: ["linux", "cyberpunk", "EDM"],
    fandomWikis: [{ host: "cyberpunk.fandom.com", label: "Cyberpunk Wiki (Fandom)" }],
    seeds: [
      {
        category: "hometown",
        title: "Subiendo por las curvas de San José Chalmita, Zumpahuacán",
        summary:
          "En San José Chalmita, Zumpahuacán, el camino de curvas entre barrancas amanece con neblina y la señal del cel va y viene justo cuando ocupas bajar un tutorial.",
      },
      {
        category: "daily_life",
        title: "Peleando con Arch, Kali Linux y Gentoo en la ThinkPad",
        summary:
          "Xander estudia Ingeniería en Sistemas y presume su ThinkPad con Arch, Kali y Gentoo, pero todavía necesita tutorial para instalar un paquete antes de entrar al aire.",
      },
      {
        category: "daily_life",
        title: "Ropa hecha por él, cyber sigilism y audífonos enredados",
        summary:
          "Entre diseños de neofuturismo y cyber sigilism para coser su propia ropa, siempre llega tarde con sus Moondrop y Koss enredados, su teléfono Nothing/CMF y pantalones 5.11.",
      },
    ],
  },
  sari: {
    id: "sari",
    hometown: "Colonia Ixtapita, Ixtapan de la Sal, Estado de México",
    municipality: "Ixtapan de la Sal",
    career: "Ingeniería Industrial",
    lat: 18.844,
    lon: -99.676,
    wikiSlug: "Ixtapan_de_la_Sal",
    interestsSummary:
      "Folk, regional mexicano, bedroom pop, vintage, cultura otaku (anime/manga), deportes de contacto, expresionismo, café de especialidad, KPI/producción, Windows/macOS/iOS, Apple, Asus ProArt, Soundcore by Anker, Adidas, Bershka, Fear of God, Zara y Yale.",
    interestNewsQuery:
      '"deportes de contacto" OR boxeo OR UFC OR "café de especialidad" OR anime OR "arte expresionista"',
    hometownNewsQuery: '"Ixtapan de la Sal" OR Tonatico Estado de México',
    subreddits: ["Coffee", "Boxing", "anime"],
    fandomWikis: [{ host: "anime.fandom.com", label: "Anime Wiki (Fandom)" }],
    enableJikanAnime: true,
    seeds: [
      {
        category: "hometown",
        title: "Mañanas frescas en Colonia Ixtapita, Ixtapan de la Sal",
        summary:
          "En Colonia Ixtapita, Ixtapan de la Sal, el día arranca temprano con aire fresco, café recién colado y movimiento rumbo al centro y los balnearios.",
      },
      {
        category: "daily_life",
        title: "Cooperacha de café, KPI y orden en cabina",
        summary:
          "Sari estudia Ingeniería Industrial, siempre lleva café extra, organiza la cooperacha de diez pesos y lleva la cabina como línea de producción mientras regaña a Xander por llegar tarde.",
      },
      {
        category: "daily_life",
        title: "Deportes de contacto, lado otaku y estética vintage",
        summary:
          "Cuando sale de clase combina su lado otaku con ropa vintage, Adidas o Fear of God, comenta peleas de deportes de contacto, aprecia el arte expresionista y edita en su Asus ProArt con sus Soundcore by Anker.",
      },
    ],
  },
  jai: {
    id: "jai",
    hometown: "San José Tenería, Tenancingo de Degollado, Estado de México",
    municipality: "Tenancingo de Degollado",
    career: "Ingeniería Electrónica",
    lat: 18.961,
    lon: -99.591,
    wikiSlug: "Tenancingo_(Estado_de_México)",
    interestsSummary:
      "Rock, metal, música retro, audiófilo, cinéfilo, videojuegos, anime, serigrafía, ilustración, animación tradicional y 2D, Espressif/ESP32, MicroPython, robots sumo, Android/Windows, Lenovo Legion, Predator, Razer, Skullcandy, Nike Jordan, Off-White, Pull&Bear y Oggi.",
    interestNewsQuery:
      '"animación 2D" OR "animación tradicional" OR cine OR videojuegos OR anime OR rock OR ESP32',
    hometownNewsQuery: 'Tenancingo OR "Desierto del Carmen" Estado de México',
    subreddits: ["anime", "movies", "gaming"],
    fandomWikis: [
      { host: "kaiju-no-8.fandom.com", label: "Kaiju No. 8 Wiki (Fandom)" },
      { host: "videojuegos.fandom.com", label: "Videojuegos Wiki (Fandom)" },
    ],
    enableJikanAnime: true,
    seeds: [
      {
        category: "hometown",
        title: "Cabina casera en San José Tenería, Tenancingo",
        summary:
          "San José Tenería, en Tenancingo de Degollado, es tranquilo, cerca del Desierto del Carmen y famoso por el rebozo y el obispo; en casa de Jai armaron los cables y la cabina de La Freqüencia.",
      },
      {
        category: "daily_life",
        title: "Calibrando sensores de robot sumo con ESP32 y MicroPython",
        summary:
          "En Ingeniería Electrónica, Jai se clava soldando placas Espressif y depurando MicroPython en su Lenovo Legion para que sus robots sumo no vuelvan a confundir una mesa blanca.",
      },
      {
        category: "daily_life",
        title: "Animación 2D, serigrafía, cine y obsesión audiófila",
        summary:
          "Entre maratones de cine clásico, animación tradicional 2D, ilustración, serigrafía y videojuegos retro con periféricos Razer, siempre trae un dato curioso de cultura pop o historia del rock.",
      },
    ],
  },
  bry: {
    id: "bry",
    hometown: "Zacanguillo, Coatepec Harinas, Estado de México",
    municipality: "Coatepec Harinas",
    career: "Ingeniería en Innovación Agrícola",
    lat: 18.923,
    lon: -99.768,
    wikiSlug: "Coatepec_Harinas",
    interestsSummary:
      "Pop, urbano, rap, graffiti, plantas, botánica, animales, arte digital, artes visuales, Debian, Pop!_OS, CachyOS, Ubuntu Studio, System76, Star Labs, Google, Sony, Columbia, Ariat, CAT, Berrendo, Levi's, Supreme, Corteiz, Bape, Vans y Converse.",
    interestNewsQuery:
      'botánica OR "arte digital" OR graffiti OR muralismo OR "Pop!_OS" OR Debian OR "rap mexicano"',
    hometownNewsQuery: '"Coatepec Harinas" OR "Nevado de Toluca" Estado de México',
    subreddits: ["botany", "streetart", "pop_os"],
    fandomWikis: [{ host: "hip-hop.fandom.com", label: "Hip-Hop Wiki (Fandom)" }],
    enableINaturalistEdomex: true,
    seeds: [
      {
        category: "hometown",
        title: "Invernaderos, flores y tierra fértil en Zacanguillo, Coatepec Harinas",
        summary:
          "Zacanguillo, en Coatepec Harinas rumbo a las faldas del Nevado de Toluca, huele a tierra húmeda, invernaderos de rosas, gerberas y aguacate; de ahí saca Bry sus comparaciones botánicas.",
      },
      {
        category: "daily_life",
        title: "Jardín botánico casero y clasificación por familia, género y especie",
        summary:
          "Entre clases de Ingeniería en Innovación Agrícola, Bry cuida animales, revisa cómo el suelo cambia el crecimiento de cada planta y clasifica especies de su jardín botánico en casa.",
      },
      {
        category: "daily_life",
        title: "Graffiti de flores, arte digital y Linux creativo",
        summary:
          "Su flow urbano viene del graffiti porque su tío pintaba murales inspirados en flores; diseña arte digital en Debian, Pop!_OS, CachyOS o Ubuntu Studio y mezcla botas CAT/Berrendo con Vans, Corteiz o Bape.",
      },
    ],
  },
};

export function normalizeTitleKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

export function seedTopicsForHost(hostId: HostId): HostTopic[] {
  const profile = HOST_PROFILES[hostId];
  const now = new Date().toISOString();
  return profile.seeds.map((seed) => ({
    id: randomUUID(),
    host_id: hostId,
    category: seed.category,
    source: `${seed.category}_profile`,
    title_key: normalizeTitleKey(seed.title),
    title: seed.title,
    summary: seed.summary,
    url: null,
    fetched_at: now,
    used_count: 0,
    last_used_at: null,
  }));
}

/**
 * Selecciona el tema menos usado y más antiguo en rotación para un locutor,
 * evitando repetir el mismo tema dos veces seguidas.
 */
export function selectLeastUsedTopic(topics: HostTopic[], hostId: HostId): HostTopic | null {
  const pool = topics.filter((t) => t.host_id === hostId);
  if (!pool.length) return null;

  const sorted = [...pool].sort((a, b) => {
    if (a.used_count !== b.used_count) return a.used_count - b.used_count;
    const aUsed = a.last_used_at ? new Date(a.last_used_at).getTime() : 0;
    const bUsed = b.last_used_at ? new Date(b.last_used_at).getTime() : 0;
    if (aUsed !== bUsed) return aUsed - bUsed;
    const aFresh = a.category === "interest" || a.category === "weather" ? 0 : 1;
    const bFresh = b.category === "interest" || b.category === "weather" ? 0 : 1;
    if (aFresh !== bFresh) return aFresh - bFresh;
    return new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime();
  });

  return sorted[0] ?? null;
}

export function formatHostTopicForPrompt(topic: HostTopic | null, hostId: HostId): string {
  const profile = HOST_PROFILES[hostId];
  const baseOrigin = `Tu lugar de origen real es ${profile.hometown} (estudias ${profile.career}). Tus gustos e identidad: ${profile.interestsSummary}`;
  if (!topic) return baseOrigin;

  const label =
    topic.category === "interest"
      ? `Tema actual de tus intereses (${topic.source})`
      : topic.category === "weather"
        ? `Clima real en tu pueblo (${topic.source})`
        : topic.category === "hometown"
          ? `Sobre tu lugar de origen (${topic.source})`
          : "Vida cotidiana";

  return `${baseOrigin}\n${label}: ${topic.title} — ${topic.summary}`;
}
