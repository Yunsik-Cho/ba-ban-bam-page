-- 기존 5회 기록을 보존하고 3회 측정 순위를 별도로 저장합니다.
alter table public.reaction_records add column if not exists round_count integer not null default 5;
alter table public.reaction_records drop constraint if exists reaction_records_pkey;
alter table public.reaction_records add primary key(user_id,round_count);
create or replace function public.save_reaction_record_3(p_user uuid,p_name text,p_ms integer,p_rounds jsonb)
returns void language sql security definer set search_path=public as $$
  insert into public.reaction_records(user_id,player_name,average_ms,rounds,round_count)
  values(p_user,p_name,p_ms,p_rounds,3)
  on conflict(user_id,round_count) do update set player_name=excluded.player_name,
    average_ms=excluded.average_ms,rounds=excluded.rounds,recorded_at=now()
  where excluded.average_ms < reaction_records.average_ms;
$$;
revoke all on function public.save_reaction_record_3(uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_reaction_record_3(uuid,text,integer,jsonb) to service_role;
create or replace function public.save_reaction_record(p_user uuid,p_name text,p_ms integer,p_rounds jsonb)
returns void language sql security definer set search_path=public as $$
  insert into public.reaction_records(user_id,player_name,average_ms,rounds,round_count)
  values(p_user,p_name,p_ms,p_rounds,5)
  on conflict(user_id,round_count) do update set player_name=excluded.player_name,
    average_ms=excluded.average_ms,rounds=excluded.rounds,recorded_at=now()
  where excluded.average_ms < reaction_records.average_ms;
$$;
create or replace function public.organization_avatars()
returns table(display_name text, avatar_url text)
language sql stable security definer set search_path='' as $$
  select p.display_name,coalesce(nullif(u.raw_user_meta_data->>'avatar_url',''),p.avatar_url)
  from public.profiles p join auth.users u on u.id=p.id
  where p.status='approved' and coalesce(nullif(u.raw_user_meta_data->>'avatar_url',''),p.avatar_url) is not null and exists (
    select 1 from public.profiles viewer where viewer.id=(select auth.uid()) and viewer.status='approved'
  );
$$;
revoke all on function public.organization_avatars() from public,anon;
grant execute on function public.organization_avatars() to authenticated;
