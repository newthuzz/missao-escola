begin;

-- An intervention belongs to an existing support conversation and its scope.
alter table public.edu_support_requests
  add column if not exists continuity_origin text not null default 'student'
    check (continuity_origin in ('student','teacher','institution','platform')),
  add column if not exists continuity_signal text
    check (continuity_signal in ('learning','attendance','recovery','work','materials','transport','connection','waiting','routine','digital')),
  add column if not exists official_absences integer check (official_absences between 1 and 400),
  add column if not exists attendance_from date,
  add column if not exists attendance_until date;

create table if not exists public.edu_intervention_revisions (
  request_id uuid not null references public.edu_support_requests on delete cascade,
  revision integer not null check (revision > 0),
  operation_id uuid not null,
  author_id uuid references auth.users on delete set null,
  responsible_id uuid references auth.users on delete set null,
  status text not null check (status in ('regular','attention','priority','active','completed')),
  reason text not null check (length(reason) between 3 and 500),
  objective text not null check (length(objective) between 3 and 500),
  actions text not null check (length(actions) between 3 and 2000),
  resources text not null default '' check (length(resources) <= 800),
  progress text not null default '' check (length(progress) <= 1200),
  outcome text not null default '' check (length(outcome) <= 1200),
  review_on date,
  target_on date,
  created_at timestamptz not null default now(),
  primary key (request_id, revision),
  unique (request_id, operation_id),
  check (status <> 'completed' or length(outcome) >= 3),
  check (status = 'completed' or review_on is not null)
);
alter table public.edu_intervention_revisions enable row level security;
revoke all on public.edu_intervention_revisions from public,anon,authenticated;
create index if not exists edu_intervention_author on public.edu_intervention_revisions(author_id);
create index if not exists edu_intervention_responsible on public.edu_intervention_revisions(responsible_id);
create index if not exists edu_support_continuity_scope on public.edu_support_requests(school_id,class_id,created_at desc,id);
create index if not exists edu_active_membership_class on public.edu_memberships(class_id,student_id) where active;

alter table public.edu_notifications drop constraint if exists edu_notifications_kind_check;
alter table public.edu_notifications add constraint edu_notifications_kind_check
  check(kind in ('application','review','request','message','status','plan','resource','plan_review'));
alter table public.edu_notifications add column if not exists plan_revision integer;
create unique index if not exists edu_plan_review_once on public.edu_notifications(user_id,request_id,plan_revision)
  where kind='plan_review';

create or replace function pedagogy.continuity_scope(s uuid,c uuid,sub uuid,mode text) returns boolean
language sql stable security invoker set search_path='' as $$
  select case when mode='admin' then pedagogy.is_admin(s)
    when mode='teacher' then
      (pedagogy.is_workspace_owner() and pedagogy.is_admin(s))
      or exists (
        select 1 from public.edu_teacher_assignments a
        where a.school_id=s and a.class_id=c and (sub is null or a.subject_id=sub)
          and a.teacher_id=(select auth.uid()) and pedagogy.is_teacher(s,c,a.subject_id)
      )
    else false end
$$;

create or replace function pedagogy.continuity(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  mode text:=coalesce(b->>'workspace','student');
  rid uuid:=nullif(b->>'id','')::uuid;
  sid uuid:=nullif(b->>'school_id','')::uuid;
  cid uuid:=nullif(b->>'class_id','')::uuid;
  sub uuid:=nullif(b->>'subject_id','')::uuid;
  student uuid:=nullif(b->>'student_id','')::uuid;
  op_uuid uuid:=nullif(b->>'operation_id','')::uuid;
  page_offset integer:=greatest(0,least(10000,coalesce((b->>'offset')::integer,0)));
  since_date date:=nullif(b->>'since','')::date;
  until_date date:=nullif(b->>'until','')::date;
  signal text:=nullif(b->>'signal','');
  origin text;
  absences integer;
  attendance_start date;
  attendance_end date;
  classification text:=b->>'status';
  request_row public.edu_support_requests;
  latest public.edu_intervention_revisions;
  previous_revision integer;
  editable boolean;
  items jsonb;
  metrics jsonb;
  result jsonb;
begin
  if actor is null or not pedagogy.session_ok() then
    raise exception 'Entre em uma conta com e-mail confirmado.' using errcode='42501';
  end if;

  if op='continuity_request' then
    if signal is not null and signal not in ('learning','recovery','work','materials','transport','connection','routine') then
      raise exception 'Escolha um assunto para seu pedido.';
    end if;
    result:=pedagogy.teacher_action('create_request',b);
    if signal is not null then
      update public.edu_support_requests set continuity_signal=signal
        where id=(result->>'id')::uuid and student_id=actor and continuity_origin='student' and continuity_signal is null;
      if not exists(select 1 from public.edu_support_requests where id=(result->>'id')::uuid and continuity_signal=signal) then
        raise exception 'Este pedido já foi enviado com outro assunto.';
      end if;
    end if;
    return result;
  end if;

  if op='continuity_dashboard' then
    if not exists (
      select 1 from public.edu_classes c join public.edu_schools s on s.id=c.school_id and s.active
      where c.active and (sid is null or c.school_id=sid) and (cid is null or c.id=cid)
        and pedagogy.continuity_scope(c.school_id,c.id,null,mode)
    ) then return jsonb_build_object('items','[]'::jsonb,'metrics','{}'::jsonb,'trend','[]'::jsonb,'hasMore',false); end if;

    if mode='teacher' then
      insert into public.edu_notifications(user_id,kind,request_id,plan_revision)
      select actor,'plan_review',r.id,p.revision
      from public.edu_support_requests r
      cross join lateral (select revision,review_on,status from public.edu_intervention_revisions where request_id=r.id order by revision desc limit 1) p
      where r.assigned_to=actor and r.difficulty<>'sensitive'
        and p.status<>'completed' and p.review_on<=current_date
        and pedagogy.continuity_scope(r.school_id,r.class_id,r.subject_id,mode)
        and exists(select 1 from public.edu_memberships m where m.student_id=r.student_id and m.class_id=r.class_id and m.active)
        and not exists(select 1 from public.edu_notifications n where n.user_id=actor and n.request_id=r.id and n.plan_revision=p.revision and n.kind='plan_review')
      limit 25
      on conflict do nothing;
    end if;

    with scoped as materialized (
      select r.id,r.status,r.created_at,r.updated_at,
        p.status as plan_status,p.review_on
      from public.edu_support_requests r
      left join lateral (select status,review_on from public.edu_intervention_revisions where request_id=r.id order by revision desc limit 1) p on true
      where (sid is null or r.school_id=sid) and (cid is null or r.class_id=cid)
        and (since_date is null or r.created_at>=since_date) and (until_date is null or r.created_at<until_date+1)
        and r.difficulty<>'sensitive' and pedagogy.continuity_scope(r.school_id,r.class_id,r.subject_id,mode)
        and (mode='admin' or ((r.assigned_to is null or r.assigned_to=actor)
          and exists(select 1 from public.edu_memberships m where m.student_id=r.student_id and m.class_id=r.class_id and m.active)))
        and (signal is null or coalesce(r.continuity_signal,
          case when r.difficulty='organization' then 'routine' else 'learning' end)=signal or (signal='waiting' and r.status='open'))
        and (classification is null or classification='' or coalesce(p.status,case when r.status='closed' then 'completed' when r.status='open' then 'waiting' else 'regular' end)=classification)
    )
    select
      (select jsonb_build_object('pending',count(*) filter(where status='open'),
        'inProgress',count(*) filter(where status in ('in_progress','answered')),
        'due',count(*) filter(where plan_status<>'completed' and review_on<=current_date),
        'plans',count(*) filter(where plan_status<>'completed'),
        'closed',count(*) filter(where status='closed' or plan_status='completed')) from scoped),
      coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id) from
        (select w.*,r.title,r.continuity_origin,r.continuity_signal,c.name class_name,su.name subject_name,
          coalesce(pe.display_name,'Estudante') student_name
          from (select * from scoped where mode='teacher' order by updated_at desc,id limit 26 offset page_offset) w
          join public.edu_support_requests r on r.id=w.id join public.edu_classes c on c.id=r.class_id
          join public.edu_subjects su on su.id=r.subject_id
          left join public.edu_profiles pe on pe.id=r.student_id) x),'[]'),
      (select jsonb_agg(jsonb_build_object('month',month_key,'count',total) order by month_key) from (
        select to_char(m,'YYYY-MM') as month_key,count(scoped.id) total
        from generate_series(date_trunc('month',current_date)-interval '5 months',date_trunc('month',current_date),interval '1 month') m
        left join scoped on scoped.created_at>=m and scoped.created_at<m+interval '1 month' group by m
      ) t)
    into metrics,items,result;

    metrics:=metrics||jsonb_build_object('students',(
      select count(distinct m.student_id) from public.edu_memberships m
      join public.edu_classes c on c.id=m.class_id and c.active
      where m.active and (sid is null or m.school_id=sid) and (cid is null or m.class_id=cid)
        and pedagogy.continuity_scope(m.school_id,m.class_id,null,mode)
    ));
    return jsonb_build_object('items',items-25,'hasMore',jsonb_array_length(items)>25,'metrics',metrics,'trend',result);
  end if;

  if op='continuity_student' then
    select c.school_id into sid from public.edu_classes c where c.id=cid and c.active;
    if sid is null or mode<>'teacher' or not pedagogy.continuity_scope(sid,cid,null,mode)
      or not exists(select 1 from public.edu_memberships m where m.student_id=student and m.class_id=cid and m.active)
      then raise exception 'Estudante indisponível.' using errcode='42501';end if;
    select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id),'[]') into items from (
      select r.id,r.title,r.status,r.continuity_signal,r.continuity_origin,r.updated_at,su.name subject_name,p.status as plan_status,p.review_on
      from public.edu_support_requests r
      left join lateral (select status,review_on from public.edu_intervention_revisions where request_id=r.id order by revision desc limit 1) p on true
      join public.edu_subjects su on su.id=r.subject_id
      where r.student_id=student and r.class_id=cid and r.difficulty<>'sensitive'
        and pedagogy.continuity_scope(sid,cid,r.subject_id,mode) and pedagogy.can_read_request(r.id)
      order by r.updated_at desc,r.id limit 26 offset page_offset
    ) x;
    return jsonb_build_object('items',items-25,'hasMore',jsonb_array_length(items)>25);
  end if;

  if op='continuity_roster' then
    if cid is null then raise exception 'Escolha uma turma.';end if;
    select c.school_id into sid from public.edu_classes c where c.id=cid and c.active;
    if sid is null or mode not in ('teacher','admin') or not pedagogy.continuity_scope(sid,cid,null,mode) then
      raise exception 'Turma indisponível.' using errcode='42501';
    end if;
    select coalesce(jsonb_agg(to_jsonb(x) order by x.display_name,x.id),'[]') into items from (
      select m.student_id as id,coalesce(p.display_name,'Estudante') as display_name
      from public.edu_memberships m left join public.edu_profiles p on p.id=m.student_id
      where m.class_id=cid and m.active
      order by display_name,m.student_id limit 26 offset page_offset
    ) x;
    return jsonb_build_object('items',items-25,'hasMore',jsonb_array_length(items)>25);
  end if;

  if op='continuity_register' then
    origin:=case when mode='admin' then 'institution' when signal='digital' then 'platform' else 'teacher' end;
    select c.school_id into sid from public.edu_classes c where c.id=cid and c.active;
    if sid is null or not coalesce(pedagogy.continuity_scope(sid,cid,sub,mode),false)
      or sub is null or not exists(select 1 from public.edu_subjects s where s.id=sub and s.school_id=sid and s.active)
      or not exists(select 1 from public.edu_memberships m where m.class_id=cid and m.student_id=student and m.active)
      or mode not in ('teacher','admin') or (signal='attendance' and mode<>'admin') then
      raise exception 'Registro fora dos seus vínculos autorizados.' using errcode='42501';
    end if;
    if signal is null or op_uuid is null then raise exception 'Informe o sinal observado.';end if;
    if (concat(b->>'title',' ',b->>'description')) ~* '(suic[ií]d|automutil|ass[eé]dio|abuso sexual|me matar)' then
      raise exception 'Registre este assunto no atendimento reservado à coordenação.';
    end if;
    if signal='attendance' then
      absences:=nullif(b->>'official_absences','')::integer;
      attendance_start:=nullif(b->>'attendance_from','')::date;
      attendance_end:=nullif(b->>'attendance_until','')::date;
      if absences is null or absences not between 1 and 400 or attendance_start is null or attendance_end is null
        or attendance_start>attendance_end or attendance_end>current_date then
        raise exception 'Informe a quantidade de faltas e o período do registro oficial.';
      end if;
    end if;
    -- Administrative records enter the authorized teacher queue.
    insert into public.edu_support_requests(student_id,school_id,class_id,subject_id,assigned_to,title,description,difficulty,status,client_id,continuity_origin,continuity_signal,official_absences,attendance_from,attendance_until)
    values(student,sid,cid,sub,case when mode='teacher' then actor end,trim(b->>'title'),trim(b->>'description'),'other',
      case when mode='teacher' then 'in_progress' else 'open' end,op_uuid,origin,signal,absences,attendance_start,attendance_end)
    on conflict(student_id,client_id) do nothing returning * into request_row;
    if request_row.id is null then
      select * into request_row from public.edu_support_requests r where r.student_id=student and r.client_id=op_uuid
        and r.class_id=cid and r.subject_id=sub and r.continuity_origin=origin and r.continuity_signal=signal
        and r.official_absences is not distinct from absences and r.attendance_from is not distinct from attendance_start
        and r.attendance_until is not distinct from attendance_end
        and r.title=trim(b->>'title') and r.description=trim(b->>'description')
        and (mode='admin' or r.assigned_to=actor);
      if request_row.id is null then raise exception 'Identificador de registro já utilizado.';end if;
      return jsonb_build_object('id',request_row.id);
    end if;
    insert into public.edu_support_messages(request_id,sender_id,body,client_id)
      values(request_row.id,actor,request_row.description,op_uuid);
    insert into public.edu_audit_logs(actor_id,school_id,action,resource_id)
      values(actor,sid,'continuity_register',request_row.id);
    perform pedagogy.notify_request(request_row,actor,'request');
    if mode='admin' then perform pedagogy.notify_request(request_row,student,'request');end if;
    return jsonb_build_object('id',request_row.id);
  end if;

  if op not in ('continuity_case','continuity_save') or rid is null then
    raise exception 'Operação de acompanhamento indisponível.';
  end if;
  if op='continuity_save' then
    select * into request_row from public.edu_support_requests where id=rid for update;
  else
    select * into request_row from public.edu_support_requests where id=rid;
  end if;
  if request_row.id is null or request_row.difficulty='sensitive' or not (
    request_row.student_id=actor or (
      pedagogy.continuity_scope(request_row.school_id,request_row.class_id,request_row.subject_id,mode)
      and pedagogy.can_read_request(rid)
      and (mode='admin' or exists(select 1 from public.edu_memberships m
        where m.class_id=request_row.class_id and m.student_id=request_row.student_id and m.active))
    )
  ) then raise exception 'Acompanhamento indisponível.' using errcode='42501';end if;
  editable:=mode='teacher' and request_row.assigned_to=actor and request_row.student_id<>actor
    and pedagogy.continuity_scope(request_row.school_id,request_row.class_id,request_row.subject_id,mode);
  select * into latest from public.edu_intervention_revisions where request_id=rid order by revision desc limit 1;

  if op='continuity_save' then
    if not coalesce(editable,false) then raise exception 'Assuma o atendimento para registrar o plano.' using errcode='42501';end if;
    if op_uuid is null then raise exception 'Identificador da revisão obrigatório.';end if;
    if exists(select 1 from public.edu_intervention_revisions v where v.request_id=rid and v.operation_id=op_uuid and v.author_id=actor) then
      return jsonb_build_object('ok',true);
    end if;
    previous_revision:=coalesce(latest.revision,0);
    if previous_revision is distinct from (b->>'revision')::integer then
      raise exception 'O plano mudou. Atualize o acompanhamento antes de salvar.';
    end if;
    if concat_ws(' ',b->>'reason',b->>'objective',b->>'actions',b->>'resources',b->>'progress',b->>'outcome') ~* '(suic[ií]d|automutil|ass[eé]dio|abuso sexual|me matar)' then
      raise exception 'Este assunto deve ficar no atendimento reservado à coordenação.';
    end if;
    insert into public.edu_intervention_revisions(request_id,revision,operation_id,author_id,responsible_id,status,reason,objective,actions,resources,progress,outcome,review_on,target_on)
    values(rid,previous_revision+1,op_uuid,actor,actor,b->>'status',trim(b->>'reason'),trim(b->>'objective'),trim(b->>'actions'),
      trim(coalesce(b->>'resources','')),trim(coalesce(b->>'progress','')),trim(coalesce(b->>'outcome','')),nullif(b->>'review_on','')::date,nullif(b->>'target_on','')::date);
    insert into public.edu_audit_logs(actor_id,school_id,action,resource_id,details)
      values(actor,request_row.school_id,'continuity_revision',rid,jsonb_build_object('revision',previous_revision+1));
    update public.edu_support_requests set updated_at=now(),status=case when b->>'status'='completed' then 'closed' else 'in_progress' end where id=rid;
    perform pedagogy.notify_request(request_row,actor,case when coalesce(b->>'resources','')<>'' and coalesce(b->>'resources','') is distinct from coalesce(latest.resources,'') then 'resource' else 'plan' end);
    return jsonb_build_object('ok',true);
  end if;

  select coalesce(jsonb_agg(to_jsonb(x)-'operation_id'-'author_id'-'responsible_id' order by x.revision desc),'[]') into items from (
    select v.*,coalesce(p.display_name,'Profissional da escola') author
    from public.edu_intervention_revisions v left join public.edu_profiles p on p.id=v.author_id
    where v.request_id=rid order by v.revision desc limit 26 offset page_offset
  ) x;
  if request_row.student_id=actor then
    items:=(select coalesce(jsonb_agg(entry-'reason'-'status' order by ordinal),'[]')
      from jsonb_array_elements(items) with ordinality as t(entry,ordinal));
  end if;
  return jsonb_build_object('editable',coalesce(editable,false),'origin',request_row.continuity_origin,'signal',request_row.continuity_signal,
    'attendance',case when request_row.official_absences is not null then jsonb_build_object(
      'count',request_row.official_absences,'from',request_row.attendance_from,'until',request_row.attendance_until) end,
    'student',(select display_name from public.edu_profiles where id=request_row.student_id),
    'hasMore',jsonb_array_length(items)>25,'items',items-25,
    'phase',case when latest.status='completed' or request_row.status='closed' then 'completed' when latest.revision is not null then 'active' else 'waiting' end);
end
$$;

create or replace function public.pedagogy_action(p_op text,p_body jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$
  select case when left(p_op,11)='continuity_' then pedagogy.continuity(p_op,p_body) else pedagogy.teacher_action(p_op,p_body) end
$$;
revoke all on function pedagogy.continuity_scope(uuid,uuid,uuid,text),pedagogy.continuity(text,jsonb) from public,anon,authenticated;
grant execute on function pedagogy.continuity(text,jsonb) to authenticated;
revoke all on function public.pedagogy_action(text,jsonb) from public,anon;
grant execute on function public.pedagogy_action(text,jsonb) to authenticated;
commit;
