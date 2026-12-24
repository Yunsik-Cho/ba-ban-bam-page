-- SQL Editor에서 실행하면 기존 가입자의 프로필을 채웁니다.
-- 이미 존재하는 프로필은 그대로 유지합니다.
insert into public.profiles (id, email, display_name, avatar_url, bio)
select
  id,
  coalesce(email, ''),
  coalesce(nullif(raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(email, ''), '@', 1)),
  nullif(raw_user_meta_data ->> 'avatar_url', ''),
  coalesce(raw_user_meta_data ->> 'bio', '')
from auth.users
on conflict (id) do nothing;
