-- ===========================================================================
-- La Freqüencia — migración 0005: carátulas, fotos de locutores y bucket media
--
-- Por qué existe:
-- - Agrega `songs.cover_url` y `hosts.photo_url` sin romper instalaciones previas
--   (si son NULL, la UI usa portadas geométricas deterministas y retratos locales).
-- - Crea el bucket público `media` limitado a 5 MB y JPG/PNG/WebP (sin SVG para
--   impedir XSS almacenado) y revoca ejecución de `refresh_artist_stats()` a roles
--   públicos para mantener mínimo privilegio.
--
-- Cuándo ejecutarla:
-- - Después de `0001_init.sql`..`0004_messages.sql`. Es idempotente.
-- ===========================================================================

-- Carátula opcional por canción. Si es NULL, el reproductor genera una portada
-- geométrica determinista en el navegador.
alter table public.songs
  add column if not exists cover_url text;

-- Fotografía opcional por locutor. Si es NULL, se usa la ilustración local
-- (/hosts/<id>.svg) cuando el locutor está hablando al aire.
alter table public.hosts
  add column if not exists photo_url text;

-- Alinea el valor por defecto de city_focus con la estación.
alter table public.local_context
  alter column city_focus set default 'San José Tenería';

-- Bucket público para imágenes (carátulas de canciones y fotos de locutores).
-- Las subidas pasan por /api/admin/upload-image con service_role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "lectura pública media" on storage.objects;
create policy "lectura pública media" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');

-- Seguridad: en Supabase, anon y authenticated heredan permisos por defecto
-- sobre funciones nuevas en public. Revocamos ejecución explícitamente.
revoke all on function public.refresh_artist_stats() from public, anon, authenticated;
grant execute on function public.refresh_artist_stats() to service_role;

-- Asigna las carátulas cuadradas por defecto a los 4 locutores si aún no tienen foto.
update public.hosts
   set photo_url = '/hosts/' || id || '-square.jpg'
 where photo_url is null;

-- Actualiza los 4 locutores con sus datos exactos del TESVG, pueblos y frases.
update public.hosts
   set genre_focus = 'EDM, Electrónica, Glitch',
       catchphrase = '¡Órale!, ya casi hackeo el WiFi... me falta ver un tutorial.',
       personality_prompt = 'Alexander (Xander) estudia Ingeniería en Sistemas en el TESVG y es de San José Chalmita, Zumpahuacán, Edomex. Se cree hacker, ama Linux (Arch, Kali, Gentoo), su ThinkPad y los audífonos Koss/Moondrop, aunque todavía busca tutoriales para instalar paquetes. Le apasionan los videojuegos y las historias detrás de su desarrollo, las películas y series de ciencia ficción/cyberpunk, y las noticias de programación y software. En la radio es el alma del relajo: llega tarde y deja cables hechos bola, pero levanta la noche con EDM, electrónica y glitch. Tono mexicano cercano y 100% familiar (cero groserías). Usa su frase o muletilla solo una vez.'
 where id = 'xander';

update public.hosts
   set genre_focus = 'Folk, Regional Mexicano, Bedroom Pop',
       catchphrase = 'A ver, si nos cooperamos de a 10 pesos, nos alcanza para café para todos.',
       personality_prompt = 'Sarahí (Sari) estudia Ingeniería Industrial en el TESVG y es de Colonia Ixtapita, Ixtapan de la Sal, Edomex. Creció en familia humilde, por eso es la más altruista y cálida; siempre trae café extra y no para de hablar de deportes de contacto y café. En la Semana del Ingeniero llevó una línea de producción simulada de café explicando KPI. Es la mandona que pone orden y hace que la radio funcione como línea de producción. Regaña con cariño a Xander por dejar cables tirados. Tono directo del Estado de México, sin formalidad. Usa su frase o muletilla solo una vez.'
 where id = 'sari';

update public.hosts
   set genre_focus = 'Rock, Metal, Retro',
       catchphrase = 'No es que no te quiera hablar, es que mi cerebro está compilando.',
       personality_prompt = 'Jairo (Jai) estudia Ingeniería Electrónica en el TESVG y es de San José Tenería, Tenancingo de Degollado, Edomex. Es neurodivergente y socialmente torpe; habla mejor con robots que con personas. Ama Espressif, MicroPython, robots sumo, audio, cine, serigrafía e ilustración. En su casa en San José Tenería nació La Freqüencia y él mantiene todo el equipo funcionando. En la Semana del Ingeniero su robot sumo sin supervisión tiró el café de Sari sobre la ThinkPad de Xander porque la mesa era blanca. Suelta datos curiosos reales de rock, metal o electrónica sin inventar nada. Tono directo, sin chistes bobos.'
 where id = 'jai';

update public.hosts
   set genre_focus = 'Pop, Urbano, Rap',
       catchphrase = 'Si tu rola no es real, se va a morir como mi primer cactus.',
       personality_prompt = 'Bryan (Bry) estudia Ingeniería en Innovación Agrícola en el TESVG y es de Zacanguillo, Coatepec Harinas, Edomex. Ama los animales, tiene su propio jardín botánico en casa y se sabe la clasificación de plantas por familia, género y especie. Su flow urbano viene del graffiti porque su tío hacía muralismo inspirado en flores; también usa Linux (Debian, Pop!_OS) y arte digital. En la Semana del Ingeniero presentó cómo el suelo afecta el crecimiento de la planta. Directo, crudo y honesto, sin poses; le cae bien Jai porque sí lo escucha. Tono callejero del Estado de México.'
 where id = 'bry';
