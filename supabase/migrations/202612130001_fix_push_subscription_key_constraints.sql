begin;

alter table public.push_subscriptions
  drop constraint if exists push_subscriptions_p256dh_check,
  drop constraint if exists push_subscriptions_auth_check;

alter table public.push_subscriptions
  add constraint push_subscriptions_p256dh_check
    check (
      char_length(p256dh) between 16 and 256
      and p256dh ~ '^[A-Za-z0-9_-]+$'
    ),
  add constraint push_subscriptions_auth_check
    check (
      char_length(auth) between 16 and 256
      and auth ~ '^[A-Za-z0-9_-]+$'
    );

commit;
