begin;
create function mission_rewards.daily_chest(claim boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 student uuid:=auth.uid();
 local_day date:=(now() at time zone 'America/Sao_Paulo')::date;
 reference text:='daily-chest:'||to_char(local_day,'YYYY-MM-DD');
 credited boolean:=false;
begin
 if student is null or not pedagogy.session_ok() or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise insufficient_privilege;
 end if;
 if claim then
  credited:=mission_rewards.post('real',student,'earn',reference,'Baú diário',5);
 end if;
 return jsonb_build_object('earned',case when credited then 5 else 0 end,
  'opened',exists(select from mission_rewards.transactions where mode='real' and user_id=student and kind='earn' and ref=reference),
  'reset', (local_day+1)::timestamp at time zone 'America/Sao_Paulo',
  'balance',coalesce((select balance from mission_rewards.wallets where mode='real' and user_id=student),0));
end;
$$;
revoke all on function mission_rewards.daily_chest(boolean) from public,anon;
grant execute on function mission_rewards.daily_chest(boolean) to authenticated;

create or replace function public.mission_rewards_action(p_mode text,p_op text,p_body jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select case
  when p_mode='real' and p_op in ('chest_state','chest_claim') then mission_rewards.daily_chest(p_op='chest_claim')
  when p_op in ('studio_state','studio_redeem') then mission_rewards.studio_action(p_mode,p_op,p_body)
  else mission_rewards.route(p_mode,p_op,p_body)
 end
$$;
commit;
