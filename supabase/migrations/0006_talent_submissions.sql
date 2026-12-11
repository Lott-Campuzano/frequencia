-- ===========================================================================
-- La Freqüencia — solicitudes de talento / colaboradores desde /anuncios
-- Proyecto Supabase: llhtwmbtpuzjuzijufnl
--
-- Amplía el constraint de public.submissions(kind) para aceptar 'talent'
-- además de 'artist' y 'sponsor'. Es idempotente.
-- ===========================================================================

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.submissions'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%kind%'
  loop
    execute format('alter table public.submissions drop constraint if exists %I', c.conname);
  end loop;
end $$;

alter table public.submissions
  add constraint submissions_kind_check
  check (kind in ('artist', 'sponsor', 'talent'));
