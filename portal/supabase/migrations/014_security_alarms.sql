-- 014: security record, account locks and the emergency switch.
-- Adds three tables and some functions. No existing record is edited or deleted.
-- Safe to run before or after the matching portal code goes live.
begin;

-- 1. The record: who signed in, who opened whose details, who was turned away, and alarms.
create table if not exists public.security_events (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  kind         text not null check (kind in ('sign_in','view','denied','admin_added','lock','unlock','portal_closed','portal_opened','impersonated')),
  actor_id     uuid,
  actor_role   text,
  subject_type text,
  subject_id   uuid,
  session_id   uuid,
  country      text,
  device       text,
  ip           text,
  detail       text,
  alarm        text,          -- set when a person should look at this
  alarm_sent_at timestamptz
);
create unique index if not exists security_events_one_sign_in on public.security_events (session_id) where kind = 'sign_in';
create index if not exists security_events_actor on public.security_events (actor_id, kind, created_at desc);
create index if not exists security_events_unsent on public.security_events (created_at) where alarm is not null and alarm_sent_at is null;

-- 2. Locked accounts. One row means locked.
create table if not exists public.account_locks (
  user_id   uuid primary key references public.profiles(id) on delete cascade,
  locked_at timestamptz not null default now(),
  locked_by uuid references public.profiles(id) on delete set null,   -- empty when the portal locked it itself
  reason    text not null,
  previous_ban timestamptz      -- put back on unlock, so an archived account stays archived
);

-- 3. The emergency switch. Always exactly one row.
create table if not exists public.portal_state (
  id         integer primary key default 1 check (id = 1),
  closed     boolean not null default false,
  changed_at timestamptz not null default now(),
  changed_by uuid references public.profiles(id) on delete set null
);
insert into public.portal_state (id) values (1) on conflict (id) do nothing;

-- Only the server can touch these. No policies, and no rights for signed-in users or strangers.
alter table public.security_events enable row level security;
alter table public.account_locks   enable row level security;
alter table public.portal_state    enable row level security;
revoke all on public.security_events, public.account_locks, public.portal_state from anon, authenticated;
grant all on public.security_events, public.account_locks, public.portal_state to service_role;

-- 4. Lock: sign the person out everywhere and stop them signing back in. Admins are never locked by the portal itself.
create or replace function public.lock_account(p_user uuid, p_reason text, p_by uuid default null)
returns boolean language plpgsql security definer set search_path to '' as $$
declare r text;
begin
  select role into r from public.profiles where id = p_user;
  if r is null or (p_by is null and r = 'admin') or p_by = p_user then return false; end if;
  insert into public.account_locks (user_id, reason, locked_by, previous_ban)
    select p_user, p_reason, p_by, u.banned_until from auth.users u where u.id = p_user
    on conflict (user_id) do nothing;
  if not found then return false; end if;
  update auth.users set banned_until = now() + interval '100 years' where id = p_user;
  delete from auth.sessions where user_id = p_user;
  insert into public.security_events (kind, actor_id, subject_type, subject_id, detail, alarm)
    values ('lock', p_by, 'account', p_user, p_reason, 'An account was locked: ' || p_reason);
  return true;
end $$;

create or replace function public.unlock_account(p_user uuid, p_by uuid)
returns boolean language plpgsql security definer set search_path to '' as $$
declare was timestamptz;
begin
  delete from public.account_locks where user_id = p_user returning previous_ban into was;
  if not found then return false; end if;
  update auth.users set banned_until = was where id = p_user;
  insert into public.security_events (kind, actor_id, subject_type, subject_id) values ('unlock', p_by, 'account', p_user);
  return true;
end $$;

-- 5. Open or close the portal.
create or replace function public.set_portal_closed(p_closed boolean, p_by uuid)
returns void language plpgsql security definer set search_path to '' as $$
begin
  update public.portal_state set closed = p_closed, changed_at = now(), changed_by = p_by where id = 1 and closed is distinct from p_closed;
  if found then
    insert into public.security_events (kind, actor_id, alarm)
      values (case when p_closed then 'portal_closed' else 'portal_opened' end, p_by,
              case when p_closed then 'The portal was closed' else 'The portal was opened again' end);
  end if;
end $$;

-- 6. The gate. The portal's server calls this on every signed-in request.
create or replace function public.security_gate(
  p_user uuid, p_session uuid, p_country text, p_device text, p_denied text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  r text; is_closed boolean; is_locked boolean; alarmed boolean := false; known boolean; n int; paths int; sess record;
begin
  select closed into is_closed from public.portal_state where id = 1;
  select role into r from public.profiles where id = p_user;
  is_locked := exists (select 1 from public.account_locks where user_id = p_user);

  if not is_locked and p_session is not null
     and not exists (select 1 from public.security_events where kind = 'sign_in' and session_id = p_session) then
    select host(ip) as ip into sess from auth.sessions where id = p_session and user_id = p_user;
    if found then
      known := exists (select 1 from public.security_events where kind = 'sign_in' and actor_id = p_user
                       and country is not distinct from p_country and device is not distinct from p_device);
      insert into public.security_events (kind, actor_id, actor_role, session_id, country, device, ip, alarm)
        values ('sign_in', p_user, r, p_session, p_country, p_device, sess.ip,
                case when r = 'admin' and not known then 'An admin signed in from a new device or country' end)
        on conflict (session_id) where kind = 'sign_in' do nothing;
      alarmed := found and r = 'admin' and not known;
    end if;
  end if;

  if p_denied is not null and not is_locked and coalesce(r, '') <> 'admin' then
    insert into public.security_events (kind, actor_id, actor_role, session_id, country, device, detail)
      values ('denied', p_user, r, p_session, p_country, p_device, left(p_denied, 200));
    select count(*), count(distinct detail) into n, paths from public.security_events
      where kind = 'denied' and actor_id = p_user and created_at > now() - interval '10 minutes'
        and created_at > coalesce((select max(created_at) from public.security_events where kind = 'unlock' and subject_id = p_user), '-infinity');
    -- Not while Harry or Ben are using "View as user": their own open admin tabs would trip this.
    if n >= 8 and paths >= 3 and not exists (select 1 from public.security_events
         where kind = 'impersonated' and subject_id = p_user and created_at > now() - interval '2 hours') then
      is_locked := public.lock_account(p_user, 'Kept trying to open pages that aren''t theirs') or is_locked;
      alarmed := true;
    end if;
  end if;

  return jsonb_build_object('closed', coalesce(is_closed, false), 'locked', is_locked, 'alarm', alarmed);
end $$;

-- 7. Someone opened people's details. Raises an alarm when an admin login opens a lot of people quickly.
-- (Brands and candidates only ever see their own records, so they can't build up a list this way.)
create or replace function public.record_views(p_actor uuid, p_type text, p_subjects uuid[])
returns boolean language plpgsql security definer set search_path to '' as $$
declare r text; n int; many constant int := 20;
begin
  select role into r from public.profiles where id = p_actor;
  insert into public.security_events (kind, actor_id, actor_role, subject_type, subject_id)
    select 'view', p_actor, r, p_type, s from unnest(p_subjects) s
    where not exists (select 1 from public.security_events e where e.kind = 'view' and e.actor_id = p_actor
                      and e.subject_type = p_type and e.subject_id is not distinct from s and e.created_at > now() - interval '10 minutes');
  select count(distinct subject_id) into n from public.security_events
    where kind = 'view' and actor_id = p_actor and created_at > now() - interval '10 minutes';
  if r = 'admin' and n >= many and not exists (select 1 from public.security_events where actor_id = p_actor and kind = 'view'
                               and alarm is not null and created_at > now() - interval '1 hour') then
    update public.security_events set alarm = 'An admin login opened ' || n || ' people''s details in 10 minutes'
      where id = (select max(id) from public.security_events where kind = 'view' and actor_id = p_actor);
    return true;
  end if;
  return false;
end $$;

-- 8. A new admin always raises an alarm, however it happened.
create or replace function public.note_new_admin()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.role = 'admin' and (tg_op = 'INSERT' or old.role is distinct from 'admin') then
    insert into public.security_events (kind, subject_type, subject_id, alarm) values ('admin_added', 'account', new.id, 'An account was made an admin');
  end if;
  return new;
end $$;
drop trigger if exists note_new_admin on public.profiles;
create trigger note_new_admin after insert or update of role on public.profiles for each row execute function public.note_new_admin();

-- 9. Backstop, run every five minutes: sign-ins that never opened the portal, and deleting records over 12 months old.
create or replace function public.security_sweep()
returns void language plpgsql security definer set search_path to '' as $$
begin
  insert into public.security_events (kind, actor_id, actor_role, session_id, ip, detail, alarm)
    select 'sign_in', s.user_id, p.role, s.id, host(s.ip), 'Signed in without opening the portal',
           case when p.role = 'admin' then 'An admin login was used without opening the portal' end
    from auth.sessions s join public.profiles p on p.id = s.user_id
    where s.created_at < now() - interval '10 minutes' and s.created_at > (select min(created_at) from public.security_events where kind = 'sign_in')
      and not exists (select 1 from public.security_events e where e.kind = 'sign_in' and e.session_id = s.id)
    on conflict (session_id) where kind = 'sign_in' do nothing;
  delete from public.security_events where created_at < now() - interval '12 months';
end $$;

-- 10. Locked people, and everyone but admins while the portal is closed, are also refused by the database itself.
-- Without this, someone already signed in could go round the portal for up to an hour.
create or replace function public.check_access()
returns void language plpgsql stable security definer set search_path to '' as $$
declare c jsonb; u uuid; refuse text;
begin
  begin
    c := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
    if c->>'role' = 'service_role' then return; end if;
    u := nullif(c->>'sub', '')::uuid;
    if u is not null and exists (select 1 from public.account_locks where user_id = u) then
      refuse := 'This account is locked';
    elsif (select closed from public.portal_state where id = 1)
      and not exists (select 1 from public.profiles where id = u and role = 'admin') then
      refuse := 'The portal is closed';
    end if;
  exception when others then return;  -- a fault in this check must never take the portal down
  end;
  if refuse is not null then raise sqlstate 'PT403' using message = refuse; end if;
end $$;
revoke execute on function public.check_access() from public;
grant execute on function public.check_access() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'public.check_access';
notify pgrst, 'reload config';

-- 11. Only the server may call the rest.
revoke execute on function
  public.lock_account(uuid, text, uuid), public.unlock_account(uuid, uuid), public.set_portal_closed(boolean, uuid),
  public.security_gate(uuid, uuid, text, text, text), public.record_views(uuid, text, uuid[]),
  public.note_new_admin(), public.security_sweep()
  from public, anon, authenticated;
grant execute on function
  public.lock_account(uuid, text, uuid), public.unlock_account(uuid, uuid), public.set_portal_closed(boolean, uuid),
  public.security_gate(uuid, uuid, text, text, text), public.record_views(uuid, text, uuid[]), public.security_sweep()
  to service_role;

commit;
