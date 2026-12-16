begin;

-- The server owns each MP price.
create or replace function mission_rewards.studio_items()
returns table(code text,title text,cost integer)
language sql immutable set search_path='' as $$
 values
  ('cometa','Viajante cometa',30),
  ('astronauta','Explorador lunar',60),
  ('violeta','Aura de nebulosa',30),
  ('raposa-aurora','Raposa da primeira luz',20),
  ('guardiao-bosque','Guardião das raízes',30),
  ('dragao-eclipse','Dragão do eclipse',50),
  ('robo-orbital','Robô dos anéis',60),
  ('pinguim-polar','Capitão das neves',40),
  ('fenix-solar','Fênix do amanhecer',70),
  ('baleia-celeste','Baleia das constelações',80),
  ('lanterna','Lanterna dos vaga-lumes',10),
  ('mochila','Mochila de expedição',15),
  ('luneta','Luneta do horizonte',20),
  ('livro','Livro das descobertas',25),
  ('asas','Asas de luz',40),
  ('folhas','Abraço do bosque',20),
  ('solar','Halo do amanhecer',40)
$$;


-- Simulation only. Existing reservations retain their original cost.
update mission_rewards.catalog as c set cost=p.cost
from (values ('oficina-ilustrativa',100),('kit-ilustrativo',120)) as p(code,cost)
where c.mode='demo' and c.code=p.code;
commit;
