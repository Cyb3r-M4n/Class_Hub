-- Fixes identified while wiring the application workflows.

-- Admins must be able to review pending documents. Owners can inspect their own submissions.
drop policy if exists documents_select_authenticated on public.documents;
create policy documents_select_authorized
  on public.documents for select to authenticated
  using (
    statut_validation = 'VALIDATED'
    or uploader_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- Concern privacy: only the author, assigned delegate, and administrators can view a case.
drop policy if exists concerns_select_owner_or_authorized on public.concerns;
create policy concerns_select_owner_or_assignee
  on public.concerns for select to authenticated
  using (
    etudiant_id = (select auth.uid())
    or delegate_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- Correct the update policy to check membership through the parent concern row.
drop policy if exists concern_updates_insert_authorized on public.concern_updates;
create policy concern_updates_insert_authorized
  on public.concern_updates for insert to authenticated
  with check (
    auteur_id = (select auth.uid())
    and exists (
      select 1 from public.concerns c
      where c.id = concern_updates.concern_id
        and (
          c.etudiant_id = (select auth.uid())
          or c.delegate_id = (select auth.uid())
          or (select public.has_role('ADMIN'))
        )
    )
  );

drop policy if exists concern_updates_select_owner_or_concern on public.concern_updates;
create policy concern_updates_select_owner_or_assignee
  on public.concern_updates for select to authenticated
  using (
    auteur_id = (select auth.uid())
    or exists (
      select 1 from public.concerns c
      where c.id = concern_updates.concern_id
        and (
          c.etudiant_id = (select auth.uid())
          or c.delegate_id = (select auth.uid())
          or (select public.has_role('ADMIN'))
        )
    )
  );

-- A student's own row is readable but only an assignee or admin can change its status.
drop policy if exists concerns_update_owner_or_delegate_or_admin on public.concerns;
create policy concerns_update_assignee_or_admin
  on public.concerns for update to authenticated
  using (delegate_id = (select auth.uid()) or (select public.has_role('ADMIN')))
  with check (delegate_id = (select auth.uid()) or (select public.has_role('ADMIN')));
revoke update on public.concerns from authenticated;
grant update (statut) on public.concerns to authenticated;

-- Users may edit their project details, but only moderators/admins can set moderation state.
create or replace function public.guard_project_moderation_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.statut_moderation is distinct from old.statut_moderation
     and not (public.has_role('ADMIN'::public.app_role) or public.has_role('MODERATOR'::public.app_role)) then
    raise exception 'Only moderators can change project moderation state';
  end if;
  return new;
end;
$$;
create trigger projects_guard_moderation_fields
  before update on public.projects
  for each row execute function public.guard_project_moderation_fields();

-- A submitter cannot make a quarantined document public through the REST API.
create or replace function public.guard_document_moderation_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.statut_validation is distinct from old.statut_validation or new.fichier_url is distinct from old.fichier_url)
     and not public.has_role('ADMIN'::public.app_role) then
    raise exception 'Only administrators can change document review state';
  end if;
  return new;
end;
$$;
create trigger documents_guard_moderation_fields
  before update on public.documents
  for each row execute function public.guard_document_moderation_fields();

-- Admin UI can modify account status and an existing role; no client can grant itself access.
grant update (status) on public.profiles to authenticated;
grant update (role) on public.user_roles to authenticated;
create policy user_roles_update_admin
  on public.user_roles for update to authenticated
  using ((select public.has_role('ADMIN')))
  with check ((select public.has_role('ADMIN')));

drop policy if exists events_insert_authenticated on public.events;
create policy events_insert_authorized
  on public.events for insert to authenticated
  with check (
    createur_id = (select auth.uid())
    and (
      (select public.has_role('ADMIN'))
      or (select public.has_role('TEACHER'))
      or (select public.has_role('DELEGATE'))
    )
  );

insert into public.forum_categories (nom, description) values
  ('Cours et exercices', 'Questions sur les cours, devoirs et examens.'),
  ('Projets et outils', 'Entraide autour des projets et outils numériques.'),
  ('Vie de promotion', 'Informations et échanges entre membres de la promotion.'),
  ('Autres questions', 'Questions qui ne correspondent pas aux autres catégories.')
on conflict (nom) do nothing;

create or replace function public.guard_locked_forum_topic()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.forum_topics t
    where t.id = new.topic_id and t.est_verrouille
  ) then
    raise exception 'This discussion is locked';
  end if;
  return new;
end;
$$;
create trigger forum_replies_guard_locked_topic
  before insert on public.forum_replies
  for each row execute function public.guard_locked_forum_topic();

create or replace function public.touch_forum_topic_on_reply()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.forum_topics set updated_at = now() where id = new.topic_id;
  return new;
end;
$$;
create trigger forum_replies_touch_topic
  after insert on public.forum_replies
  for each row execute function public.touch_forum_topic_on_reply();

-- Storage buckets stay private; these object policies enforce the matching folder rules.
drop policy if exists quarantine_insert_owner on storage.objects;
create policy quarantine_insert_owner on storage.objects
  for insert to authenticated
  with check (bucket_id = 'quarantine' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists quarantine_select_owner_or_admin on storage.objects;
create policy quarantine_select_owner_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'quarantine'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('ADMIN')))
  );

drop policy if exists quarantine_delete_owner_or_admin on storage.objects;
create policy quarantine_delete_owner_or_admin on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'quarantine'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('ADMIN')))
  );

drop policy if exists documents_select_authenticated on storage.objects;
create policy documents_select_authenticated on storage.objects
  for select to authenticated using (bucket_id = 'documents');

drop policy if exists documents_insert_admin on storage.objects;
create policy documents_insert_admin on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (select public.has_role('ADMIN')));

drop policy if exists documents_delete_owner_or_admin on storage.objects;
create policy documents_delete_owner_or_admin on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role('ADMIN')))
  );
