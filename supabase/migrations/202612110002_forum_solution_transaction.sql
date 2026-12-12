begin;

create or replace function public.mark_forum_reply_solution(
  p_topic_id uuid,
  p_reply_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_topic public.forum_topics%rowtype;
begin
  select *
    into current_topic
    from public.forum_topics
   where id = p_topic_id;

  if current_topic.id is null then
    raise exception using errcode = 'P0002', message = 'Forum topic not found.';
  end if;

  if current_topic.auteur_id is distinct from (select auth.uid())
     and not public.has_role('MODERATOR'::public.app_role) then
    raise exception using errcode = '42501', message = 'Only the topic author or a moderator can mark a solution.';
  end if;

  if not exists (
    select 1
      from public.forum_replies
     where id = p_reply_id
       and topic_id = p_topic_id
  ) then
    raise exception using errcode = 'P0002', message = 'Forum reply not found.';
  end if;

  update public.forum_replies
     set est_solution = false
   where topic_id = p_topic_id;

  update public.forum_replies
     set est_solution = true
   where id = p_reply_id
     and topic_id = p_topic_id;

  update public.forum_topics
     set est_resolu = true
   where id = p_topic_id;
end;
$$;

revoke all on function public.mark_forum_reply_solution(uuid, uuid) from public, anon;
grant execute on function public.mark_forum_reply_solution(uuid, uuid) to authenticated;

commit;
