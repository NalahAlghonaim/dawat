begin;

-- 1. A guest may have no email or phone. Hosts can still copy their personal link or pick their chat in WhatsApp.
alter table public.guests drop constraint if exists guest_contact;
alter table public.guests add column if not exists prefix text check (char_length(prefix) <= 40);

create or replace function dawat_private.tidy_guest()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.full_name := btrim(regexp_replace(new.full_name, '\s+', ' ', 'g'));
  new.prefix := nullif(btrim(new.prefix), '');
  new.first_name := nullif(btrim(new.first_name), '');
  new.last_name := nullif(btrim(new.last_name), '');
  new.email := nullif(lower(btrim(new.email)), '');
  new.phone := nullif(btrim(new.phone), '');
  return new;
end $$;
revoke all on function dawat_private.tidy_guest() from public, anon, authenticated;

-- 2. Guest lists. A host keeps named lists of people, separate from any one invitation,
-- and sends an invitation to one or more lists. Sending copies each person onto the invitation with a personal link.
create table if not exists public.guest_lists (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);
create index if not exists guest_lists_host on public.guest_lists(host_id, created_at);
alter table public.guest_lists enable row level security;
revoke all on public.guest_lists from public, anon;
grant select, insert, update, delete on public.guest_lists to authenticated;
drop policy if exists guest_lists_host on public.guest_lists;
create policy guest_lists_host on public.guest_lists for all to authenticated
  using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));

create table if not exists public.list_guests (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.guest_lists(id) on delete cascade,
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prefix text check (char_length(prefix) <= 40),
  first_name text check (char_length(first_name) <= 80),
  last_name text check (char_length(last_name) <= 80),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  allowed_plus_ones integer check (allowed_plus_ones between 0 and 10),
  created_at timestamptz not null default now()
);
create index if not exists list_guests_list on public.list_guests(list_id, created_at, id);
create index if not exists list_guests_host on public.list_guests(host_id);
alter table public.list_guests enable row level security;
revoke all on public.list_guests from public, anon;
grant select, insert, update, delete on public.list_guests to authenticated;
drop policy if exists list_guests_host on public.list_guests;
create policy list_guests_host on public.list_guests for all to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()) and exists (
    select 1 from public.guest_lists l where l.id = list_id and l.host_id = (select auth.uid())
  ));

drop trigger if exists tidy_list_guest on public.list_guests;
create trigger tidy_list_guest before insert or update on public.list_guests
  for each row execute function dawat_private.tidy_guest();

-- Fair use: 100 lists and 10,000 people per account.
create or replace function dawat_private.list_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'guest_lists' then
    if exists (select 1 from (select distinct host_id from added) a
      where (select count(*) from public.guest_lists l where l.host_id = a.host_id) > 100) then
      raise exception 'list_limit';
    end if;
  elsif exists (select 1 from (select distinct host_id from added) a
      where (select count(*) from public.list_guests g where g.host_id = a.host_id) > 10000) then
    raise exception 'guest_limit';
  end if;
  return null;
end $$;
revoke all on function dawat_private.list_limit() from public, anon, authenticated;
drop trigger if exists list_limit on public.guest_lists;
create trigger list_limit after insert on public.guest_lists
  referencing new table as added for each statement execute function dawat_private.list_limit();
drop trigger if exists list_guest_limit on public.list_guests;
create trigger list_guest_limit after insert on public.list_guests
  referencing new table as added for each statement execute function dawat_private.list_limit();

-- Which list person an invitation guest came from, so sending to the same list twice adds nobody twice.
alter table public.guests add column if not exists contact_id uuid references public.list_guests(id) on delete set null;
create index if not exists guests_contact on public.guests(contact_id) where contact_id is not null;

-- 3. Personal pages also get the guest's title, such as Dr or الأستاذ.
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
    'invitation', i.id, 'title', i.title, 'language', i.language, 'prefix', g.prefix,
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
  return jsonb_build_object('html', html, 'prefix', g.prefix, 'first_name', g.first_name, 'last_name', g.last_name, 'name', g.full_name);
end $$;
revoke all on function public.guest_page(text) from public, anon, authenticated;
grant execute on function public.guest_page(text) to anon, authenticated;

-- 4. The invitation's colours, so emails can match the card without downloading the whole page.
create or replace function public.invitation_colours(p_invitation uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'paper', substring(guest_html from '--paper:(#[0-9a-fA-F]{6})'),
    'ink', substring(guest_html from '--ink:(#[0-9a-fA-F]{6})'),
    'accent', substring(guest_html from '--accent:(#[0-9a-fA-F]{6})'),
    'envelope', substring(guest_html from '--envelope:(#[0-9a-fA-F]{6})'),
    'desk', substring(guest_html from '--scene-desk:(#[0-9a-fA-F]{6})'),
    'seal', substring(guest_html from '--seal:(#[0-9a-fA-F]{6})'))
  from public.invitations where id = p_invitation and host_id = (select auth.uid());
$$;
revoke all on function public.invitation_colours(uuid) from public, anon;
grant execute on function public.invitation_colours(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
