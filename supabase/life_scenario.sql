-- 인생 시나리오 플레이 결과를 회원별로 저장합니다.
create table if not exists public.life_scenario_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  player_name text not null,
  birth_year integer not null check (birth_year in (1996, 1997)),
  area text not null constraint life_scenario_runs_area_check check (area in ('양천구', '구로구', '강서구')),
  ending text not null,
  stats jsonb not null,
  choices jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.life_scenario_runs drop constraint if exists life_scenario_runs_area_check;
alter table public.life_scenario_runs add constraint life_scenario_runs_area_check
  check (area in ('양천구', '구로구', '강서구'));

create index if not exists life_scenario_runs_created_at_idx
  on public.life_scenario_runs(created_at desc);
alter table public.life_scenario_runs enable row level security;
revoke all on public.life_scenario_runs from anon, authenticated;
grant all on public.life_scenario_runs to service_role;
