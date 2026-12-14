begin;

drop policy if exists timetable_image_select_authenticated on storage.objects;
create policy timetable_image_select_authenticated
  on storage.objects for select to authenticated
  using (bucket_id = 'timetables');

commit;
