-- ===========================================================================
-- FREQUENCIA — carátulas de canciones, fotos de locutores y bucket media
-- Proyecto Supabase: llhtwmbtpuzjuzijufnl (Bakend de sideprojects)
--
-- Ejecuta este archivo DESPUÉS de 0001_init.sql..0004_messages.sql.
-- Es idempotente: puedes correrlo varias veces sin romper nada.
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
