begin;

create table public.timetable (
  id smallint primary key default 1 check (id = 1),
  image_path text not null check (
    image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
  ),
  updated_by uuid not null references auth.users (id) on delete restrict,
  updated_at timestamptz not null default now()
);

alter table public.timetable enable row level security;
revoke all on table public.timetable from anon, authenticated;
grant select on table public.timetable to authenticated;
grant select, insert, update, delete on table public.timetable to service_role;

create policy timetable_select_authenticated
  on public.timetable for select to authenticated
  using (true);

create trigger timetable_set_updated_at
  before update on public.timetable
  for each row execute function public.set_updated_at();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'timetables',
  'timetables',
  false,
  15728640,
  array['image/jpeg', 'image/png']::text[]
)
on conflict (id) do update
  set name = excluded.name,
      public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

commit;
