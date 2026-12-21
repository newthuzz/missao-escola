begin;

-- These study activities are tracked in the student's synced progress. Their
-- daily allowance is distinct from the verified activities in Rewards.
create or replace function mission_rewards.credit_study_missions()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 student uuid := auth.uid();
 daily text := to_char(now() at time zone 'America/Sao_Paulo','YYYY-MM-DD');
 events jsonb := new.snapshot #> '{progress,events}';
 mission record;
begin
 if student is null or student <> new.user_id or not pedagogy.session_ok()
    or coalesce(auth.jwt()->>'is_anonymous','false')='true'
    or jsonb_typeof(events) is distinct from 'array' then
  return new;
 end if;
 if tg_op='UPDATE' then
  if events is not distinct from (old.snapshot #> '{progress,events}') then return new; end if;
 end if;

 for mission in select * from (values
  ('central','fim','Estudo dirigido'),
  ('revisao','resumo','Revisão curta'),
  ('praticar','questao','Questão correta')
 ) as rules(code, activity, title)
 loop
  if events @> jsonb_build_array(jsonb_build_object(
      'id',daily||':mission:'||mission.code,'date',daily,'kind','mission'
     )) and events @> jsonb_build_array(jsonb_build_object(
      'date',daily,'kind',mission.activity
     )) then
   perform mission_rewards.post('real',student,'earn',
    'study-mission:'||daily||':'||mission.code,'Missão de estudo · '||mission.title,5);
  end if;
 end loop;
 return new;
end;
$$;
revoke all on function mission_rewards.credit_study_missions() from public,anon,authenticated;

create trigger credit_study_missions
after insert or update of snapshot on public.learner_backups
for each row execute function mission_rewards.credit_study_missions();

commit;
