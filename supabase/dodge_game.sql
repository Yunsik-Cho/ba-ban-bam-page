-- Supabase SQL Editor에서 한 번 실행합니다.
create table if not exists public.dodge_records (
  poll_id uuid not null references public.live_polls(id) on delete cascade,
  user_id uuid not null,
  player_name text not null,
  survival_ms integer not null check (survival_ms between 0 and 120000),
  seed bigint not null check (seed between 0 and 4294967295),
  keyframes jsonb not null,
  recorded_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);
create index if not exists dodge_records_ranking_idx on public.dodge_records(poll_id, survival_ms desc);
alter table public.dodge_records enable row level security;
revoke all on public.dodge_records from anon, authenticated;
grant all on public.dodge_records to service_role;

create or replace function public.save_dodge_record(
  p_poll uuid, p_user uuid, p_name text, p_ms integer, p_seed bigint, p_keys jsonb
) returns void language sql security definer set search_path = public as $$
  insert into public.dodge_records(poll_id,user_id,player_name,survival_ms,seed,keyframes)
  values(p_poll,p_user,p_name,p_ms,p_seed,p_keys)
  on conflict(poll_id,user_id) do update set
    player_name=excluded.player_name, survival_ms=excluded.survival_ms,
    seed=excluded.seed, keyframes=excluded.keyframes, recorded_at=now()
  where excluded.survival_ms > dodge_records.survival_ms;
$$;
revoke all on function public.save_dodge_record(uuid,uuid,text,integer,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.save_dodge_record(uuid,uuid,text,integer,bigint,jsonb) to service_role;
