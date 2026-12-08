-- Public signup is open; Supabase Auth still requires email confirmation.
drop trigger if exists classhub_auth_invite_required on auth.users;
drop function if exists public.enforce_registration_invite();
drop function if exists public.create_registration_invite(text, text, uuid, timestamptz);

-- Keep legacy invite records available to administrators for cleanup, while
-- preventing client supplied metadata from ever looking like a role assignment.
create function public.sanitize_auth_user_metadata()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb)
    - 'role'
    - 'app_role'
    - 'registration_token';
  return new;
end;
$$;

revoke all on function public.sanitize_auth_user_metadata() from public, anon, authenticated, service_role;

create trigger classhub_auth_metadata_sanitized
before insert or update of raw_user_meta_data on auth.users
for each row execute function public.sanitize_auth_user_metadata();
