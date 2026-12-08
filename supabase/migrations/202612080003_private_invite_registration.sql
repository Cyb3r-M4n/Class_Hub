-- Private invitations: only a matching, unused, unexpired, email-bound token
-- can create an Auth user. Public Auth signup is disabled in config.toml.
create or replace function public.create_registration_invite(
  p_email text,
  p_token_hash text,
  p_created_by uuid,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite_id uuid;
begin
  if (select auth.role()) is distinct from 'service_role' then
    raise exception using errcode = '42501', message = 'Service role required.';
  end if;

  if p_email is not null and exists (
    select 1 from auth.users as existing_user
     where lower(existing_user.email) = lower(btrim(p_email))
  ) then
    raise exception using errcode = '22023', message = 'An account already exists for this email.';
  end if;

  if p_email is null
     or p_email <> lower(btrim(p_email))
     or char_length(p_email) > 254
     or p_token_hash is null
     or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_expires_at is null
     or p_expires_at <= now()
     or p_expires_at > now() + interval '7 days' + interval '1 minute'
     or not exists (
       select 1
         from public.user_roles as assigned_role
         join public.profiles as profile on profile.id = assigned_role.user_id
        where assigned_role.user_id = p_created_by
          and assigned_role.role = 'ADMIN'
          and profile.status = 'ACTIVE'
     ) then
    raise exception using errcode = '22023', message = 'Invalid invitation request or account already exists.';
  end if;

  insert into public.registration_invites (email, token_hash, created_by, expires_at)
  values (p_email, p_token_hash, p_created_by, p_expires_at)
  returning id into invite_id;

  insert into public.audit_logs (actor_id, action, details)
  values (p_created_by, 'REGISTRATION_INVITE_CREATED', jsonb_build_object('invite_id', invite_id));

  return invite_id;
end;
$$;

revoke all on function public.create_registration_invite(text, text, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.create_registration_invite(text, text, uuid, timestamptz) to service_role;

create or replace function public.enforce_registration_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  supplied_hash text;
  invite_id uuid;
begin
  supplied_hash := new.raw_user_meta_data ->> 'registration_token_hash';

  if new.email is null or supplied_hash is null or supplied_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = 'P0001', message = 'A valid ClassHub invitation is required.';
  end if;

  select invitation.id
    into invite_id
    from public.registration_invites as invitation
   where invitation.email = lower(new.email)
     and invitation.token_hash = supplied_hash
     and invitation.consumed_at is null
     and invitation.expires_at > now()
   for update;

  if invite_id is null then
    raise exception using errcode = 'P0001', message = 'A valid ClassHub invitation is required.';
  end if;

  update public.registration_invites
     set consumed_at = now()
   where id = invite_id;

  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb)
    - 'registration_token_hash'
    - 'role'
    - 'app_role';
  return new;
end;
$$;

revoke all on function public.enforce_registration_invite() from public, anon, authenticated, service_role;

drop trigger if exists classhub_auth_invite_required on auth.users;
create trigger classhub_auth_invite_required
before insert on auth.users
for each row execute function public.enforce_registration_invite();
