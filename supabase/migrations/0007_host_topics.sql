-- ===========================================================================
-- La Freqüencia — migración 0007: temas reales por locutor (`host_topics`)
--
-- Por qué existe:
-- - Almacena noticias reales por identidad (anime, cine, videojuegos, Linux,
--   botánica, café, deportes), clima del origen de cada locutor y viñetas base.
-- - El índice compuesto `(host_id, used_count asc, last_used_at asc nulls first,
--   fetched_at desc)` evita repetir el mismo tema consecutivo sin escanear toda la tabla.
-- - La tabla es 100% privada para `service_role` (solo la consume el generador de
--   guiones en el servidor) y limpia automáticamente entradas efímeras > 14 días.
--
-- Cuándo ejecutarla:
-- - Después de `0001_init.sql`. Es idempotente.
-- ===========================================================================

create table if not exists public.host_topics (
  id uuid primary key default gen_random_uuid(),
  host_id text not null references public.hosts(id) on delete cascade,
  category text not null check (category in ('interest', 'hometown', 'daily_life', 'weather')),
  source text not null check (char_length(source) between 2 and 60),
  title_key text not null check (char_length(title_key) between 4 and 240),
  title text not null check (char_length(title) between 4 and 240),
  summary text not null check (char_length(summary) between 4 and 700),
  url text check (url is null or char_length(url) <= 500),
  fetched_at timestamptz not null default now(),
  used_count integer not null default 0,
  last_used_at timestamptz
);

create unique index if not exists host_topics_host_title_key_uidx
  on public.host_topics (host_id, title_key);

create index if not exists host_topics_pick_idx
  on public.host_topics (host_id, used_count asc, last_used_at asc nulls first, fetched_at desc);

-- Solo el servidor (service_role) consulta y actualiza temas internos de guion.
alter table public.host_topics enable row level security;
revoke all on public.host_topics from anon, authenticated;
grant select, insert, update, delete on public.host_topics to service_role;

-- Limpieza semanal de noticias/clima viejos (>14 días); conserva semillas de origen y vida cotidiana.
do $$
begin
  perform cron.unschedule('cleanup-host-topics');
exception
  when others then null;
end $$;

select cron.schedule(
  'cleanup-host-topics',
  '15 5 * * *',
  $job$
    delete from public.host_topics
    where category in ('interest', 'weather')
      and fetched_at < now() - interval '14 days';
  $job$
);

-- Semillas base de origen y vida cotidiana (fieles al perfil de cada locutor).
insert into public.host_topics (host_id, category, source, title_key, title, summary)
values
  (
    'xander',
    'hometown',
    'hometown_profile',
    'san jose chalmita zumpahuacan curvas y neblina',
    'Subiendo por las curvas de San José Chalmita, Zumpahuacán',
    'En San José Chalmita, municipio de Zumpahuacán al sur del Estado de México, el camino de curvas entre barrancas amanece con neblina y la señal de datos se va y vuelve justo cuando más necesitas bajar un tutorial.'
  ),
  (
    'xander',
    'daily_life',
    'daily_life_profile',
    'pelea con dependencias en kali linux y thinkpad',
    'Instalando un paquete en Kali Linux con tutorial abierto',
    'Xander dice que es hacker en Ingeniería en Sistemas, pero casi siempre termina con diez pestañas abiertas tratando de arreglar dependencias rotas en su ThinkPad antes de llegar tarde a cabina.'
  ),
  (
    'xander',
    'daily_life',
    'daily_life_profile',
    'ropa hecha por el cyber sigilism y audifonos moondrop koss',
    'Ropa hecha por él, cyber sigilism y audífonos enredados',
    'Entre diseños de neofuturismo y cyber sigilism para coser su propia ropa, Xander llega corriendo con sus audífonos Moondrop y Koss enredados, su teléfono Nothing/CMF y pantalones 5.11.'
  ),
  (
    'sari',
    'hometown',
    'hometown_profile',
    'mananas frescas en colonia ixtapita ixtapan de la sal',
    'Mañanas frescas en Colonia Ixtapita, Ixtapan de la Sal',
    'En Colonia Ixtapita, en Ixtapan de la Sal, las mañanas arrancan temprano con aire fresco, gente saliendo a caminar rumbo al centro y los balnearios de aguas termales mientras Sari ya lleva café extra en el termo.'
  ),
  (
    'sari',
    'daily_life',
    'daily_life_profile',
    'cooperacha de cafe y orden tipo linea de produccion',
    'Cooperacha de café y control de tiempos antes de entrar al aire',
    'Como estudiante de Ingeniería Industrial, Sari mide hasta cuánto tarda en hervir la cafetera, arma la cooperacha de diez pesos para que alcance para todos y revisa los resultados deportivos del día.'
  ),
  (
    'sari',
    'daily_life',
    'daily_life_profile',
    'deportes de contacto lado otaku vintage y expresionismo',
    'Deportes de contacto, lado otaku y estética vintage',
    'Cuando sale de clase combina su lado otaku con ropa vintage, Adidas o Fear of God, comenta peleas de deportes de contacto, aprecia el arte expresionista y trabaja en su Asus ProArt con sus Soundcore by Anker.'
  ),
  (
    'jai',
    'hometown',
    'hometown_profile',
    'cabina casera en san jose teneria tenancingo',
    'Armando la radio desde casa en San José Tenería, Tenancingo',
    'San José Tenería, en Tenancingo de Degollado, es tranquilo, rodeado de camino hacia el Desierto del Carmen y famoso por el rebozo y el obispo; en la casa de Jai ahí mismo nacieron los cables y la cabina de La Freqüencia.'
  ),
  (
    'jai',
    'daily_life',
    'daily_life_profile',
    'calibrando sensores de robot sumo con esp32 y micropython',
    'Calibrando sensores de robot sumo con ESP32 y MicroPython',
    'En Ingeniería Electrónica, Jai se pasa horas soldando placas Espressif y depurando código en MicroPython en su Lenovo Legion para que sus robots sumo no vuelvan a confundir una mesa blanca con la línea del dohyo.'
  ),
  (
    'jai',
    'daily_life',
    'daily_life_profile',
    'animacion 2d tradicional serigrafia cine y audiofilo',
    'Animación 2D, serigrafía, cine y obsesión audiófila',
    'Entre maratones de cine clásico, animación tradicional 2D, ilustración, serigrafía y videojuegos retro con equipo Razer, Jai siempre trae un dato curioso de cultura pop o historia del rock.'
  ),
  (
    'bry',
    'hometown',
    'hometown_profile',
    'invernaderos flores y suelos de zacanguillo coatepec harinas',
    'Invernaderos, flores y tierra fértil en Zacanguillo, Coatepec Harinas',
    'Zacanguillo, en Coatepec Harinas rumbo a las faldas del Nevado de Toluca, huele a tierra húmeda, invernaderos de rosas, gerberas y aguacate; ahí Bry cuida su jardín botánico casero y revisa cómo responde cada sustrato.'
  ),
  (
    'bry',
    'daily_life',
    'daily_life_profile',
    'jardin botanico casero y murales inspirados en flores',
    'Clasificando plantas en casa y bocetando letras de graffiti',
    'Entre clases de Ingeniería en Innovación Agrícola, Bry identifica familias, géneros y especies en su jardín, cuida animales y recuerda los murales de flores que pintaba su tío mientras escucha rap local.'
  ),
  (
    'bry',
    'daily_life',
    'daily_life_profile',
    'arte digital artes visuales pop os debian cachyos y streetwear',
    'Arte digital en Linux creativo y graffiti floral',
    'Bry diseña arte digital y artes visuales en Debian, Pop!_OS, CachyOS o Ubuntu Studio (sueña con hardware System76 o Star Labs) y mezcla botas CAT o Berrendo con Vans, Corteiz y Bape.'
  )
on conflict (host_id, title_key) do nothing;
