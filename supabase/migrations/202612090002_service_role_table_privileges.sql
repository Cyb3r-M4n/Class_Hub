begin;

-- The server-only secret/service_role key bypasses RLS, but still needs SQL
-- table grants. Keep these privileges scoped to the ClassHub tables used by
-- the admin console and deletion workflows.
grant select, insert, update, delete on table
  public.profiles,
  public.user_roles,
  public.promotions,
  public.subjects,
  public.documents,
  public.announcements,
  public.concerns,
  public.concern_updates,
  public.projects,
  public.project_members,
  public.events,
  public.event_registrations,
  public.forum_categories,
  public.forum_topics,
  public.forum_replies,
  public.notifications,
  public.reports,
  public.registration_invites,
  public.audit_logs
to service_role;

commit;
