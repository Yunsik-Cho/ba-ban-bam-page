-- 독립 탄막 게임 순위표를 생성하고 기존 기록의 최고 점수를 가져옵니다.
create table if not exists public.dodge_game_records (
  user_id uuid primary key,
  player_name text not null,
  survival_ms integer not null check (survival_ms between 0 and 120000),
  seed bigint not null check (seed between 0 and 4294967295),
  keyframes jsonb not null,
  recorded_at timestamptz not null default now()
);
insert into public.dodge_game_records(user_id,player_name,survival_ms,seed,keyframes,recorded_at)
select distinct on (user_id) user_id,player_name,survival_ms,seed,keyframes,recorded_at
from public.dodge_records order by user_id,survival_ms desc,recorded_at
on conflict(user_id) do nothing;
create index if not exists dodge_game_ranking_idx on public.dodge_game_records(survival_ms desc);
alter table public.dodge_game_records enable row level security;
revoke all on public.dodge_game_records from anon, authenticated;
grant all on public.dodge_game_records to service_role;
create or replace function public.save_dodge_game_record(
  p_user uuid,p_name text,p_ms integer,p_seed bigint,p_keys jsonb
) returns void language sql security definer set search_path=public as $$
  insert into public.dodge_game_records(user_id,player_name,survival_ms,seed,keyframes)
  values(p_user,p_name,p_ms,p_seed,p_keys)
  on conflict(user_id) do update set player_name=excluded.player_name,
    survival_ms=excluded.survival_ms,seed=excluded.seed,keyframes=excluded.keyframes,recorded_at=now()
  where excluded.survival_ms > dodge_game_records.survival_ms;
$$;
revoke all on function public.save_dodge_game_record(uuid,text,integer,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.save_dodge_game_record(uuid,text,integer,bigint,jsonb) to service_role;
