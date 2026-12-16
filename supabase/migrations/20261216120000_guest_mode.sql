begin;

-- 1. Guest mode. Visitors without an account get a guest session (Supabase anonymous sign-in)
-- and can try the whole flow with small limits: 3 invitations, 5 guests on each, 5 people in their lists,
-- 5 emails a day. Making an account keeps everything and removes the limits.
create or replace function dawat_private.is_guest()
returns boolean language sql stable set search_path = '' as $$
  select coalesce((auth.jwt()->>'is_anonymous')::boolean, false);
$$;
revoke all on function dawat_private.is_guest() from public, anon;
grant execute on function dawat_private.is_guest() to authenticated;

drop policy if exists invitation_create on public.invitations;
create policy invitation_create on public.invitations for insert to authenticated
  with check (host_id = (select auth.uid()));

create or replace function dawat_private.guest_trial_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if caller is null or not dawat_private.is_guest() then return null; end if;
  if tg_table_name = 'invitations' then
    if (select count(*) from public.invitations where host_id = caller) > 3 then raise exception 'guest_trial_limit'; end if;
  elsif tg_table_name = 'guests' then
    if exists (select 1 from (select distinct invitation_id from added) a
      where (select count(*) from public.guests g where g.invitation_id = a.invitation_id) > 5) then
      raise exception 'guest_trial_limit';
    end if;
  elsif tg_table_name = 'list_guests' then
    if (select count(*) from public.list_guests where host_id = caller) > 5 then raise exception 'guest_trial_limit'; end if;
  elsif tg_table_name = 'guest_lists' then
    if (select count(*) from public.guest_lists where host_id = caller) > 3 then raise exception 'guest_trial_limit'; end if;
  end if;
  return null;
end $$;
revoke all on function dawat_private.guest_trial_limit() from public, anon, authenticated;

drop trigger if exists guest_trial_limit on public.invitations;
create trigger guest_trial_limit after insert on public.invitations
  referencing new table as added for each statement execute function dawat_private.guest_trial_limit();
drop trigger if exists guest_trial_limit on public.guests;
create trigger guest_trial_limit after insert on public.guests
  referencing new table as added for each statement execute function dawat_private.guest_trial_limit();
drop trigger if exists guest_trial_limit on public.list_guests;
create trigger guest_trial_limit after insert on public.list_guests
  referencing new table as added for each statement execute function dawat_private.guest_trial_limit();
drop trigger if exists guest_trial_limit on public.guest_lists;
create trigger guest_trial_limit after insert on public.guest_lists
  referencing new table as added for each statement execute function dawat_private.guest_trial_limit();

-- Sending: guests may send 5 emails a day, and all guests together at most 100, so the shared sender stays healthy.
create or replace function dawat_private.reserve_sends(p_channel text, p_count integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  guest boolean := dawat_private.is_guest();
  global_id uuid := '00000000-0000-0000-0000-000000000000';
  guests_id uuid := '00000000-0000-0000-0000-000000000001';
  today date := (now() at time zone 'UTC')::date;
  account dawat_private.send_counters;
  total dawat_private.send_counters;
  everyone dawat_private.send_counters;
  allowed integer;
begin
  if caller is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  if not guest and not exists(select 1 from auth.users where id = caller and email_confirmed_at is not null) then
    raise exception 'confirm_email' using errcode = '42501';
  end if;
  if p_channel not in ('email', 'whatsapp') or p_count is null or p_count not between 1 and 100 then
    raise exception 'invalid_send';
  end if;
  insert into dawat_private.send_counters(day, subject) values(today, global_id) on conflict do nothing;
  insert into dawat_private.send_counters(day, subject) values(today, guests_id) on conflict do nothing;
  insert into dawat_private.send_counters(day, subject) values(today, caller) on conflict do nothing;
  select * into total from dawat_private.send_counters where day = today and subject = global_id for update;
  select * into everyone from dawat_private.send_counters where day = today and subject = guests_id for update;
  select * into account from dawat_private.send_counters where day = today and subject = caller for update;
  if p_channel = 'email' then
    allowed := least(p_count, case when guest then 5 else 300 end - account.emails, 450 - total.emails);
    if guest then allowed := least(allowed, 100 - everyone.emails); end if;
  else
    allowed := least(p_count, case when guest then 5 else 500 end - account.whatsapp, 2000 - total.whatsapp);
    if guest then allowed := least(allowed, 100 - everyone.whatsapp); end if;
  end if;
  if allowed <= 0 then raise exception '%', case when guest then 'guest_trial_limit' else 'send_quota' end; end if;
  update dawat_private.send_counters set
    emails = emails + case when p_channel = 'email' then allowed else 0 end,
    whatsapp = whatsapp + case when p_channel = 'whatsapp' then allowed else 0 end
    where day = today and subject in (caller, global_id) or (guest and day = today and subject = guests_id);
  return allowed;
end $$;
revoke all on function dawat_private.reserve_sends(text, integer) from public, anon;
grant execute on function dawat_private.reserve_sends(text, integer) to authenticated;

-- 2. Writing help from Nebius Token Factory: messages, reminders and thank-you notes.
-- 40 a day for accounts, 10 for guests, 2,000 for everyone together.
create table if not exists dawat_private.assist_counters (
  day date not null,
  subject uuid not null,
  uses integer not null default 0,
  primary key(day, subject)
);
alter table dawat_private.assist_counters enable row level security;
revoke all on dawat_private.assist_counters from public, anon, authenticated;

create or replace function public.reserve_assist()
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  global_id uuid := '00000000-0000-0000-0000-000000000000';
  today date := (now() at time zone 'UTC')::date;
  mine integer;
  everyone integer;
  cap integer := case when dawat_private.is_guest() then 10 else 40 end;
begin
  if caller is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  delete from dawat_private.assist_counters where day < today - 2;
  insert into dawat_private.assist_counters(day, subject) values(today, global_id) on conflict do nothing;
  insert into dawat_private.assist_counters(day, subject) values(today, caller) on conflict do nothing;
  select uses into everyone from dawat_private.assist_counters where day = today and subject = global_id for update;
  select uses into mine from dawat_private.assist_counters where day = today and subject = caller for update;
  if mine >= cap or everyone >= 2000 then raise exception 'assist_quota'; end if;
  update dawat_private.assist_counters set uses = uses + 1 where day = today and subject in (caller, global_id);
  return cap - mine - 1;
end $$;
revoke all on function public.reserve_assist() from public, anon;
grant execute on function public.reserve_assist() to authenticated;

notify pgrst, 'reload schema';
commit;
