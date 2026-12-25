-- Run once in the Supabase SQL editor to enable automatic member approval.
-- New profiles are approved by default. Existing pending members are approved too.
alter table public.profiles alter column status set default 'approved';

update public.profiles
set status = 'approved'
where status = 'pending';
