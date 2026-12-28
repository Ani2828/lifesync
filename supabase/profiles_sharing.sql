-- Run once in the Supabase SQL Editor to enable friend-only shared profiles.
-- Private data (Journal, Money, Health details, Dreams, Gratitude) is never stored here.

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
  for select to authenticated
  using (user_id = auth.uid() or public.lifesync_are_friends(user_id));

drop policy if exists "Users can create their shared profile" on public.shared_profile_snapshots;
create policy "Users can create their shared profile" on public.shared_profile_snapshots
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their shared profile" on public.shared_profile_snapshots;
create policy "Users can update their shared profile" on public.shared_profile_snapshots
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can delete their shared profile" on public.shared_profile_snapshots;
create policy "Users can delete their shared profile" on public.shared_profile_snapshots
  for delete to authenticated
  using (user_id = auth.uid());
