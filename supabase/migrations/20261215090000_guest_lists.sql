begin;

-- 1. Published invitations are opened by their exact id only.
-- Before this, anyone with the public key could list every published invitation.
drop policy if exists invitation_read on public.invitations;
create policy invitation_read on public.invitations for select to authenticated
  using (host_id = (select auth.uid()));
revoke select on public.invitations from anon;

create or replace function dawat_private.invitation_open(p_invitation uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.invitations where id = p_invitation and published);
$$;
revoke all on function dawat_private.invitation_open(uuid) from public, anon;
grant execute on function dawat_private.invitation_open(uuid) to authenticated;

drop policy if exists reply_insert on public.rsvps;
create policy reply_insert on public.rsvps for insert to authenticated
  with check (user_id = (select auth.uid()) and dawat_private.invitation_open(invitation_id));
drop policy if exists reply_update on public.rsvps;
create policy reply_update on public.rsvps for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and dawat_private.invitation_open(invitation_id));

create or replace function public.invitation_summary(p_invitation uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('title', title, 'language', language, 'max_plus_ones', max_plus_ones,
    'rsvp_deadline', rsvp_deadline, 'rsvp_closed', rsvp_closed)
  from public.invitations where id = p_invitation and published;
$$;
revoke all on function public.invitation_summary(uuid) from public, anon, authenticated;
grant execute on function public.invitation_summary(uuid) to anon, authenticated;

create or replace function public.invitation_page(p_invitation uuid)
returns text language sql stable security definer set search_path = '' as $$
  select guest_html from public.invitations where id = p_invitation and published;
$$;
revoke all on function public.invitation_page(uuid) from public, anon, authenticated;
grant execute on function public.invitation_page(uuid) to anon, authenticated;

-- 2. Guest lists. Each guest gets a private token for a personal invitation link.
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '') check (token ~ '^[0-9a-f]{32}$'),
  first_name text check (char_length(first_name) <= 80),
  last_name text check (char_length(last_name) <= 80),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  allowed_plus_ones integer check (allowed_plus_ones between 0 and 10),
  sent_via text check (sent_via in ('email', 'whatsapp', 'manual')),
  sent_at timestamptz,
  send_error text check (char_length(send_error) <= 300),
  opened_at timestamptz,
  attending boolean,
  plus_ones integer not null default 0 check (plus_ones between 0 and 10),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  constraint guest_contact check (email is not null or phone is not null)
);
create index if not exists guests_invitation on public.guests(invitation_id, created_at, id);
create index if not exists guests_host on public.guests(host_id);
alter table public.guests enable row level security;
revoke all on public.guests from public, anon;
grant select, insert, update, delete on public.guests to authenticated;
drop policy if exists guests_host on public.guests;
create policy guests_host on public.guests for all to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()) and exists (
    select 1 from public.invitations i where i.id = invitation_id and i.host_id = (select auth.uid())
  ));

create or replace function dawat_private.tidy_guest()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.full_name := btrim(new.full_name);
  new.first_name := nullif(btrim(new.first_name), '');
  new.last_name := nullif(btrim(new.last_name), '');
  new.email := nullif(lower(btrim(new.email)), '');
  new.phone := nullif(btrim(new.phone), '');
  return new;
end $$;
revoke all on function dawat_private.tidy_guest() from public, anon, authenticated;
drop trigger if exists tidy_guest on public.guests;
create trigger tidy_guest before insert or update on public.guests
  for each row execute function dawat_private.tidy_guest();

create or replace function dawat_private.guest_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from (select distinct invitation_id from added) a
    where (select count(*) from public.guests g where g.invitation_id = a.invitation_id) > 2000
  ) then raise exception 'guest_limit'; end if;
  return null;
end $$;
revoke all on function dawat_private.guest_limit() from public, anon, authenticated;
drop trigger if exists guest_limit on public.guests;
create trigger guest_limit after insert on public.guests
  referencing new table as added for each statement execute function dawat_private.guest_limit();

-- Capacity counts replies from the shared link and from personal links.
create or replace function dawat_private.enforce_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  event public.invitations;
  occupied integer;
begin
  if auth.uid() is null or new.user_id <> auth.uid() then
    raise exception 'reply_identity' using errcode = '42501';
  end if;
  select * into event from public.invitations where id = new.invitation_id for update;
  if event.id is null or not event.published then raise exception 'invitation_unavailable'; end if;
  if event.rsvp_closed or (event.rsvp_deadline is not null and event.rsvp_deadline <= now()) then
    raise exception 'rsvp_closed';
  end if;
  if not new.attending then new.plus_ones := 0; end if;
  if new.plus_ones < 0 or new.plus_ones > event.max_plus_ones then raise exception 'party_limit'; end if;
  if new.attending and event.guest_limit is not null then
    select coalesce(sum(1 + plus_ones), 0) into occupied from public.rsvps
      where invitation_id = event.id and attending and user_id <> new.user_id;
    occupied := occupied + (select coalesce(sum(1 + plus_ones), 0) from public.guests
      where invitation_id = event.id and attending);
    if occupied + 1 + new.plus_ones > event.guest_limit then raise exception 'event_full'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function dawat_private.enforce_reply() from public, anon, authenticated;

-- Personal links. The 128-bit token is the guest's key, so guests never need an account.
create or replace function public.guest_invitation(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g public.guests; i public.invitations;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into g from public.guests where token = p_token;
  if g.id is null then return null; end if;
  select * into i from public.invitations where id = g.invitation_id and published;
  if i.id is null then return null; end if;
  return jsonb_build_object(
    'invitation', i.id, 'title', i.title, 'language', i.language,
    'first_name', g.first_name, 'last_name', g.last_name, 'name', g.full_name,
    'max_plus_ones', coalesce(g.allowed_plus_ones, i.max_plus_ones),
    'attending', g.attending, 'plus_ones', g.plus_ones, 'replied_at', g.replied_at,
    'closed', i.rsvp_closed or (i.rsvp_deadline is not null and i.rsvp_deadline <= now()));
end $$;
revoke all on function public.guest_invitation(text) from public, anon, authenticated;
grant execute on function public.guest_invitation(text) to anon, authenticated;

create or replace function public.guest_page(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g public.guests; html text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into g from public.guests where token = p_token;
  if g.id is null then return null; end if;
  select guest_html into html from public.invitations where id = g.invitation_id and published;
  if html is null then return null; end if;
  return jsonb_build_object('html', html, 'first_name', g.first_name, 'last_name', g.last_name, 'name', g.full_name);
end $$;
revoke all on function public.guest_page(text) from public, anon, authenticated;
grant execute on function public.guest_page(text) to anon, authenticated;

create or replace function public.guest_opened(p_token text)
returns void language sql volatile security definer set search_path = '' as $$
  update public.guests g set opened_at = now()
  where g.token = p_token and g.opened_at is null
    and exists(select 1 from public.invitations i where i.id = g.invitation_id and i.published);
$$;
revoke all on function public.guest_opened(text) from public, anon, authenticated;
grant execute on function public.guest_opened(text) to anon, authenticated;

create or replace function public.guest_reply(p_token text, p_attending boolean, p_plus_ones integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  g public.guests;
  event public.invitations;
  party integer := coalesce(p_plus_ones, 0);
  occupied integer;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' or p_attending is null then raise exception 'invalid_reply'; end if;
  select * into g from public.guests where token = p_token for update;
  if g.id is null then raise exception 'invitation_unavailable'; end if;
  select * into event from public.invitations where id = g.invitation_id and published for update;
  if event.id is null then raise exception 'invitation_unavailable'; end if;
  if event.rsvp_closed or (event.rsvp_deadline is not null and event.rsvp_deadline <= now()) then
    raise exception 'rsvp_closed';
  end if;
  if not p_attending then party := 0; end if;
  if party < 0 or party > coalesce(g.allowed_plus_ones, event.max_plus_ones) then raise exception 'party_limit'; end if;
  if p_attending and event.guest_limit is not null then
    select coalesce(sum(1 + plus_ones), 0) into occupied from public.rsvps where invitation_id = event.id and attending;
    occupied := occupied + (select coalesce(sum(1 + plus_ones), 0) from public.guests
      where invitation_id = event.id and attending and id <> g.id);
    if occupied + 1 + party > event.guest_limit then raise exception 'event_full'; end if;
  end if;
  update public.guests set attending = p_attending, plus_ones = party, replied_at = now(),
    opened_at = coalesce(opened_at, now()) where id = g.id;
  return jsonb_build_object('attending', p_attending, 'plus_ones', party);
end $$;
revoke all on function public.guest_reply(text, boolean, integer) from public, anon, authenticated;
grant execute on function public.guest_reply(text, boolean, integer) to anon, authenticated;

create or replace function public.guest_totals(p_invitation uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'listed', count(*),
    'sent', count(*) filter (where sent_at is not null),
    'opened', count(*) filter (where opened_at is not null),
    'replied', count(*) filter (where replied_at is not null),
    'yes', count(*) filter (where attending),
    'people', coalesce(sum(1 + plus_ones) filter (where attending), 0)
  ) from public.guests where invitation_id = p_invitation and host_id = (select auth.uid());
$$;
revoke all on function public.guest_totals(uuid) from public, anon;
grant execute on function public.guest_totals(uuid) to authenticated;

-- 3. Daily sending allowance, so one account cannot use the shared sender for spam.
create table if not exists dawat_private.send_counters (
  day date not null,
  subject uuid not null,
  emails integer not null default 0,
  whatsapp integer not null default 0,
  primary key(day, subject)
);
alter table dawat_private.send_counters enable row level security;
revoke all on dawat_private.send_counters from public, anon, authenticated;

create or replace function dawat_private.reserve_sends(p_channel text, p_count integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  global_id uuid := '00000000-0000-0000-0000-000000000000';
  today date := (now() at time zone 'UTC')::date;
  account dawat_private.send_counters;
  total dawat_private.send_counters;
  allowed integer;
begin
  if caller is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'sign_in_required' using errcode = '42501';
  end if;
  if not exists(select 1 from auth.users where id = caller and email_confirmed_at is not null) then
    raise exception 'confirm_email' using errcode = '42501';
  end if;
  if p_channel not in ('email', 'whatsapp') or p_count is null or p_count not between 1 and 100 then
    raise exception 'invalid_send';
  end if;
  insert into dawat_private.send_counters(day, subject) values(today, global_id) on conflict do nothing;
  insert into dawat_private.send_counters(day, subject) values(today, caller) on conflict do nothing;
  select * into total from dawat_private.send_counters where day = today and subject = global_id for update;
  select * into account from dawat_private.send_counters where day = today and subject = caller for update;
  if p_channel = 'email' then
    allowed := least(p_count, 300 - account.emails, 450 - total.emails);
  else
    allowed := least(p_count, 500 - account.whatsapp, 2000 - total.whatsapp);
  end if;
  if allowed <= 0 then raise exception 'send_quota'; end if;
  update dawat_private.send_counters set
    emails = emails + case when p_channel = 'email' then allowed else 0 end,
    whatsapp = whatsapp + case when p_channel = 'whatsapp' then allowed else 0 end
    where day = today and subject in (caller, global_id);
  return allowed;
end $$;
revoke all on function dawat_private.reserve_sends(text, integer) from public, anon;
grant execute on function dawat_private.reserve_sends(text, integer) to authenticated;

create or replace function public.reserve_sends(p_channel text, p_count integer)
returns integer language sql security invoker set search_path = '' as $$
  select dawat_private.reserve_sends(p_channel, p_count);
$$;
revoke all on function public.reserve_sends(text, integer) from public, anon;
grant execute on function public.reserve_sends(text, integer) to authenticated;

-- Account deletion also clears sending counters.
create or replace function dawat_private.erase_account(p_confirmation text)
returns void language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if caller is null or p_confirmation <> 'DELETE' then raise exception 'confirmation_required'; end if;
  if not exists(select 1 from auth.users where id = caller) then raise exception 'account_missing'; end if;
  if extract(epoch from now()) - coalesce((auth.jwt()->>'iat')::numeric, 0) > 600 then
    raise exception 'recent_sign_in_required';
  end if;
  delete from auth.sessions where user_id = caller;
  delete from dawat_private.generation_counters where subject = caller;
  delete from dawat_private.send_counters where subject = caller;
  delete from auth.users where id = caller;
end $$;
revoke all on function dawat_private.erase_account(text) from public, anon;
grant execute on function dawat_private.erase_account(text) to authenticated;

notify pgrst, 'reload schema';
commit;
