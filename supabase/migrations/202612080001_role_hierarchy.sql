-- Rights are inherited from every lower role in the ClassHub hierarchy.
-- Numeric ranks are explicit because the existing PostgreSQL enum order is immutable.
create or replace function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.user_roles as assigned_role
      join public.profiles as profile on profile.id = assigned_role.user_id
     where assigned_role.user_id = (select auth.uid())
       and profile.status = 'ACTIVE'
       and case assigned_role.role
         when 'STUDENT' then 1
         when 'TEACHER' then 2
         when 'DELEGATE' then 3
         when 'MODERATOR' then 4
         when 'ADMIN' then 5
       end >= case required_role
         when 'STUDENT' then 1
         when 'TEACHER' then 2
         when 'DELEGATE' then 3
         when 'MODERATOR' then 4
         when 'ADMIN' then 5
       end
  );
$$;

revoke all on function public.has_role(public.app_role) from public;
grant execute on function public.has_role(public.app_role) to authenticated;

-- Moderators inherit teacher/delegate rights and can review documents and
-- manage announcements. Admin-only account and platform management stays admin-only.
drop policy if exists documents_select_authorized on public.documents;
create policy documents_select_authorized
  on public.documents for select to authenticated
  using (
    statut_validation = 'VALIDATED'
    or uploader_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  );

drop policy if exists documents_update_owner_or_admin on public.documents;
create policy documents_update_owner_or_admin
  on public.documents for update to authenticated
  using (
    uploader_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  )
  with check (
    uploader_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  );

create or replace function public.guard_document_moderation_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.statut_validation is distinct from old.statut_validation or new.fichier_url is distinct from old.fichier_url)
     and not public.has_role('MODERATOR'::public.app_role) then
    raise exception 'Only moderators can change document review state';
  end if;
  return new;
end;
$$;

drop policy if exists announcements_update_owner_or_admin on public.announcements;
create policy announcements_update_owner_or_admin
  on public.announcements for update to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  )
  with check (
    auteur_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  );

drop policy if exists announcements_delete_owner_or_admin on public.announcements;
create policy announcements_delete_owner_or_admin
  on public.announcements for delete to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('MODERATOR'))
  );

drop policy if exists quarantine_select_owner_or_admin on storage.objects;
create policy quarantine_select_owner_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'quarantine'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('MODERATOR')))
  );

drop policy if exists quarantine_delete_owner_or_admin on storage.objects;
create policy quarantine_delete_owner_or_admin on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'quarantine'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('MODERATOR')))
  );

drop policy if exists documents_insert_admin on storage.objects;
create policy documents_insert_admin on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (select public.has_role('MODERATOR')));
