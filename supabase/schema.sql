create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'approved' check (status in ('pending', 'approved', 'suspended')),
  created_at timestamptz not null default now()
);

-- 기존 회원 테이블에도 프로필 항목을 추가합니다.
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text not null default '';
create unique index if not exists profiles_display_name_unique
on public.profiles (lower(btrim(display_name)));

alter table public.profiles enable row level security;
grant select, update on public.profiles to authenticated;
-- Server APIs use the service role to read approved member profiles.
grant select on public.profiles to service_role;

create or replace function public.is_member_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status = 'approved'
  );
$$;

drop policy if exists "Members can read own profile and admins can read all" on public.profiles;
create policy "Members can read own profile and admins can read all"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_member_admin()));

drop policy if exists "Admins can update member profiles" on public.profiles;
create policy "Admins can update member profiles"
on public.profiles for update to authenticated
using ((select public.is_member_admin()))
with check ((select public.is_member_admin()));

create or replace function public.create_member_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url, bio)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
    nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
    coalesce(new.raw_user_meta_data ->> 'bio', '')
  )
  on conflict (id) do update set
    email = excluded.email,
    display_name = excluded.display_name,
    avatar_url = excluded.avatar_url,
    bio = excluded.bio;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_member_profile();

drop trigger if exists on_auth_user_updated_profile on auth.users;
create trigger on_auth_user_updated_profile
after update of raw_user_meta_data on auth.users
for each row execute procedure public.create_member_profile();

-- 최초 관리자 계정 생성 후, 아래 이메일을 실제 계정 이메일로 바꾸고 실행하세요.
-- update public.profiles set role = 'admin', status = 'approved' where email = 'you@example.com';
