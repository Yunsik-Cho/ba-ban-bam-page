-- Safe to run when activity statistics fail to load.
grant select on public.profiles to service_role;

create table if not exists public.member_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('upload','like','comment','visit')),
  item_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, item_key)
);

alter table public.member_activity enable row level security;
grant all on public.member_activity to service_role;
