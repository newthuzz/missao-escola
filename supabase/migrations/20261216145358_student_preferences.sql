-- Optional choices live outside exported progress and institutional records.
create table public.student_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  minutes smallint check (minutes in (5,10,15)),
  sessions smallint check (sessions between 1 and 7),
  subjects text[] not null check (cardinality(subjects)<=12 and subjects <@
    array['matematica','portugues','ciencias','historia','geografia','ingles','artes','educacao-fisica','fisica','quimica','filosofia','sociologia']),
  needs text[] not null check (cardinality(needs)<=6 and needs <@
    array['recover','internet','work','attendance','opportunities','resources']),
  styles text[] not null check (cardinality(styles)<=3 and styles <@
    array['simple','example','practice']),
  tutor boolean not null default false
);
alter table public.student_preferences enable row level security;
revoke all on public.student_preferences from public, anon, authenticated;
grant select, insert, update on public.student_preferences to authenticated;
create policy read_own on public.student_preferences for select to authenticated
  using (user_id=(select auth.uid()));
create policy insert_own on public.student_preferences for insert to authenticated
  with check (user_id=(select auth.uid()));
create policy update_own on public.student_preferences for update to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

-- An empty row records dismissal/reset. Stale tabs cannot restore deleted choices.
create function public.save_student_preferences(p_revision integer, p_minutes integer,
  p_sessions integer, p_subjects text[], p_needs text[], p_styles text[], p_tutor boolean)
returns integer language plpgsql security invoker set search_path='' as $$
declare
  owner_id uuid := auth.uid();
  next_revision integer;
begin
  if owner_id is null then raise insufficient_privilege; end if;
  if p_revision=0 then
    insert into public.student_preferences(user_id, revision, minutes, sessions, subjects, needs, styles, tutor)
      values(owner_id, 1, p_minutes, p_sessions, p_subjects, p_needs, p_styles, p_tutor)
      on conflict do nothing returning revision into next_revision;
  else
    update public.student_preferences set revision=revision+1, minutes=p_minutes,
      sessions=p_sessions, subjects=p_subjects, needs=p_needs, styles=p_styles, tutor=p_tutor
      where user_id=owner_id and revision=p_revision returning revision into next_revision;
  end if;
  if next_revision is null then raise serialization_failure; end if;
  return next_revision;
end $$;
revoke all on function public.save_student_preferences(integer,integer,integer,text[],text[],text[],boolean) from public, anon;
grant execute on function public.save_student_preferences(integer,integer,integer,text[],text[],text[],boolean) to authenticated;
