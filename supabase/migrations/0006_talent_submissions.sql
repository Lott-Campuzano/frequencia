-- ===========================================================================
-- La Freqüencia — migración 0006: solicitudes de talento/colaboradores
--
-- Por qué usa un bloque DO para reemplazar el CHECK constraint:
-- - PostgreSQL no soporta `ALTER TABLE ... ADD CONSTRAINT IF NOT EXISTS` ni
--   modificar un `CHECK` inline. Buscamos dinámicamente el constraint anterior
--   sobre `submissions(kind)` en `pg_constraint`, lo eliminamos y creamos
--   `submissions_kind_check` aceptando `'artist'`, `'sponsor'` y `'talent'`.
--
-- Cuándo ejecutarla:
-- - Después de `0003_submissions.sql`. Es idempotente.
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
