-- Groups v2 part c: plans update live. Votes, the shortlist, the decided
-- option, status and booking, and paid shares send a small "plan" event
-- ({ id }) on the group's private `group:<id>` Realtime topic; clients refetch
-- that plan. The event carries no plan details. Members only receive (no
-- client can send on this topic).

create function private.realtime_group_topic_allowed(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_topic ~ '^group:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then private.is_group_member(split_part(p_topic, ':', 2)::uuid)
    else false
  end;
$$;

create policy "realtime: group members receive" on realtime.messages
  for select to authenticated
  using ((select private.realtime_group_topic_allowed((select realtime.topic()))));

-- Send { id } on the plan's group topic. Skipped when the plan is gone (cascades).
create function private.broadcast_plan_change(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group uuid := private.plan_group(p_plan_id);
begin
  if v_group is not null then
    perform realtime.send(jsonb_build_object('id', p_plan_id), 'plan', 'group:' || v_group::text, true);
  end if;
end;
$$;

create function private.group_plan_votes_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.broadcast_plan_change(coalesce(new.plan_id, old.plan_id));
  return null;
end;
$$;
create trigger group_plan_votes_broadcast after insert or update or delete on public.group_plan_votes
  for each row execute function private.group_plan_votes_broadcast();
create trigger group_plan_options_broadcast after insert or delete on public.group_plan_options
  for each row execute function private.group_plan_votes_broadcast();

create function private.group_plans_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.decided_option_id is distinct from old.decided_option_id
     or new.status is distinct from old.status
     or new.booking_id is distinct from old.booking_id then
    perform private.broadcast_plan_change(new.id);
  end if;
  return null;
end;
$$;
create trigger group_plans_broadcast after update on public.group_plans
  for each row execute function private.group_plans_broadcast();

create function private.group_plan_shares_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status or new.amount is distinct from old.amount then
    perform private.broadcast_plan_change(private.split_plan(new.split_id));
  end if;
  return null;
end;
$$;
create trigger group_plan_shares_broadcast after insert or update on public.group_plan_shares
  for each row execute function private.group_plan_shares_broadcast();
