-- 013: keep team notes private.
-- Run on the live database on 30 Dec 2026 (Sydney time). This file is the record of it.
-- Changes who can read what. No record is edited, moved or deleted.
--
-- Signed-in users can read every column of these tables except the team-only ones listed here.
-- Admin pages read them through the server, which this doesn't affect.
-- A column added to one of these tables later needs its own "grant select (column)".
begin;

do $$
declare
  t record;
  cols text;
begin
  for t in
    select * from (values
      ('franchisee_profiles', array['meeting_notes','internal_rating','archive_reason']),
      ('franchisor_profiles', array['admin_notes','archive_reason','reviewed_by']),
      ('matches',             array['admin_notes','internal_notes']),
      ('intro_requests',      array['admin_notes','brief_email'])
    ) as x(tbl, hidden)
  loop
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
    where table_schema = 'public' and table_name = t.tbl and column_name <> all (t.hidden);

    execute format('revoke select on public.%I from anon, authenticated', t.tbl);
    execute format('grant select (%s) on public.%I to anon, authenticated', cols, t.tbl);
  end loop;
end;
$$;

commit;
