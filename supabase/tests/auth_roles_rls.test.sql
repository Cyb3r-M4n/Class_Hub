begin;

select plan(12);

insert into public.registration_invites (email, token_hash, expires_at)
values
  ('student-one@example.test', encode(extensions.digest(repeat('1', 64), 'sha256'), 'hex'), now() + interval '1 day'),
  ('student-two@example.test', encode(extensions.digest(repeat('2', 64), 'sha256'), 'hex'), now() + interval '1 day'),
  ('admin@example.test', encode(extensions.digest(repeat('3', 64), 'sha256'), 'hex'), now() + interval '1 day');

select throws_ok(
  $$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('20000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'uninvited@example.test', '{"display_name":"Uninvited"}') $$,
  'P0001', 'A valid ClassHub invitation is required.',
  'database rejects signup without an invitation'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'student-one@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('registration_token', repeat('1', 64), 'display_name', 'Student One', 'role', 'ADMIN'), now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'student-two@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('registration_token', repeat('2', 64), 'display_name', 'Student Two'), now(), now()),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'admin@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('registration_token', repeat('3', 64), 'display_name', 'Admin User'), now(), now());

update public.user_roles set role = 'ADMIN'
where user_id = '20000000-0000-4000-8000-000000000003';

select is(
  (select role::text from public.user_roles where user_id = '20000000-0000-4000-8000-000000000001'),
  'STUDENT',
  'signup metadata cannot assign an admin role'
);
select ok(
  not ((select raw_user_meta_data from auth.users where id = '20000000-0000-4000-8000-000000000001') ? 'registration_token'),
  'registration token is removed from stored auth metadata'
);
select is(
  (select consumed_at is not null from public.registration_invites where email = 'student-one@example.test'),
  true,
  'invite is consumed when the auth user is created'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is((select count(*)::int from public.profiles), 1, 'student can read only their profile');
select is((select count(*)::int from public.user_roles), 1, 'student can read only their role');
select throws_ok(
  $$ insert into public.user_roles (user_id, role) values ('20000000-0000-4000-8000-000000000001', 'ADMIN') $$,
  '42501', null,
  'student cannot assign a privileged role'
);
select throws_ok(
  $$ update public.user_roles set role = 'ADMIN' where user_id = '20000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'student cannot update their role'
);
select throws_ok(
  $$ select * from public.registration_invites $$,
  '42501', null,
  'authenticated users cannot read invitation records'
);
select lives_ok(
  $$ update public.profiles set display_name = 'Updated Name' where id = '20000000-0000-4000-8000-000000000001' $$,
  'student may update their own display name'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is((select count(*)::int from public.profiles), 3, 'admin can read all profiles');
select is((select count(*)::int from public.user_roles), 3, 'admin can read all role assignments');

reset role;
select * from finish();
rollback;
