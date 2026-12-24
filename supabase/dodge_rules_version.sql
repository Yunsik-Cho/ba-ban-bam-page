-- 기존 잔상은 기존 탄막 규칙으로 재생합니다.
alter table public.dodge_game_records add column if not exists rules_version integer not null default 1
  check (rules_version in (1,2));
alter table public.dodge_game_records drop constraint if exists dodge_game_records_pkey;
alter table public.dodge_game_records add primary key(user_id,rules_version);
create or replace function public.save_dodge_game_record_v2(
  p_user uuid,p_name text,p_ms integer,p_seed bigint,p_keys jsonb,p_version integer
) returns void language sql security definer set search_path=public as $$
  insert into public.dodge_game_records(user_id,player_name,survival_ms,seed,keyframes,rules_version)
  values(p_user,p_name,p_ms,p_seed,p_keys,p_version)
  on conflict(user_id,rules_version) do update set player_name=excluded.player_name,
    survival_ms=excluded.survival_ms,seed=excluded.seed,keyframes=excluded.keyframes,
    rules_version=excluded.rules_version,recorded_at=now()
  where excluded.survival_ms > dodge_game_records.survival_ms;
$$;
revoke all on function public.save_dodge_game_record_v2(uuid,text,integer,bigint,jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_dodge_game_record_v2(uuid,text,integer,bigint,jsonb,integer) to service_role;
create or replace function public.save_dodge_game_record(
  p_user uuid,p_name text,p_ms integer,p_seed bigint,p_keys jsonb
) returns void language sql security definer set search_path=public as $$
  select public.save_dodge_game_record_v2(p_user,p_name,p_ms,p_seed,p_keys,1);
$$;
