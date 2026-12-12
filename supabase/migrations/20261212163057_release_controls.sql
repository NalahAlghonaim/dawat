begin;

create schema if not exists dawat_private;
revoke all on schema dawat_private from public, anon;
grant usage on schema dawat_private to authenticated;

alter table public.invitations
  add column if not exists max_plus_ones integer not null default 0 check (max_plus_ones between 0 and 10),
  add column if not exists guest_limit integer check (guest_limit between 1 and 10000),
  add column if not exists rsvp_deadline timestamptz,
  add column if not exists rsvp_closed boolean not null default false;
alter table public.rsvps
  add column if not exists plus_ones integer not null default 0 check (plus_ones between 0 and 10);
create index if not exists invitations_host_created on public.invitations(host_id, created_at desc);
create index if not exists rsvps_attendance on public.rsvps(invitation_id, attending);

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
    if occupied + 1 + new.plus_ones > event.guest_limit then raise exception 'event_full'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function dawat_private.enforce_reply() from public, anon, authenticated;
drop trigger if exists enforce_reply on public.rsvps;
create trigger enforce_reply before insert or update on public.rsvps
  for each row execute function dawat_private.enforce_reply();

create or replace function public.host_reply_totals(p_invitation uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'all', count(*),
    'yes', count(*) filter (where attending),
    'guests', coalesce(sum(1 + plus_ones) filter (where attending), 0)
  ) from public.rsvps where invitation_id = p_invitation and exists (
    select 1 from public.invitations where id = p_invitation and host_id = auth.uid()
  );
$$;
revoke all on function public.host_reply_totals(uuid) from public, anon;
grant execute on function public.host_reply_totals(uuid) to authenticated;

create table if not exists dawat_private.generation_counters (
  day date not null,
  subject uuid not null,
  attempts integer not null default 0,
  images integer not null default 0,
  primary key(day, subject)
);
create table if not exists dawat_private.generation_reservations (
  request_id uuid primary key,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  images integer not null
);
alter table dawat_private.generation_counters enable row level security;
alter table dawat_private.generation_reservations enable row level security;
revoke all on dawat_private.generation_counters, dawat_private.generation_reservations from public, anon, authenticated;

create or replace function dawat_private.reserve_generation(p_request uuid, p_images integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  global_id uuid := '00000000-0000-0000-0000-000000000000';
  today date := (now() at time zone 'UTC')::date;
  account dawat_private.generation_counters;
  total dawat_private.generation_counters;
begin
  if caller is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'sign_in_required' using errcode = '42501';
  end if;
  if not exists(select 1 from auth.users where id = caller and email_confirmed_at is not null) then
    raise exception 'confirm_email' using errcode = '42501';
  end if;
  if p_request is null or p_images is null or p_images not between 0 and 5 then raise exception 'invalid_budget'; end if;
  insert into dawat_private.generation_counters(day, subject) values(today, global_id)
    on conflict do nothing;
  select * into total from dawat_private.generation_counters where day = today and subject = global_id for update;
  insert into dawat_private.generation_counters(day, subject) values(today, caller)
    on conflict do nothing;
  select * into account from dawat_private.generation_counters where day = today and subject = caller for update;
  if exists(select 1 from dawat_private.generation_reservations where request_id = p_request) then
    raise exception 'request_used';
  end if;
  if account.attempts >= 10 or account.images + p_images > 5 then raise exception 'account_quota'; end if;
  if total.attempts >= 100 or total.images + p_images > 50 then raise exception 'daily_budget'; end if;
  insert into dawat_private.generation_reservations(request_id, user_id, images) values(p_request, caller, p_images);
  update dawat_private.generation_counters set attempts = attempts + 1, images = images + p_images
    where day = today and subject in (caller, global_id);
  return jsonb_build_object('remaining', 9 - account.attempts, 'imagesRemaining', 5 - account.images - p_images);
end $$;
revoke all on function dawat_private.reserve_generation(uuid,integer) from public, anon;
grant execute on function dawat_private.reserve_generation(uuid,integer) to authenticated;

create or replace function public.reserve_generation(p_request uuid, p_images integer)
returns jsonb language sql security invoker set search_path = '' as $$
  select dawat_private.reserve_generation(p_request, p_images);
$$;
revoke all on function public.reserve_generation(uuid,integer) from public, anon;
grant execute on function public.reserve_generation(uuid,integer) to authenticated;

create or replace function dawat_private.reserve_images(p_request uuid, p_images integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  global_id uuid := '00000000-0000-0000-0000-000000000000';
  today date := (now() at time zone 'UTC')::date;
  account dawat_private.generation_counters;
  total dawat_private.generation_counters;
begin
  if caller is null or p_images is null or p_images not between 1 and 5 then raise exception 'invalid_budget'; end if;
  select * into total from dawat_private.generation_counters where day = today and subject = global_id for update;
  select * into account from dawat_private.generation_counters where day = today and subject = caller for update;
  if account.subject is null or total.subject is null then raise exception 'reservation_missing'; end if;
  if not exists(select 1 from dawat_private.generation_reservations
      where request_id = p_request and user_id = caller and images = 0 and created_at::date = today) then
    raise exception 'request_used';
  end if;
  if account.images + p_images > 5 then raise exception 'account_quota'; end if;
  if total.images + p_images > 50 then raise exception 'daily_budget'; end if;
  update dawat_private.generation_reservations set images = p_images where request_id = p_request;
  update dawat_private.generation_counters set images = images + p_images
    where day = today and subject in (caller, global_id);
end $$;
revoke all on function dawat_private.reserve_images(uuid,integer) from public, anon;
grant execute on function dawat_private.reserve_images(uuid,integer) to authenticated;

create or replace function public.reserve_images(p_request uuid, p_images integer)
returns void language sql security invoker set search_path = '' as $$
  select dawat_private.reserve_images(p_request, p_images);
$$;
revoke all on function public.reserve_images(uuid,integer) from public, anon;
grant execute on function public.reserve_images(uuid,integer) to authenticated;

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
  delete from auth.users where id = caller;
end $$;
revoke all on function dawat_private.erase_account(text) from public, anon;
grant execute on function dawat_private.erase_account(text) to authenticated;

create or replace function public.delete_my_account(p_confirmation text)
returns void language sql security invoker set search_path = '' as $$
  select dawat_private.erase_account(p_confirmation);
$$;
revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

create or replace function dawat_private.delete_invitation(p_invitation uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required'; end if;
  delete from public.invitations where id = p_invitation and host_id = auth.uid();
  if not found then raise exception 'invitation_missing'; end if;
end $$;
revoke all on function dawat_private.delete_invitation(uuid) from public, anon;
grant execute on function dawat_private.delete_invitation(uuid) to authenticated;

create or replace function public.delete_my_invitation(p_invitation uuid)
returns void language sql security invoker set search_path = '' as $$
  select dawat_private.delete_invitation(p_invitation);
$$;
revoke all on function public.delete_my_invitation(uuid) from public, anon;
grant execute on function public.delete_my_invitation(uuid) to authenticated;

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (length(trim(message)) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
revoke all on public.support_requests from public, anon, authenticated;
grant select, insert on public.support_requests to authenticated;
create policy support_owner_read on public.support_requests for select to authenticated
  using (user_id = (select auth.uid()));
create policy support_owner_insert on public.support_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and not coalesce((select auth.jwt())->>'is_anonymous','false')::boolean);
create index if not exists support_user on public.support_requests(user_id);

notify pgrst, 'reload schema';
commit;
