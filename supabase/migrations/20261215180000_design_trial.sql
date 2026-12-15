begin;

-- One free design a day for visitors without an account, so they can try the designer before signing up.
-- Visitors are counted by a salted hash of their connection, never the address itself, and all trials share a daily cap.
create table if not exists dawat_private.trial_counters (
  day date not null,
  subject text not null,
  uses integer not null default 0,
  primary key(day, subject)
);
alter table dawat_private.trial_counters enable row level security;
revoke all on dawat_private.trial_counters from public, anon, authenticated;

create or replace function public.reserve_trial(p_subject text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  mine integer;
  everyone integer;
begin
  if p_subject is null or p_subject !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from dawat_private.trial_counters where day < today - 2;
  insert into dawat_private.trial_counters(day, subject) values(today, 'all') on conflict do nothing;
  insert into dawat_private.trial_counters(day, subject) values(today, p_subject) on conflict do nothing;
  select uses into everyone from dawat_private.trial_counters where day = today and subject = 'all' for update;
  select uses into mine from dawat_private.trial_counters where day = today and subject = p_subject for update;
  if mine >= 1 or everyone >= 50 then return false; end if;
  update dawat_private.trial_counters set uses = uses + 1 where day = today and subject in ('all', p_subject);
  return true;
end $$;
revoke all on function public.reserve_trial(text) from public, anon, authenticated;
grant execute on function public.reserve_trial(text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
