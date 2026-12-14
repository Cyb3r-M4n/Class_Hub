begin;

select plan(25);

insert into public.promotions (id, nom, code, niveau)
values ('30000000-0000-4000-8000-000000000001', 'Test Promotion', 'TESTPROMO', 'L1');

insert into public.registration_invites (email, token_hash, created_at, expires_at)
values
  ('student-one@example.test', repeat('1', 64), now(), now() + interval '7 days'),
  ('student-two@example.test', repeat('2', 64), now(), now() + interval '7 days'),
  ('admin@example.test', repeat('3', 64), now(), now() + interval '7 days'),
  ('expired@example.test', repeat('4', 64), now() - interval '2 days', now() - interval '1 minute');

select throws_ok(
  $$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('20000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'uninvited@example.test', '{"display_name":"No Invite"}') $$,
  'P0001', 'A valid ClassHub invitation is required.',
  'database rejects account creation without an invitation'
);
select throws_ok(
  $$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('20000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'wrong-email@example.test', '{"display_name":"Wrong Email","registration_token_hash":"1111111111111111111111111111111111111111111111111111111111111111"}') $$,
  'P0001', 'A valid ClassHub invitation is required.',
  'invitation is bound to its target email'
);
select throws_ok(
  $$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('20000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'expired@example.test', '{"display_name":"Expired","registration_token_hash":"4444444444444444444444444444444444444444444444444444444444444444"}') $$,
  'P0001', 'A valid ClassHub invitation is required.',
  'expired invitations are rejected'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'student-one@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Student One', 'role', 'ADMIN', 'registration_token_hash', repeat('1', 64)), now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'student-two@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Student Two', 'registration_token_hash', repeat('2', 64)), now(), now()),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'admin@example.test', '', now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', 'Admin User', 'registration_token_hash', repeat('3', 64)), now(), now());

select is(
  (select public from storage.buckets where id = 'timetables'),
  false,
  'timetable images are stored in a private bucket'
);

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
select ok(
  not ((select raw_user_meta_data from auth.users where id = '20000000-0000-4000-8000-000000000001') ? 'registration_token_hash'),
  'invitation hash is removed from auth metadata after use'
);
select is(
  (select consumed_at is not null from public.registration_invites where email = 'student-one@example.test'),
  true,
  'invitation is consumed when the auth user is created'
);
select throws_ok(
  $$ insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('20000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'student-one@example.test', '{"display_name":"Second Use","registration_token_hash":"1111111111111111111111111111111111111111111111111111111111111111"}') $$,
  'P0001', 'A valid ClassHub invitation is required.',
  'used invitation cannot create a second account'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is((select count(*)::int from public.profiles), 1, 'student can read only their profile');
select is((select count(*)::int from public.user_roles), 1, 'student can read only their role');
select is((select count(*)::int from public.timetable), 0, 'authenticated students can read timetable metadata');
select throws_ok(
  $$ insert into public.timetable (id, image_path, updated_by) values (1, '20000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000002.jpg', '20000000-0000-4000-8000-000000000001') $$,
  '42501', null,
  'authenticated students cannot replace timetable metadata directly'
);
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
select throws_ok(
  $$ insert into public.subjects (promotion_id, nom, code) values ('30000000-0000-4000-8000-000000000001', 'Mathématiques', 'MATH101') $$,
  '42501', null,
  'student cannot create a subject'
);
select throws_ok(
  $$ insert into public.promotions (nom, code, niveau) values ('Student Promotion', 'STUDENTPROMO', 'L1') $$,
  '42501', null,
  'student cannot create a promotion'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is((select count(*)::int from public.profiles), 3, 'admin can read all profiles');
select is((select count(*)::int from public.user_roles), 3, 'admin can read all role assignments');
select lives_ok(
  $$ insert into public.subjects (promotion_id, nom, code) values ('30000000-0000-4000-8000-000000000001', 'Mathématiques', 'MATH101') $$,
  'admin can create a subject for a promotion'
);
select lives_ok(
  $$ insert into public.promotions (nom, code, niveau) values ('Admin Promotion', 'ADMINPROMO', 'L2') $$,
  'admin can create a promotion'
);

reset role;
set local role service_role;
select set_config('request.jwt.claim.role', 'service_role', true);
select lives_ok(
  $$ select id from public.profiles $$,
  'server admin key has table grants in addition to bypassing RLS'
);
select lives_ok(
  $$ insert into public.timetable (id, image_path, updated_by) values (1, '20000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000002.jpg', '20000000-0000-4000-8000-000000000003') $$,
  'server admin key can save timetable metadata'
);

reset role;
select * from finish();
rollback;
