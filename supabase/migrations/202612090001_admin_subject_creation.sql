begin;

grant insert on public.promotions, public.subjects to authenticated;

create policy promotions_insert_admin
  on public.promotions for insert to authenticated
  with check ((select public.has_role('ADMIN'::public.app_role)));

create policy subjects_insert_admin
  on public.subjects for insert to authenticated
  with check ((select public.has_role('ADMIN'::public.app_role)));

commit;
