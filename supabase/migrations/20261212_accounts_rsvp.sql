create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 200),
  language text not null check (language in ('ar','en')),
  guest_html text not null check (octet_length(guest_html) <= 3000000),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.invitation_drafts (
  invitation_id uuid primary key references public.invitations(id) on delete cascade,
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  payload jsonb not null check (octet_length(payload::text) <= 12000000)
);
create table public.rsvps (
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  attending boolean not null,
  updated_at timestamptz not null default now(),
  primary key (invitation_id,user_id)
);
alter table public.invitations enable row level security;
alter table public.invitation_drafts enable row level security;
alter table public.rsvps enable row level security;

create policy invitation_read on public.invitations for select
  using (published or host_id = (select auth.uid()));
create policy invitation_create on public.invitations for insert to authenticated
  with check (host_id = (select auth.uid()) and not coalesce((select auth.jwt())->>'is_anonymous','false')::boolean);
create policy invitation_update on public.invitations for update to authenticated
  using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy draft_owner on public.invitation_drafts for all to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()) and exists (
    select 1 from public.invitations i where i.id = invitation_id and i.host_id = (select auth.uid())
  ));
create policy reply_read on public.rsvps for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 from public.invitations i where i.id = invitation_id and i.host_id = (select auth.uid())
  )
);
create policy reply_insert on public.rsvps for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.invitations i where i.id = invitation_id and i.published
  )
);
create policy reply_update on public.rsvps for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.invitations i where i.id = invitation_id and i.published
  ));
grant select on public.invitations to anon;
grant select, insert, update on public.invitations to authenticated;
grant select, insert, update, delete on public.invitation_drafts to authenticated;
grant select, insert, update on public.rsvps to authenticated;

create function public.save_invitation(p_title text, p_language text, p_html text, p_draft jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare saved_id uuid;
begin
  insert into public.invitations(title,language,guest_html)
    values(p_title,p_language,p_html) returning id into saved_id;
  insert into public.invitation_drafts(invitation_id,payload)
    values(saved_id,p_draft);
  return saved_id;
end $$;
revoke all on function public.save_invitation(text,text,text,jsonb) from public;
grant execute on function public.save_invitation(text,text,text,jsonb) to authenticated;
