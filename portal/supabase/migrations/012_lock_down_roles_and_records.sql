-- 012: lock down roles and records.
-- Run on the live database on 28 Dec 2026. This file is the record of it.
-- Changes rules only. No existing row is edited or deleted.
begin;

-- 1. Nobody can change their own role. People may only edit their own contact details and preferences.
--    (The server uses the service key, which these grants don't affect.)
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url, setup_complete, first_login_notified, notification_prefs, push_prefs)
  on public.profiles to authenticated;

-- 2. Signing up can never create an admin, whatever the sign-up request says.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to '' as $$
declare
  wanted text := coalesce(new.raw_user_meta_data->>'role', 'franchisee');
begin
  if wanted not in ('franchisee', 'franchisor', 'introducer') then
    wanted := 'franchisee';
  end if;
  insert into public.profiles (id, email, role, full_name)
  values (new.id, new.email, wanted, coalesce(new.raw_user_meta_data->>'full_name', ''));
  if wanted = 'franchisee' then
    insert into public.franchisee_profiles (user_id, status, invited_at)
    values (new.id, 'active', now());
  end if;
  return new;
end;
$$;

-- 3. Candidates and brands can edit their answers, not the fields the team controls.
create or replace function public.guard_team_fields()
returns trigger language plpgsql set search_path to '' as $$
declare
  k text;
begin
  -- Only applies to signed-in users who aren't admins. The server and admins carry on as now.
  if current_user <> 'authenticated' or public.get_my_role() = 'admin' then
    return new;
  end if;
  foreach k in array tg_argv loop
    -- A brand may send its own profile in for review, and nothing else.
    if k = 'status' and tg_table_name = 'franchisor_profiles' and new.status = 'pending_review' then
      continue;
    end if;
    if (to_jsonb(new) -> k) is distinct from (to_jsonb(old) -> k) then
      raise exception 'Only the Franchise Foundry team can change %', k using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists guard_team_fields on public.franchisee_profiles;
create trigger guard_team_fields before update on public.franchisee_profiles
  for each row execute function public.guard_team_fields(
    'id','user_id','status','tier_2_unlocked','invited_at','activated_at','signed_at','assigned_admin','pipeline_stage',
    'assigned_franchisor_id','backup_franchisor_1_id','backup_franchisor_2_id','meeting_notes','internal_rating',
    'archived_at','archive_reason','stage_changed_at','last_contacted_at');

drop trigger if exists guard_team_fields on public.franchisor_profiles;
create trigger guard_team_fields before update on public.franchisor_profiles
  for each row execute function public.guard_team_fields(
    'id','user_id','status','admin_notes','marketplace_unlocked','company_id','reviewed_at','reviewed_by',
    'archived_at','archive_reason');

-- 4. Leads only come in through the website's own form, which uses the service key.
drop policy if exists "Public can insert leads" on public.leads;
drop policy if exists "Public can insert lead_matches" on public.lead_matches;

-- 5. Only the server creates notifications.
drop policy if exists "Service role can insert notifications" on public.notifications;

-- 6. Agents can see their commission, not edit it. On leads they can add new ones and edit their own notes.
drop policy if exists introducers_own_commissions on public.introducer_commissions;
create policy introducers_read_own_commissions on public.introducer_commissions
  for select to authenticated using (auth.uid() = introducer_id);

drop policy if exists introducers_own_leads on public.introducer_leads;
create policy introducers_read_own_leads on public.introducer_leads
  for select to authenticated using (auth.uid() = introducer_id);
create policy introducers_add_leads on public.introducer_leads
  for insert to authenticated with check (auth.uid() = introducer_id and status = 'submitted' and franchisee_user_id is null);
create policy introducers_note_own_leads on public.introducer_leads
  for update to authenticated using (auth.uid() = introducer_id) with check (auth.uid() = introducer_id);
revoke update on public.introducer_leads from anon, authenticated;
grant update (introducer_notes, updated_at) on public.introducer_leads to authenticated;

-- 7. Brands sign agreements through the portal only, and can't rewrite a signature, a date or the team's replies.
drop policy if exists franchisors_sign_agreement on public.franchisor_agreements;
drop policy if exists "Franchisors manage own comments" on public.agreement_comments;

-- 8. Draft agreements are for brands and admins, not every signed-in user.
drop policy if exists franchisors_read_current_agreement on public.agreements;

-- 9. Signed agreements open through the portal's own download button only, not for any signed-in user.
drop policy if exists authenticated_read_own_documents on storage.objects;
drop policy if exists "Authenticated users read own documents" on storage.objects;

-- 10. Brands only see a match once the team has revealed it. The portal pages already work this way.
drop policy if exists franchisor_select_own_matches on public.matches;
create policy franchisor_select_own_matches on public.matches
  for select using (
    franchisor_revealed
    and status in ('suggested','shown','interested','intro_made')
    and exists (select 1 from public.franchisor_profiles fp where fp.id = matches.franchisor_id and fp.user_id = auth.uid())
  );

-- 11. Supplier deal terms stay with the team. Partner pages load through the server.
drop policy if exists authed_select_active_partners on public.partners;

commit;
