create table if not exists public.goal_checkins (
  goal_id uuid not null references public.shared_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (goal_id, user_id, day)
);
alter table public.goal_checkins enable row level security;
grant select on public.goal_checkins to authenticated;
drop policy if exists "Read own check-ins" on public.goal_checkins;
create policy "Read own check-ins" on public.goal_checkins for select to authenticated using (user_id = auth.uid());

-- One check-in per person per day. Goal progress and streak count days, not people.
create or replace function public.lifesync_check_shared_goal(goal_id uuid, check_date date)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if check_date not between current_date - 1 and current_date + 1 then
    raise exception 'You can only check in for today.';
  end if;
  perform 1 from shared_goals g where g.id = $1 and (g.owner_id = auth.uid() or (auth.uid() = any(g.shared_with) and lifesync_are_friends(g.owner_id))) for update;
  if not found then raise exception 'This goal is unavailable.'; end if;
  if exists (select 1 from goal_checkins c where c.goal_id = $1 and c.user_id = auth.uid() and c.day >= $2) then
    raise exception 'You already checked in today.';
  end if;
  insert into goal_checkins values ($1, auth.uid(), $2);
  update shared_goals g set
    progress = least(g.target, g.progress + 1),
    streak = case when g.checked_date = $2 - 1 then g.streak + 1 else 1 end,
    checked_date = $2
  where g.id = $1 and (g.checked_date is null or g.checked_date < $2);
end;
$$;
