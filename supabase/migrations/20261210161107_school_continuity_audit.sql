begin;
create or replace function pedagogy.continuity_audit(b jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  school uuid:=nullif(b->>'school_id','')::uuid;
  page_offset integer:=greatest(0,least(10000,coalesce((b->>'offset')::integer,0)));
  items jsonb;
begin
  if auth.uid() is null or not pedagogy.session_ok() or not coalesce(pedagogy.is_admin(school),false) then
    raise exception 'Auditoria institucional indisponível.' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into items from (
    select a.id,a.action,a.created_at,coalesce(p.display_name,'Equipe autorizada') as professional
    from public.edu_audit_logs a left join public.edu_profiles p on p.id=a.actor_id
    where a.school_id=school and a.action in (
      'continuity_register','continuity_revision','approve','reject','teacher_assignments','teacher_access',
      'student_membership','claim','assign','status','configure_class','configure_subject','configure_school'
    )
      and (a.action not in ('claim','assign','status') or exists(
        select 1 from public.edu_support_requests r
        where r.id=a.resource_id and r.school_id=school
          and (r.difficulty<>'sensitive' or pedagogy.is_admin(school,true))
      ))
    order by a.created_at desc,a.id limit 26 offset page_offset
  ) x;
  return jsonb_build_object('items',items-25,'hasMore',jsonb_array_length(items)>25);
end
$$;
revoke all on function pedagogy.continuity_audit(jsonb) from public,anon,authenticated;
grant execute on function pedagogy.continuity_audit(jsonb) to authenticated;
create or replace function public.pedagogy_action(p_op text,p_body jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$
  select case
    when p_op='continuity_audit' then pedagogy.continuity_audit(p_body)
    when left(p_op,11)='continuity_' then pedagogy.continuity(p_op,p_body)
    else pedagogy.teacher_action(p_op,p_body)
  end
$$;
revoke all on function public.pedagogy_action(text,jsonb) from public,anon;
grant execute on function public.pedagogy_action(text,jsonb) to authenticated;
-- Direct reads of the inherited audit table also require an active Auth session.
drop policy if exists edu_audit_read on public.edu_audit_logs;
create policy edu_audit_read on public.edu_audit_logs for select to authenticated
using ((select pedagogy.session_ok()) and pedagogy.is_admin(school_id));
commit;
