-- ============================================
-- ClassHub — Tables métier et politiques RLS
-- Migration 202611230002
-- ============================================

-- -------------------------------------------------
-- Types énumérés
-- -------------------------------------------------
create type public.document_type as enum (
  'COURS', 'TD', 'TP', 'EXAMEN', 'CORRIGE', 'SUPPORT', 'PROJET', 'RAPPORT'
);

create type public.validation_status as enum ('PENDING', 'VALIDATED', 'REJECTED');

create type public.announcement_category as enum (
  'GENERALE', 'PEDAGOGIQUE', 'ADMINISTRATIVE', 'URGENTE'
);

create type public.concern_status as enum (
  'NEW', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED'
);

create type public.project_moderation_status as enum (
  'PENDING', 'APPROVED', 'REJECTED'
);

create type public.notification_type as enum (
  'ANNOUNCEMENT', 'DOCUMENT', 'CONCERN_UPDATE', 'FORUM_REPLY', 'PROJECT_APPROVED', 'EVENT_REMINDER'
);

create type public.report_status as enum ('PENDING', 'REVIEWED', 'RESOLVED', 'DISMISSED');

create type public.report_content_type as enum (
  'FORUM_TOPIC', 'FORUM_REPLY', 'PROJECT', 'COMMENT'
);

-- -------------------------------------------------
-- Table : promotions
-- -------------------------------------------------
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 2 and 100),
  code text not null unique check (char_length(code) between 2 and 20),
  niveau text not null check (char_length(niveau) between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index promotions_code_idx on public.promotions (code);

-- -------------------------------------------------
-- Table : subjects (matières)
-- -------------------------------------------------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 100),
  code text not null check (char_length(code) between 2 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subjects_promotion_idx on public.subjects (promotion_id);
create index subjects_code_idx on public.subjects (code);

-- -------------------------------------------------
-- Table : documents (ressources pédagogiques)
-- -------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  uploader_id uuid not null references auth.users(id) on delete cascade,
  titre text not null check (char_length(titre) between 1 and 200),
  type_document public.document_type not null,
  fichier_nom text not null check (char_length(fichier_nom) between 1 and 255),
  fichier_url text not null,
  taille_octets bigint not null check (taille_octets > 0 and taille_octets <= 10485760),
  statut_validation public.validation_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index documents_subject_idx on public.documents (subject_id);
create index documents_uploader_idx on public.documents (uploader_id);
create index documents_type_idx on public.documents (type_document);
create index documents_statut_idx on public.documents (statut_validation);
create index documents_created_at_idx on public.documents (created_at desc);

-- -------------------------------------------------
-- Table : announcements
-- -------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references auth.users(id) on delete cascade,
  promotion_id uuid references public.promotions(id) on delete set null,
  titre text not null check (char_length(titre) between 1 and 200),
  contenu text not null check (char_length(contenu) between 1 and 5000),
  categorie public.announcement_category not null default 'GENERALE',
  est_epingle boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index announcements_auteur_idx on public.announcements (auteur_id);
create index announcements_promotion_idx on public.announcements (promotion_id);
create index announcements_epingle_idx on public.announcements (est_epingle, created_at desc);
create index announcements_created_at_idx on public.announcements (created_at desc);

-- -------------------------------------------------
-- Table : concerns (préoccupations)
-- -------------------------------------------------
create table public.concerns (
  id uuid primary key default gen_random_uuid(),
  etudiant_id uuid not null references auth.users(id) on delete cascade,
  delegate_id uuid references auth.users(id) on delete set null,
  titre text not null check (char_length(titre) between 1 and 200),
  description text not null check (char_length(description) between 1 and 5000),
  statut public.concern_status not null default 'NEW',
  reference text not null unique check (char_length(reference) between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index concerns_etudiant_idx on public.concerns (etudiant_id);
create index concerns_delegate_idx on public.concerns (delegate_id);
create index concerns_statut_idx on public.concerns (statut);
create index concerns_reference_idx on public.concerns (reference);

-- -------------------------------------------------
-- Table : concern_updates
-- -------------------------------------------------
create table public.concern_updates (
  id uuid primary key default gen_random_uuid(),
  concern_id uuid not null references public.concerns(id) on delete cascade,
  auteur_id uuid not null references auth.users(id) on delete cascade,
  contenu text not null check (char_length(contenu) between 1 and 5000),
  ancien_statut public.concern_status,
  nouveau_statut public.concern_status,
  created_at timestamptz not null default now()
);

create index concern_updates_concern_idx on public.concern_updates (concern_id);
create index concern_updates_created_at_idx on public.concern_updates (created_at);

-- -------------------------------------------------
-- Table : projects (projets étudiants)
-- -------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 200),
  description text not null check (char_length(description) between 1 and 5000),
  categorie text not null check (char_length(categorie) between 1 and 100),
  lien_github text,
  image_url text,
  statut_moderation public.project_moderation_status not null default 'PENDING',
  createur_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_createur_idx on public.projects (createur_id);
create index projects_statut_idx on public.projects (statut_moderation);
create index projects_created_at_idx on public.projects (created_at desc);

-- -------------------------------------------------
-- Table : project_members
-- -------------------------------------------------
create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_projet text not null default 'MEMBRE' check (char_length(role_projet) between 1 and 50),
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index project_members_project_idx on public.project_members (project_id);
create index project_members_user_idx on public.project_members (user_id);

-- -------------------------------------------------
-- Table : events
-- -------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 200),
  description text not null check (char_length(description) between 1 and 5000),
  date_debut timestamptz not null,
  date_fin timestamptz,
  lieu text,
  categorie text not null default 'AUTRE' check (char_length(categorie) between 1 and 100),
  createur_id uuid not null references auth.users(id) on delete cascade,
  inscription_requise boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_date_debut_idx on public.events (date_debut);
create index events_createur_idx on public.events (createur_id);

-- -------------------------------------------------
-- Table : event_registrations
-- -------------------------------------------------
create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index event_registrations_event_idx on public.event_registrations (event_id);
create index event_registrations_user_idx on public.event_registrations (user_id);

-- -------------------------------------------------
-- Table : forum_categories
-- -------------------------------------------------
create table public.forum_categories (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique check (char_length(nom) between 2 and 100),
  description text,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------
-- Table : forum_topics
-- -------------------------------------------------
create table public.forum_topics (
  id uuid primary key default gen_random_uuid(),
  categorie_id uuid not null references public.forum_categories(id) on delete cascade,
  auteur_id uuid not null references auth.users(id) on delete cascade,
  titre text not null check (char_length(titre) between 1 and 200),
  est_verrouille boolean not null default false,
  est_resolu boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index forum_topics_categorie_idx on public.forum_topics (categorie_id);
create index forum_topics_auteur_idx on public.forum_topics (auteur_id);
create index forum_topics_created_at_idx on public.forum_topics (created_at desc);

-- -------------------------------------------------
-- Table : forum_replies
-- -------------------------------------------------
create table public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.forum_topics(id) on delete cascade,
  auteur_id uuid not null references auth.users(id) on delete cascade,
  contenu text not null check (char_length(contenu) between 1 and 5000),
  est_solution boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index forum_replies_topic_idx on public.forum_replies (topic_id);
create index forum_replies_auteur_idx on public.forum_replies (auteur_id);
create index forum_replies_created_at_idx on public.forum_replies (created_at);

-- -------------------------------------------------
-- Table : notifications
-- -------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.notification_type not null,
  titre text not null check (char_length(titre) between 1 and 200),
  contenu text not null check (char_length(contenu) between 1 and 1000),
  lu boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id);
create index notifications_user_lu_idx on public.notifications (user_id, lu);
create index notifications_created_at_idx on public.notifications (created_at desc);

-- -------------------------------------------------
-- Table : reports (signalements)
-- -------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  signaleur_id uuid not null references auth.users(id) on delete cascade,
  contenu_type public.report_content_type not null,
  contenu_id uuid not null,
  raison text not null check (char_length(raison) between 1 and 500),
  statut public.report_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reports_signaleur_idx on public.reports (signaleur_id);
create index reports_statut_idx on public.reports (statut);
create index reports_contenu_idx on public.reports (contenu_type, contenu_id);

-- -------------------------------------------------
-- Row Level Security (RLS)
-- -------------------------------------------------

alter table public.promotions enable row level security;
alter table public.subjects enable row level security;
alter table public.documents enable row level security;
alter table public.announcements enable row level security;
alter table public.concerns enable row level security;
alter table public.concern_updates enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.forum_categories enable row level security;
alter table public.forum_topics enable row level security;
alter table public.forum_replies enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- -------------------------------------------------
-- Permissions de base (grant)
-- -------------------------------------------------
grant select on public.promotions to authenticated;
grant select on public.subjects to authenticated;
grant select on public.documents to authenticated;
grant insert on public.documents to authenticated;
grant update on public.documents to authenticated;
grant delete on public.documents to authenticated;
grant select on public.announcements to authenticated;
grant insert on public.announcements to authenticated;
grant update on public.announcements to authenticated;
grant delete on public.announcements to authenticated;
grant select on public.concerns to authenticated;
grant insert on public.concerns to authenticated;
grant update on public.concerns to authenticated;
grant select on public.concern_updates to authenticated;
grant insert on public.concern_updates to authenticated;
grant select on public.projects to authenticated;
grant insert on public.projects to authenticated;
grant update on public.projects to authenticated;
grant delete on public.projects to authenticated;
grant select on public.project_members to authenticated;
grant insert on public.project_members to authenticated;
grant delete on public.project_members to authenticated;
grant select on public.events to authenticated;
grant insert on public.events to authenticated;
grant update on public.events to authenticated;
grant delete on public.events to authenticated;
grant select on public.event_registrations to authenticated;
grant insert on public.event_registrations to authenticated;
grant delete on public.event_registrations to authenticated;
grant select on public.forum_categories to authenticated;
grant select on public.forum_topics to authenticated;
grant insert on public.forum_topics to authenticated;
grant update on public.forum_topics to authenticated;
grant delete on public.forum_topics to authenticated;
grant select on public.forum_replies to authenticated;
grant insert on public.forum_replies to authenticated;
grant update on public.forum_replies to authenticated;
grant delete on public.forum_replies to authenticated;
grant select on public.notifications to authenticated;
grant update on public.notifications to authenticated;
grant insert on public.reports to authenticated;
grant update on public.reports to authenticated;

-- -------------------------------------------------
-- Politiques RLS : promotions
-- -------------------------------------------------
create policy promotions_select_authenticated
  on public.promotions for select to authenticated
  using (true);

-- -------------------------------------------------
-- Politiques RLS : subjects
-- -------------------------------------------------
create policy subjects_select_authenticated
  on public.subjects for select to authenticated
  using (true);

-- -------------------------------------------------
-- Politiques RLS : documents
-- -------------------------------------------------
create policy documents_select_authenticated
  on public.documents for select to authenticated
  using (statut_validation = 'VALIDATED');

create policy documents_insert_owner
  on public.documents for insert to authenticated
  with check (uploader_id = (select auth.uid()));

create policy documents_update_owner_or_admin
  on public.documents for update to authenticated
  using (
    uploader_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  )
  with check (
    uploader_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

create policy documents_delete_owner_or_admin
  on public.documents for delete to authenticated
  using (
    uploader_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : announcements
-- -------------------------------------------------
create policy announcements_select_authenticated
  on public.announcements for select to authenticated
  using (true);

create policy announcements_insert_authorized
  on public.announcements for insert to authenticated
  with check (
    auteur_id = (select auth.uid())
    and (
      (select public.has_role('ADMIN'))
      or (select public.has_role('TEACHER'))
      or (select public.has_role('DELEGATE'))
    )
  );

create policy announcements_update_owner_or_admin
  on public.announcements for update to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  )
  with check (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

create policy announcements_delete_owner_or_admin
  on public.announcements for delete to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : concerns
-- -------------------------------------------------
create policy concerns_select_owner_or_authorized
  on public.concerns for select to authenticated
  using (
    etudiant_id = (select auth.uid())
    or delegate_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy concerns_insert_owner
  on public.concerns for insert to authenticated
  with check (etudiant_id = (select auth.uid()));

create policy concerns_update_owner_or_delegate_or_admin
  on public.concerns for update to authenticated
  using (
    etudiant_id = (select auth.uid())
    or delegate_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  )
  with check (
    etudiant_id = (select auth.uid())
    or delegate_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : concern_updates
-- -------------------------------------------------
create policy concern_updates_select_owner_or_concern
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
          or (select public.has_role('MODERATOR'))
        )
    )
  );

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
          or (select public.has_role('MODERATOR'))
        )
    )
  );

-- -------------------------------------------------
-- Politiques RLS : projects
-- -------------------------------------------------
create policy projects_select_public_or_owner_or_admin
  on public.projects for select to authenticated
  using (
    statut_moderation = 'APPROVED'
    or createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy projects_insert_owner
  on public.projects for insert to authenticated
  with check (createur_id = (select auth.uid()));

create policy projects_update_owner_or_admin
  on public.projects for update to authenticated
  using (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  )
  with check (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy projects_delete_owner_or_admin
  on public.projects for delete to authenticated
  using (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : project_members
-- -------------------------------------------------
create policy project_members_select_owner_or_project
  on public.project_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.projects p
      where p.id = project_members.project_id
        and (
          p.createur_id = (select auth.uid())
          or (select public.has_role('ADMIN'))
        )
    )
  );

create policy project_members_insert_owner_or_admin
  on public.project_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

create policy project_members_delete_owner_or_admin
  on public.project_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : events
-- -------------------------------------------------
create policy events_select_authenticated
  on public.events for select to authenticated
  using (true);

create policy events_insert_authenticated
  on public.events for insert to authenticated
  with check (createur_id = (select auth.uid()));

create policy events_update_owner_or_admin
  on public.events for update to authenticated
  using (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('TEACHER'))
  )
  with check (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('TEACHER'))
  );

create policy events_delete_owner_or_admin
  on public.events for delete to authenticated
  using (
    createur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
  );

-- -------------------------------------------------
-- Politiques RLS : event_registrations
-- -------------------------------------------------
create policy event_registrations_select_owner_or_event
  on public.event_registrations for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.events e
      where e.id = event_registrations.event_id
        and (e.createur_id = (select auth.uid()) or (select public.has_role('ADMIN')))
    )
  );

create policy event_registrations_insert_owner
  on public.event_registrations for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy event_registrations_delete_owner
  on public.event_registrations for delete to authenticated
  using (user_id = (select auth.uid()));

-- -------------------------------------------------
-- Politiques RLS : forum_categories
-- -------------------------------------------------
create policy forum_categories_select_authenticated
  on public.forum_categories for select to authenticated
  using (true);

-- -------------------------------------------------
-- Politiques RLS : forum_topics
-- -------------------------------------------------
create policy forum_topics_select_authenticated
  on public.forum_topics for select to authenticated
  using (true);

create policy forum_topics_insert_authenticated
  on public.forum_topics for insert to authenticated
  with check (auteur_id = (select auth.uid()));

create policy forum_topics_update_owner_or_admin_or_mod
  on public.forum_topics for update to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  )
  with check (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy forum_topics_delete_owner_or_admin_or_mod
  on public.forum_topics for delete to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

-- -------------------------------------------------
-- Politiques RLS : forum_replies
-- -------------------------------------------------
create policy forum_replies_select_authenticated
  on public.forum_replies for select to authenticated
  using (true);

create policy forum_replies_insert_authenticated
  on public.forum_replies for insert to authenticated
  with check (auteur_id = (select auth.uid()));

create policy forum_replies_update_owner_or_admin_or_mod
  on public.forum_replies for update to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  )
  with check (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy forum_replies_delete_owner_or_admin_or_mod
  on public.forum_replies for delete to authenticated
  using (
    auteur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

-- -------------------------------------------------
-- Politiques RLS : notifications
-- -------------------------------------------------
create policy notifications_select_owner
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_update_owner
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- -------------------------------------------------
-- Politiques RLS : reports
-- -------------------------------------------------
create policy reports_select_owner_or_admin_or_mod
  on public.reports for select to authenticated
  using (
    signaleur_id = (select auth.uid())
    or (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

create policy reports_insert_authenticated
  on public.reports for insert to authenticated
  with check (signaleur_id = (select auth.uid()));

create policy reports_update_admin_or_mod
  on public.reports for update to authenticated
  using (
    (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  )
  with check (
    (select public.has_role('ADMIN'))
    or (select public.has_role('MODERATOR'))
  );

-- -------------------------------------------------
-- Fonctions utilitaires et triggers
-- -------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

create trigger concerns_set_updated_at
  before update on public.concerns
  for each row execute function public.set_updated_at();

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

create trigger forum_topics_set_updated_at
  before update on public.forum_topics
  for each row execute function public.set_updated_at();

create trigger forum_replies_set_updated_at
  before update on public.forum_replies
  for each row execute function public.set_updated_at();

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

revoke all on function public.set_updated_at() from public, anon, authenticated, service_role;
