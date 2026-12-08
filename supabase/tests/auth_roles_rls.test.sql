begin;

select plan(10);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'student-one@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Student One', 'role', 'ADMIN'), now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'student-two@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Student Two'), now(), now()),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'admin@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Admin User'), now(), now());

update public.user_roles set role = 'ADMIN'
where user_id = '20000000-0000-4000-8000-000000000003';

select is(
  (select role::text from public.user_roles where user_id = '20000000-0000-4000-8000-000000000001'),
  'STUDENT',
  'signup metadata cannot assign an admin role'
);
select ok(
  not ((select raw_user_meta_data from auth.users where id = '20000000-0000-4000-8000-000000000001') ? 'role'),
  'client supplied role metadata is removed'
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
