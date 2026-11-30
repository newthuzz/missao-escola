begin;

-- The Ateliê catalog is fixed in this release. The server owns each MP price.
create function mission_rewards.studio_items()
returns table(code text,title text,cost integer)
language sql immutable set search_path='' as $$
 values
  ('cometa','Viajante cometa',100),
  ('astronauta','Explorador lunar',180),
  ('violeta','Aura de nebulosa',120),
  ('raposa-aurora','Raposa da primeira luz',45),
  ('guardiao-bosque','Guardião das raízes',90),
  ('dragao-eclipse','Dragão do eclipse',160),
  ('robo-orbital','Robô dos anéis',200),
  ('pinguim-polar','Capitão das neves',140),
  ('fenix-solar','Fênix do amanhecer',240),
  ('baleia-celeste','Baleia das constelações',300),
  ('lanterna','Lanterna dos vaga-lumes',25),
  ('mochila','Mochila de expedição',60),
  ('luneta','Luneta do horizonte',85),
  ('livro','Livro das descobertas',110),
  ('asas','Asas de luz',160),
  ('folhas','Abraço do bosque',80),
  ('solar','Halo do amanhecer',150)
$$;

create function mission_rewards.studio_inventory(student uuid)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
  'balance',coalesce((select balance from mission_rewards.wallets where mode='real' and user_id=student),0),
  'items',coalesce((select jsonb_agg(i.code order by i.code) from mission_rewards.studio_items() i
    join mission_rewards.transactions t on t.mode='real' and t.user_id=student and t.kind='reserve' and t.ref='studio:'||i.code),'[]'::jsonb)
 )
$$;

create function mission_rewards.studio_action(p_mode text,p_op text,p_body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 student uuid:=auth.uid();
 item record;
 reference text;
begin
 if student is null or not pedagogy.session_ok() or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise exception 'Entre na sua conta para usar o Ateliê.' using errcode='42501';
 end if;
 if p_mode is distinct from 'real' or p_op not in ('studio_state','studio_redeem')
    or jsonb_typeof(p_body) is distinct from 'object' or octet_length(p_body::text)>1024 then
  raise exception 'Pedido inválido para o Ateliê.' using errcode='22023';
 end if;
 if p_op='studio_redeem' then
  select i.* into item from mission_rewards.studio_items() i where i.code=p_body->>'code';
  if not found then raise exception 'Item indisponível no Ateliê.' using errcode='22023'; end if;
  if (p_body->>'cost') is distinct from item.cost::text then
   raise exception 'O custo do item mudou. Atualize a página.' using errcode='22023';
  end if;
  reference:='studio:'||item.code;
  if mission_rewards.post('real',student,'reserve',reference,'Ateliê · '||item.title,-item.cost) then
   perform mission_rewards.post('real',student,'deliver',reference,'Item liberado · '||item.title,0);
  end if;
 end if;
 return mission_rewards.studio_inventory(student);
end;
$$;
revoke all on function mission_rewards.studio_items(),mission_rewards.studio_inventory(uuid),mission_rewards.studio_action(text,text,jsonb)
 from public,anon,authenticated;
grant execute on function mission_rewards.studio_action(text,text,jsonb) to authenticated;

create or replace function public.mission_rewards_action(p_mode text,p_op text,p_body jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select case when p_op in ('studio_state','studio_redeem')
  then mission_rewards.studio_action(p_mode,p_op,p_body)
  else mission_rewards.route(p_mode,p_op,p_body)
 end
$$;
commit;
