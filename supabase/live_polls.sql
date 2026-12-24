-- Supabase SQL Editor에서 한 번 실행합니다.
create table if not exists public.live_polls (
  id uuid primary key,
  title text not null,
  author jsonb not null,
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'closing', 'closed')),
  closes_at timestamptz,
  votes jsonb not null default '{}'::jsonb,
  result jsonb
);
alter table public.live_polls enable row level security;
revoke all on public.live_polls from anon, authenticated;
grant all on public.live_polls to service_role;

create or replace function public.apply_live_poll(
  p_action text, p_id uuid, p_actor jsonb, p_payload jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  p public.live_polls;
  tally jsonb;
begin
  if p_action in ('create', 'seed') then
    insert into public.live_polls(id, title, author, created_at, votes)
    values (p_id, p_payload->>'title', p_actor,
      coalesce((p_payload->>'createdAt')::timestamptz, now()),
      coalesce(p_payload->'votes', '{}'::jsonb))
    on conflict (id) do nothing;
  end if;
  select * into p from public.live_polls where id = p_id for update;
  if not found then raise exception 'poll_missing'; end if;

  if p.status = 'closing' and p.closes_at <= clock_timestamp() then
    select jsonb_build_object(
      'agree', count(*) filter (where v.value->>'choice' = 'agree'),
      'disagree', count(*) filter (where v.value->>'choice' = 'disagree')
    ) into tally from jsonb_each(p.votes) v;
    update public.live_polls set status = 'closed', result = tally where id = p_id returning * into p;
  end if;

  if p_action = 'vote' then
    if p.status = 'closed' then raise exception 'poll_closed'; end if;
    if p_payload->>'choice' is null then
      p.votes := p.votes - (p_actor->>'id');
    elsif p_payload->>'choice' in ('agree', 'disagree') then
      p.votes := jsonb_set(p.votes, array[p_actor->>'id'],
        jsonb_build_object('member', p_actor, 'choice', p_payload->>'choice', 'position', p_payload->'position'));
    else raise exception 'invalid_choice';
    end if;
    update public.live_polls set votes = p.votes where id = p_id returning * into p;
  elsif p_action = 'close' then
    if p.author->>'id' is distinct from p_actor->>'id' then raise exception 'not_author'; end if;
    if p.status = 'open' then
      update public.live_polls set status = 'closing', closes_at = clock_timestamp() + interval '5 seconds'
      where id = p_id returning * into p;
    end if;
  end if;
  return to_jsonb(p);
end;
$$;
revoke all on function public.apply_live_poll(text, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.apply_live_poll(text, uuid, jsonb, jsonb) to service_role;

-- 접속자가 없어도 종료 시각이 지난 투표의 결과를 저장합니다.
create index if not exists live_polls_closing_idx on public.live_polls(closes_at) where status = 'closing';
create or replace function public.finalize_live_polls()
returns void language plpgsql security definer set search_path = public as $$
declare poll_id uuid;
begin
  for poll_id in select id from public.live_polls
    where status = 'closing' and closes_at <= clock_timestamp()
  loop
    perform public.apply_live_poll('refresh', poll_id, null, '{}'::jsonb);
  end loop;
end;
$$;
revoke all on function public.finalize_live_polls() from public, anon, authenticated;
grant execute on function public.finalize_live_polls() to service_role;
create extension if not exists pg_cron;
select cron.schedule('finalize-live-polls', '1 second', 'select public.finalize_live_polls()');
