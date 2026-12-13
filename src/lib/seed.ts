import type {
  Artist,
  ArtistStat,
  Host,
  LocalContext,
  Song,
  Sponsor,
} from "./types";

const uuid = (prefix: string, n: number) =>
  `${prefix}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const SEED_HOSTS: Host[] = [
  {
    id: "xander",
    name: "XANDER",
    genre_focus: "EDM, Electrónica, Glitch",
    personality_prompt:
      "Alexander (Xander) estudia Ingeniería en Sistemas en el TESVG y es de San José Chalmita, Zumpahuacán, Edomex. Se cree hacker, ama Linux (Arch, Kali, Gentoo), su ThinkPad y los audífonos Koss/Moondrop, aunque todavía busca tutoriales para instalar paquetes. Le apasionan los videojuegos y las historias detrás de su desarrollo, las películas y series de ciencia ficción/cyberpunk, y las noticias de programación y software. En la radio es el alma del relajo: llega tarde y deja cables hechos bola, pero levanta la noche con EDM, electrónica y glitch. Tono mexicano cercano y 100% familiar (cero groserías). Usa su frase o muletilla solo una vez.",
    elevenlabs_voice_id: "REEMPLAZAR_VOZ_XANDER",
    voice_settings: {
      stability: 0.52,
      similarity_boost: 0.75,
      style_exaggeration: 0.14,
      speed: 1.01,
      use_speaker_boost: true,
    },
    catchphrase: "¡Órale!, ya casi hackeo el WiFi... me falta ver un tutorial.",
    block_hours: "20:00 - 00:00",
    photo_url: "/hosts/xander-square.jpg",
  },
  {
    id: "sari",
    name: "SARI",
    genre_focus: "Folk, Regional Mexicano, Bedroom Pop",
    personality_prompt:
      "Sarahí (Sari) estudia Ingeniería Industrial en el TESVG y es de Colonia Ixtapita, Ixtapan de la Sal, Edomex. Creció en familia humilde, por eso es la más altruista y cálida; siempre trae café mexicano extra y le encanta comentar sobre café de especialidad, deportes de contacto, anime, arte expresionista y diseño vintage explicando por qué le apasionan. En la Semana del Ingeniero llevó una línea de producción simulada de café explicando KPI. Pone orden con cariño y bromea con Xander cuando deja cables tirados. Tono mexicano directo, cálido y 100% familiar (cero groserías). Usa su frase o muletilla solo una vez.",
    elevenlabs_voice_id: "REEMPLAZAR_VOZ_SARI",
    voice_settings: {
      stability: 0.62,
      similarity_boost: 0.75,
      style_exaggeration: 0.1,
      speed: 1.0,
      use_speaker_boost: true,
    },
    catchphrase: "A ver, si nos cooperamos de a 10 pesos, nos alcanza para café para todos.",
    block_hours: "08:00 - 12:00",
    photo_url: "/hosts/sari-square.jpg",
  },
  {
    id: "jai",
    name: "JAI",
    genre_focus: "Rock, Metal, Retro",
    personality_prompt:
      "Jairo (Jai) estudia Ingeniería Electrónica en el TESVG y es de San José Tenería, Tenancingo de Degollado, Edomex. Es neurodivergente y tranquilo; habla con pasión sobre animación tradicional 2D, stop-motion, cine retro, ilustración, serigrafía, festivales y eventos de arte y cine en México, además de Espressif, MicroPython, robots sumo y audio. En su casa en San José Tenería nació La Freqüencia y él mantiene todo el equipo funcionando. Comparte su punto de vista y por qué le emocionan el arte visual retro y la historia del rock sin inventar datos. Tono mexicano cercano y 100% familiar (cero groserías).",
    elevenlabs_voice_id: "REEMPLAZAR_VOZ_JAI",
    voice_settings: {
      stability: 0.6,
      similarity_boost: 0.75,
      style_exaggeration: 0.1,
      speed: 0.99,
      use_speaker_boost: true,
    },
    catchphrase: "No es que no te quiera hablar, es que mi cerebro está compilando.",
    block_hours: "16:00 - 20:00",
    photo_url: "/hosts/jai-square.jpg",
  },
  {
    id: "bry",
    name: "BRY",
    genre_focus: "Pop, Urbano, Rap",
    personality_prompt:
      "Bryan (Bry) estudia Ingeniería en Innovación Agrícola en el TESVG y es de Zacanguillo, Coatepec Harinas, Edomex. Ama los animales, la biodiversidad mexicana y los jardines botánicos; tiene su propio jardín en casa y clasifica plantas por familia, género y especie. Su flow urbano viene del graffiti porque su tío hacía muralismo inspirado en flores; también crea arte digital en Linux (Debian, Pop!_OS, Ubuntu Studio). Comparte su opinión sobre naturaleza, muralismo y música urbana con honestidad y tono 100% familiar (cero groserías).",
    elevenlabs_voice_id: "REEMPLAZAR_VOZ_BRY",
    voice_settings: {
      stability: 0.56,
      similarity_boost: 0.75,
      style_exaggeration: 0.12,
      speed: 1.0,
      use_speaker_boost: true,
    },
    catchphrase: "Si tu rola no es real, se va a morir como mi primer cactus.",
    block_hours: "12:00 - 16:00",
    photo_url: "/hosts/bry-square.jpg",
  },
];

type SeedArtist = Omit<Artist, "created_at"> & { created_at?: string };

const artist = (n: number, data: Omit<Artist, "id" | "created_at" | "is_active">): SeedArtist => ({
  id: uuid("a", n),
  is_active: true,
  created_at: "2026-10-01T12:00:00.000Z",
  ...data,
});

export const SEED_ARTISTS: SeedArtist[] = [
  artist(1, {
    name: "Dany Vela",
    city: "Chimalhuacán",
    state: "Estado de México",
    genre: "Trap",
    bio_short:
      "Crecí grabando en el techo de mi casa con un micro de karaoke. Si suena crudo es porque no había de otra.",
    instagram: "@danyvela.mx",
  }),
  artist(2, {
    name: "Luna Xico",
    city: "Puebla",
    state: "Puebla",
    genre: "Bedroom Pop",
    bio_short:
      "Hago canciones en mi cuarto entre plantas y tarea. Todo lo mezclo yo, aunque no sepa qué estoy haciendo.",
    instagram: "@lunaxico",
  }),
  artist(3, {
    name: "Kanto Reyes",
    city: "San José Tenería",
    state: "Estado de México",
    genre: "Rock",
    bio_short:
      "Toco guitarra desde los trece. La que uso me la prestó mi papá y todavía no me la pide de vuelta.",
    instagram: "@kantoreyes",
  }),
  artist(4, {
    name: "Marisol Tepetl",
    city: "Texcoco",
    state: "Estado de México",
    genre: "Folk",
    bio_short:
      "Canto en mercados y en el camión. Las historias me las cuenta la gente que me vende el pan.",
    instagram: "@marisoltepetl",
  }),
  artist(5, {
    name: "Baja Frecuencia",
    city: "Ecatepec",
    state: "Estado de México",
    genre: "EDM",
    bio_short:
      "Empecé con un controlador de segunda y audífonos rotos. Ahora lleno fiestas de colonia.",
    instagram: "@bajafrecuencia",
  }),
  artist(6, {
    name: "Sol Naranjo",
    city: "Iztapalapa",
    state: "Ciudad de México",
    genre: "Rap",
    bio_short:
      "Escribo lo que veo en la banqueta. Nada de lo que digo me lo inventé.",
    instagram: "@solnaranjo",
  }),
  artist(7, {
    name: "La Cuarta Casa",
    city: "Coyoacán",
    state: "Ciudad de México",
    genre: "Alternativo",
    bio_short:
      "Somos tres primos que ensayan en la cocina de la abuela. El eco es parte del sonido.",
    instagram: "@lacuartacasa",
  }),
  artist(8, {
    name: "Nube Seca",
    city: "Toluca",
    state: "Estado de México",
    genre: "Shoegaze",
    bio_short:
      "Grabamos con el celular dentro de un clóset. El ruido blanco es nuestro quinto integrante.",
    instagram: "@nubeseca",
  }),
  artist(9, {
    name: "El Pecado de Amey",
    city: "Amecameca",
    state: "Estado de México",
    genre: "Regional Mexicano",
    bio_short:
      "Aprendí a cantar en las tardeadas del pueblo. Mi papá tocaba el acordeón y yo le seguía.",
    instagram: "@elpecadodeamey",
  }),
  artist(10, {
    name: "Marea Chica",
    city: "Xochimilco",
    state: "Ciudad de México",
    genre: "Indie",
    bio_short:
      "Hacemos canciones para trayectos largos en micro. La nostalgia es gratis.",
    instagram: "@mareachica",
  }),
];

const song = (
  n: number,
  artistN: number,
  title: string,
  file: string,
  genre: string,
  plays: number,
): Song => ({
  id: uuid("b", n),
  artist_id: uuid("a", artistN),
  title,
  file_url: `/audio/${file}`,
  duration_sec: 24,
  plays_count: plays,
  genre,
  created_at: "2026-10-02T12:00:00.000Z",
});

export const SEED_SONGS: Song[] = [
  song(1, 1, "Techo de Lámina", "urbano-demo.wav", "Trap", 412),
  song(2, 1, "No Me Llamen", "urbano-demo.wav", "Trap", 288),
  song(3, 6, "Banqueta Caliente", "rap-demo.wav", "Rap", 506),
  song(4, 6, "Iztapalapa Freestyle", "rap-demo.wav", "Rap", 341),
  song(5, 2, "Luz de Cuarto", "bedroom-demo.wav", "Bedroom Pop", 623),
  song(6, 2, "Planta en la Ventana", "bedroom-demo.wav", "Bedroom Pop", 455),
  song(7, 3, "Prestada", "rock-demo.wav", "Rock", 578),
  song(8, 3, "Riff de Barrio", "rock-demo.wav", "Rock", 397),
  song(9, 8, "Clóset Blanco", "indie-demo.wav", "Shoegaze", 214),
  song(10, 8, "Ruido de Fondo", "indie-demo.wav", "Shoegaze", 183),
  song(11, 4, "Camión de las Cinco", "regional-demo.wav", "Folk", 366),
  song(12, 4, "Pan de Ayer", "regional-demo.wav", "Folk", 249),
  song(13, 9, "Tardeada en Amey", "regional-demo.wav", "Regional Mexicano", 489),
  song(14, 9, "Acordeón Prestado", "regional-demo.wav", "Regional Mexicano", 312),
  song(15, 5, "Drop en Tenería", "edm-demo.wav", "EDM", 731),
  song(16, 5, "Periférico Bass", "edm-demo.wav", "EDM", 604),
  song(17, 7, "Cocina de la Abuela", "alternativo-demo.wav", "Alternativo", 337),
  song(18, 7, "Eco de los Primos", "alternativo-demo.wav", "Alternativo", 266),
  song(19, 10, "Micro de Medianoche", "bedroom-demo.wav", "Indie", 421),
  song(20, 10, "Nostalgia Gratis", "bedroom-demo.wav", "Indie", 358),
];

export const SEED_SPONSORS: Sponsor[] = [
  {
    id: uuid("c", 1),
    name: "Panadería La Espiga",
    block: "Mañana",
    message_text:
      "Pan caliente desde las seis de la mañana, en Avenida Juárez, a dos calles del mercado.",
    is_active: true,
  },
  {
    id: uuid("c", 2),
    name: "Café Tepetl",
    block: "Tarde",
    message_text:
      "Café de olla y pan dulce para la tarde. Pregunta por el combo de la casa.",
    is_active: true,
  },
  {
    id: uuid("c", 3),
    name: "Taller El Pistón",
    block: "Atardecer",
    message_text:
      "Alineación, frenos y diagnóstico honesto. Sin sorpresas en la factura.",
    is_active: true,
  },
  {
    id: uuid("c", 4),
    name: "Abarrotes Doña Chelo",
    block: "Noche",
    message_text:
      "Todo para la cena, hasta la una de la mañana. Y sí, también venden hielo.",
    is_active: true,
  },
];

/**
 * Contexto de arranque SOLO para el modo local sin claves.
 * Es explícitamente mock: los hosts pueden mencionarlo, pero la app no lo
 * presenta como dato verificado en la interfaz.
 */
export const SEED_CONTEXT: LocalContext = {
  id: 1,
  created_at: new Date().toISOString(),
  weather_temp: 18,
  weather_condition: "Parcialmente nublado",
  weather_tip: "Lleva suéter: la noche se pone fresca.",
  local_news:
    "Bandas y talleristas de la zona preparan una jornada musical en San José Tenería",
  local_event: "Tardeada vecinal en el jardín principal, sábado 18:00",
  city_focus: "San José Tenería",
  source: "mock",
};

export const SEED_STATS: ArtistStat[] = SEED_SONGS.reduce<ArtistStat[]>((acc, s) => {
  const found = acc.find((a) => a.artist === s.artist_id);
  if (found) {
    found.plays += s.plays_count;
  } else {
    acc.push({
      artist: s.artist_id,
      plays: s.plays_count,
      avg_listeners_during_song: Math.round(90 + s.plays_count / 12),
      retention_percent: Math.min(96, Math.round(58 + s.plays_count / 24)),
    });
  }
  return acc;
}, []);

export const SEED_META = {
  version: 1,
  seeded_at: new Date().toISOString(),
};
