begin;

-- 가입 정보와 프로필의 표시 이름, 사진, 소개를 맞춥니다.
update public.profiles as p
set
  display_name = coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), p.display_name),
  avatar_url = nullif(u.raw_user_meta_data ->> 'avatar_url', ''),
  bio = coalesce(u.raw_user_meta_data ->> 'bio', '')
from auth.users as u
where p.id = u.id;

-- 앞뒤 공백과 영문 대소문자만 다른 이름도 중복으로 처리합니다.
create unique index if not exists profiles_display_name_unique
on public.profiles (lower(btrim(display_name)));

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

drop trigger if exists on_auth_user_updated_profile on auth.users;
create trigger on_auth_user_updated_profile
after update of raw_user_meta_data on auth.users
for each row execute procedure public.create_member_profile();

commit;
