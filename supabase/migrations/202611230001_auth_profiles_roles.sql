create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum (
  'STUDENT',
  'DELEGATE',
  'MODERATOR',
  'TEACHER',
  'ADMIN'
);

create type public.account_status as enum ('ACTIVE', 'SUSPENDED');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  status public.account_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'STUDENT',
  assigned_by uuid references auth.users (id) on delete set null,
  assigned_at timestamptz not null default now()
);

create table public.registration_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and char_length(email) <= 254),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  check (expires_at > created_at),
  check (consumed_at is null or consumed_at >= created_at)
);

create index registration_invites_email_idx on public.registration_invites (email);
create index user_roles_role_idx on public.user_roles (role);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  action text not null check (action ~ '^[A-Z][A-Z0-9_]{2,63}$'),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_target_user_idx on public.audit_logs (target_user_id, created_at desc);

grant select on public.user_roles to service_role;
grant insert on public.registration_invites, public.audit_logs to service_role;
grant usage, select on sequence public.audit_logs_id_seq to service_role;

create function public.create_registration_invite(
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

  if p_email is null
     or p_email <> lower(btrim(p_email))
     or char_length(p_email) > 254
     or p_token_hash is null
     or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_expires_at is null
     or p_expires_at <= now()
     or p_expires_at > now() + interval '7 days'
     or not exists (
       select 1
         from public.user_roles as assigned_role
         join public.profiles as profile on profile.id = assigned_role.user_id
        where assigned_role.user_id = p_created_by
          and assigned_role.role = 'ADMIN'
          and profile.status = 'ACTIVE'
     ) then
    raise exception using errcode = '22023', message = 'Invalid invitation request.';
  end if;

  insert into public.registration_invites (email, token_hash, created_by, expires_at)
  values (p_email, p_token_hash, p_created_by, p_expires_at)
  returning id into invite_id;

  insert into public.audit_logs (actor_id, action, details)
  values (
    p_created_by,
    'REGISTRATION_INVITE_CREATED',
    jsonb_build_object('invite_id', invite_id)
  );

  return invite_id;
end;
$$;

revoke all on function public.create_registration_invite(text, text, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.create_registration_invite(text, text, uuid, timestamptz) to service_role;

create function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    join public.profiles on profiles.id = user_roles.user_id
    where user_id = (select auth.uid())
      and role = required_role
      and profiles.status = 'ACTIVE'
  );
$$;

revoke all on function public.has_role(public.app_role) from public;
grant execute on function public.has_role(public.app_role) to authenticated;

create function public.enforce_registration_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  supplied_token text;
  invite_id uuid;
begin
  supplied_token := new.raw_user_meta_data ->> 'registration_token';

  if new.email is null
     or supplied_token is null
     or supplied_token !~ '^[a-f0-9]{64}$' then
    raise exception using
      errcode = 'P0001',
      message = 'A valid ClassHub invitation is required.';
  end if;

  select invitation.id
    into invite_id
    from public.registration_invites as invitation
   where invitation.email = lower(new.email)
     and invitation.token_hash = encode(
       extensions.digest(convert_to(supplied_token, 'UTF8'), 'sha256'),
       'hex'
     )
     and invitation.consumed_at is null
     and invitation.expires_at > now()
   for update;

  if invite_id is null then
    raise exception using
      errcode = 'P0001',
      message = 'A valid ClassHub invitation is required.';
  end if;

  update public.registration_invites
     set consumed_at = now()
   where id = invite_id;

  -- Never retain the bearer token or a client-selected role in auth metadata.
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb)
    - 'registration_token'
    - 'role'
    - 'app_role';

  return new;
end;
$$;

create function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_display_name text;
begin
  new_display_name := nullif(btrim(new.raw_user_meta_data ->> 'display_name'), '');

  if new_display_name is null or char_length(new_display_name) > 80 then
    raise exception using
      errcode = 'P0001',
      message = 'A display name between 1 and 80 characters is required.';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, new_display_name);

  -- The database assigns STUDENT unconditionally; signup metadata is never used.
  insert into public.user_roles (user_id, role)
  values (new.id, 'STUDENT');

  insert into public.audit_logs (target_user_id, action)
  values (new.id, 'ACCOUNT_CREATED');

  return new;
end;
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.enforce_registration_invite() from public, anon, authenticated, service_role;
revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated, service_role;
revoke all on function public.set_updated_at() from public, anon, authenticated, service_role;

create trigger classhub_auth_invite_required
before insert on auth.users
for each row execute function public.enforce_registration_invite();

create trigger classhub_auth_profile_created
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.registration_invites enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.profiles, public.user_roles,
  public.registration_invites, public.audit_logs from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.audit_logs to authenticated;

create policy profiles_read_self_or_admin
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role('ADMIN')));

create policy profiles_update_self_or_admin
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role('ADMIN')))
  with check (id = (select auth.uid()) or (select public.has_role('ADMIN')));

create policy user_roles_read_self_or_admin
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('ADMIN')));

create policy audit_logs_read_admin
  on public.audit_logs for select to authenticated
  using ((select public.has_role('ADMIN')));
