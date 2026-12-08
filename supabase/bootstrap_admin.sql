-- Execute in Supabase SQL Editor as the project owner, after the invited account
-- has confirmed its email. Replace the placeholder before running this block.
do $$
declare
  admin_email text := 'replace-with-admin-email@example.invalid';
  admin_user_id uuid;
begin
  if admin_email = 'replace-with-admin-email@example.invalid'
     or admin_email <> lower(admin_email) then
    raise exception 'Set admin_email to the exact lowercase email of the first admin.';
  end if;

  select users.id into strict admin_user_id
    from auth.users as users
    join public.profiles as profile on profile.id = users.id
   where users.email = admin_email
     and users.email_confirmed_at is not null
     and profile.status = 'ACTIVE';

  insert into public.user_roles (user_id, role, assigned_by)
  values (admin_user_id, 'ADMIN', null)
  on conflict (user_id) do update
    set role = excluded.role,
        assigned_by = null,
        assigned_at = now();

  insert into public.audit_logs (actor_id, target_user_id, action, details)
  values (
    null,
    admin_user_id,
    'INITIAL_ADMIN_BOOTSTRAPPED',
    jsonb_build_object('method', 'supabase_sql_editor')
  );
end;
$$;
