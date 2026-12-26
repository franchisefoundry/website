-- archive_stale_franchisees() runs with owner rights and was callable through the
-- public API without a login. Only the nightly pg_cron job (as postgres) needs it.
-- Applied to the live database 2026-12-26.

revoke execute on function public.archive_stale_franchisees() from public, anon, authenticated;
