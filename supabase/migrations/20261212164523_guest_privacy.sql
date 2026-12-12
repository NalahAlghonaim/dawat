begin;
create policy reply_delete_own on public.rsvps for delete to authenticated
  using (user_id = (select auth.uid()));
grant delete on public.rsvps to authenticated;
notify pgrst, 'reload schema';
commit;
