-- 탄막 게임을 최대 10분까지 저장하고 반응속도 순위를 추가합니다.
alter table public.dodge_game_records drop constraint if exists dodge_game_records_survival_ms_check;
alter table public.dodge_game_records add constraint dodge_game_records_survival_ms_check
  check (survival_ms between 0 and 600000);
create table if not exists public.reaction_records (
  user_id uuid primary key,
  player_name text not null,
  average_ms integer not null check (average_ms between 80 and 5000),
  rounds jsonb not null,
  recorded_at timestamptz not null default now()
);
create index if not exists reaction_records_ranking_idx on public.reaction_records(average_ms);
alter table public.reaction_records enable row level security;
revoke all on public.reaction_records from anon,authenticated;
grant all on public.reaction_records to service_role;
create or replace function public.save_reaction_record(p_user uuid,p_name text,p_ms integer,p_rounds jsonb)
returns void language sql security definer set search_path=public as $$
  insert into public.reaction_records(user_id,player_name,average_ms,rounds)
  values(p_user,p_name,p_ms,p_rounds)
  on conflict(user_id) do update set player_name=excluded.player_name,
    average_ms=excluded.average_ms,rounds=excluded.rounds,recorded_at=now()
  where excluded.average_ms < reaction_records.average_ms;
$$;
revoke all on function public.save_reaction_record(uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_reaction_record(uuid,text,integer,jsonb) to service_role;
