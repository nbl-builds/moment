-- Phase 12 polish: checklist ticks update live. Adding, ticking, assigning,
-- re-dating and deleting a task send the same "plan" event ({ id }) on the
-- group's private Realtime topic as votes and payments (migration 045), so
-- everyone on the plan or its Checklist sees the change without pulling to refresh.

create function private.group_plan_tasks_broadcast()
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

create trigger group_plan_tasks_broadcast after insert or update or delete on public.group_plan_tasks
  for each row execute function private.group_plan_tasks_broadcast();
