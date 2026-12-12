begin;

alter table public.notifications
  add column href text not null default '/notifications'
  check (
    href ~ '^/[A-Za-z0-9/_?&=%.#-]*$'
    and href not like '//%'
  );

revoke update on table public.notifications from authenticated;
grant update (lu) on table public.notifications to authenticated;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 2048),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{16,256}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,256}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

revoke all on table public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions to service_role;

commit;
