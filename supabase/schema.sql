-- Run this once in the Supabase SQL Editor for the LifeSync project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.lifesync_create_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  requested_username text;
  requested_name text;
  email_prefix text;
  candidate text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_name := trim(coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    ''
  ));
  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    email_prefix := regexp_replace(lower(split_part(coalesce(new.email, 'member'), '@', 1)), '[^a-z0-9_]+', '_', 'g');
    email_prefix := trim(both '_' from left(email_prefix, 14));
    if length(email_prefix) < 3 then
      email_prefix := 'member';
    end if;
    candidate := left(email_prefix || '_' || left(replace(new.id::text, '-', ''), 6), 24);
    requested_username := candidate;
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, requested_username, coalesce(nullif(requested_name, ''), requested_username))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists lifesync_profile_on_signup on auth.users;
create trigger lifesync_profile_on_signup after insert on auth.users
for each row execute function public.lifesync_create_profile();

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create unique index if not exists friend_requests_one_pending_pair
  on public.friend_requests (least(sender_id, recipient_id), greatest(sender_id, recipient_id))
  where status = 'pending';
create index if not exists friend_requests_recipient_pending
  on public.friend_requests (recipient_id, created_at desc) where status = 'pending';

create table if not exists public.friendships (
  user_low uuid not null references public.profiles(id) on delete cascade,
  user_high uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_low, user_high),
  check (user_low < user_high)
);

-- Per-account records for planner, health, money, library, journal and other
-- LifeSync modules. Each browser key remains an independently editable row.
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  data_key text not null check (data_key ~ '^lifesync-[a-z0-9-]{1,80}$'),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, data_key)
);
create index if not exists user_data_updated_at on public.user_data (user_id, updated_at desc);

create table if not exists public.group_activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 70),
  activity_date date not null,
  done boolean not null default false,
  shared_with uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists group_activities_shared_with on public.group_activities using gin (shared_with);

create table if not exists public.shared_goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  target integer not null check (target between 1 and 365),
  progress integer not null default 0 check (progress >= 0),
  streak integer not null default 0 check (streak >= 0),
  checked_date date,
  shared_with uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists shared_goals_shared_with on public.shared_goals using gin (shared_with);

create or replace function public.lifesync_accept_friend_request()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.status = 'pending' and new.status = 'accepted' then
    insert into public.friendships (user_low, user_high)
    values (least(new.sender_id, new.recipient_id), greatest(new.sender_id, new.recipient_id))
    on conflict do nothing;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists lifesync_friendship_on_accept on public.friend_requests;
create trigger lifesync_friendship_on_accept before update of status on public.friend_requests
for each row execute function public.lifesync_accept_friend_request();

alter table public.profiles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.user_data enable row level security;
alter table public.group_activities enable row level security;
alter table public.shared_goals enable row level security;

grant select, insert, update, delete on public.user_data to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert on public.friend_requests to authenticated;
grant select, delete on public.friendships to authenticated;
grant select, insert, update, delete on public.group_activities to authenticated;
grant select, insert, update, delete on public.shared_goals to authenticated;

drop policy if exists "Signed-in users can find profiles" on public.profiles;
create policy "Signed-in users can find profiles" on public.profiles
  for select to authenticated using (true);
drop policy if exists "Users can edit their profile" on public.profiles;
create policy "Users can edit their profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Request participants can read requests" on public.friend_requests;
create policy "Request participants can read requests" on public.friend_requests
  for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
drop policy if exists "Users can send requests as themselves" on public.friend_requests;
create policy "Users can send requests as themselves" on public.friend_requests
  for insert to authenticated with check (sender_id = auth.uid() and recipient_id <> auth.uid() and status = 'pending');
drop policy if exists "Recipients can answer pending requests" on public.friend_requests;
drop policy if exists "Friendship members can see their links" on public.friendships;
create policy "Friendship members can see their links" on public.friendships
  for select to authenticated using (user_low = auth.uid() or user_high = auth.uid());
drop policy if exists "Friendship members can end their link" on public.friendships;
create policy "Friendship members can end their link" on public.friendships
  for delete to authenticated using (user_low = auth.uid() or user_high = auth.uid());

drop policy if exists "Users can read their own LifeSync data" on public.user_data;
create policy "Users can read their own LifeSync data" on public.user_data
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users can create their own LifeSync data" on public.user_data;
create policy "Users can create their own LifeSync data" on public.user_data
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can update their own LifeSync data" on public.user_data;
create policy "Users can update their own LifeSync data" on public.user_data
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Users can delete their own LifeSync data" on public.user_data;
create policy "Users can delete their own LifeSync data" on public.user_data
  for delete to authenticated using (user_id = auth.uid());

create or replace function public.lifesync_are_friends(candidate_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.friendships where (user_low = auth.uid() and user_high = candidate_id) or (user_high = auth.uid() and user_low = candidate_id)); $$;
revoke all on function public.lifesync_are_friends(uuid) from public;
grant execute on function public.lifesync_are_friends(uuid) to authenticated;

drop policy if exists "Activity members can read shared activities" on public.group_activities;
create policy "Activity members can read shared activities" on public.group_activities
  for select to authenticated using (owner_id = auth.uid() or (auth.uid() = any(shared_with) and public.lifesync_are_friends(owner_id)));
drop policy if exists "Users can create private or friend activities" on public.group_activities;
create policy "Users can create private or friend activities" on public.group_activities
  for insert to authenticated with check (owner_id = auth.uid() and not exists (select 1 from unnest(shared_with) as members(member_id) where members.member_id = auth.uid() or not public.lifesync_are_friends(members.member_id)));
drop policy if exists "Owners can update activities" on public.group_activities;
create policy "Owners can update activities" on public.group_activities
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid() and not exists (select 1 from unnest(shared_with) as members(member_id) where members.member_id = auth.uid() or not public.lifesync_are_friends(members.member_id)));
drop policy if exists "Owners can delete activities" on public.group_activities;
create policy "Owners can delete activities" on public.group_activities for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "Goal members can read shared goals" on public.shared_goals;
create policy "Goal members can read shared goals" on public.shared_goals
  for select to authenticated using (owner_id = auth.uid() or (auth.uid() = any(shared_with) and public.lifesync_are_friends(owner_id)));
drop policy if exists "Users can create private or friend goals" on public.shared_goals;
create policy "Users can create private or friend goals" on public.shared_goals
  for insert to authenticated with check (owner_id = auth.uid() and not exists (select 1 from unnest(shared_with) as members(member_id) where members.member_id = auth.uid() or not public.lifesync_are_friends(members.member_id)));
drop policy if exists "Owners can update goals" on public.shared_goals;
create policy "Owners can update goals" on public.shared_goals
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid() and not exists (select 1 from unnest(shared_with) as members(member_id) where members.member_id = auth.uid() or not public.lifesync_are_friends(members.member_id)));
drop policy if exists "Owners can delete goals" on public.shared_goals;
create policy "Owners can delete goals" on public.shared_goals for delete to authenticated using (owner_id = auth.uid());

create or replace function public.lifesync_set_shared_activity(activity_id uuid, completed boolean)
returns void language plpgsql security definer set search_path = public
as $$ begin update public.group_activities set done = completed where id = activity_id and (owner_id = auth.uid() or (auth.uid() = any(shared_with) and public.lifesync_are_friends(owner_id))); if not found then raise exception 'This activity is unavailable to your account.'; end if; end; $$;
revoke all on function public.lifesync_set_shared_activity(uuid, boolean) from public;
grant execute on function public.lifesync_set_shared_activity(uuid, boolean) to authenticated;

create table if not exists public.goal_checkins (
  goal_id uuid not null references public.shared_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (goal_id, user_id, day)
);
alter table public.goal_checkins enable row level security;
grant select on public.goal_checkins to authenticated;
drop policy if exists "Read own check-ins" on public.goal_checkins;
create policy "Read own check-ins" on public.goal_checkins
  for select to authenticated using (user_id = auth.uid());

-- One check-in per person per day. Goal progress and streak count days, not people.
create or replace function public.lifesync_check_shared_goal(goal_id uuid, check_date date)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if check_date not between current_date - 1 and current_date + 1 then
    raise exception 'You can only check in for today.';
  end if;
  perform 1 from public.shared_goals g where g.id = $1 and (g.owner_id = auth.uid() or (auth.uid() = any(g.shared_with) and public.lifesync_are_friends(g.owner_id))) for update;
  if not found then raise exception 'This goal is unavailable.'; end if;
  if exists (select 1 from public.goal_checkins c where c.goal_id = $1 and c.user_id = auth.uid() and c.day >= $2) then
    raise exception 'You already checked in today.';
  end if;
  insert into public.goal_checkins values ($1, auth.uid(), $2);
  update public.shared_goals g set
    progress = least(g.target, g.progress + 1),
    streak = case when g.checked_date = $2 - 1 then g.streak + 1 else 1 end,
    checked_date = $2
  where g.id = $1 and (g.checked_date is null or g.checked_date < $2);
end;
$$;
revoke all on function public.lifesync_check_shared_goal(uuid, date) from public;
grant execute on function public.lifesync_check_shared_goal(uuid, date) to authenticated;

create or replace function public.lifesync_respond_friend_request(request_id uuid, response text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if response not in ('accepted', 'declined') then
    raise exception 'Unsupported response.';
  end if;
  update public.friend_requests
    set status = response
    where id = request_id and recipient_id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'This request is no longer pending or does not belong to you.';
  end if;
end;
$$;
revoke all on function public.lifesync_respond_friend_request(uuid, text) from public;
grant execute on function public.lifesync_respond_friend_request(uuid, text) to authenticated;

-- Friend-only profile snapshots (only user-selected fields are stored; Journal, Money, Health details stay private).
create table if not exists public.shared_profile_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  bio text not null default '' check (length(bio) <= 160),
  visibility jsonb not null default '{}'::jsonb,
  snapshot jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.shared_profile_snapshots enable row level security;
grant select, insert, update, delete on public.shared_profile_snapshots to authenticated;
drop policy if exists "Friends can read shared profiles" on public.shared_profile_snapshots;
create policy "Friends can read shared profiles" on public.shared_profile_snapshots
  for select to authenticated using (user_id = auth.uid() or public.lifesync_are_friends(user_id));
drop policy if exists "Users can create their shared profile" on public.shared_profile_snapshots;
create policy "Users can create their shared profile" on public.shared_profile_snapshots
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can update their shared profile" on public.shared_profile_snapshots;
create policy "Users can update their shared profile" on public.shared_profile_snapshots
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Users can delete their shared profile" on public.shared_profile_snapshots;
create policy "Users can delete their shared profile" on public.shared_profile_snapshots
  for delete to authenticated using (user_id = auth.uid());

