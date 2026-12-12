begin;

grant insert on table public.audit_logs to authenticated;

drop policy if exists audit_logs_insert_self on public.audit_logs;
create policy audit_logs_insert_self
  on public.audit_logs for insert to authenticated
  with check (
    actor_id = (select auth.uid())
    and action ~ '^[A-Z][A-Z0-9_]{2,63}$'
  );

commit;
