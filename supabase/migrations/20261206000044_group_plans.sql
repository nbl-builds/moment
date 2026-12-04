-- Groups v2, part c: group plans (App Design 2: Plans 1973:4017, Plan detail
-- 1973:4131, Create plan 1977:4167, Checklist 1974:4044, Split payment
-- 1974:4167).
--
-- A plan is something a group is doing together: a shortlist of options
-- (listings) the members vote on, a decided option, dates, who is coming, one
-- group booking (made with create_booking and group_id) and a split payment
-- where each person pays their own share. Payments are mocked: shares store the
-- provider name and ref like booking payments do, and no provider is called.
-- Plus a checklist of tasks with an assignee, a due date and done.

-- ---------------------------------------------------------------------------
-- Plans
-- ---------------------------------------------------------------------------
create type public.group_plan_kind as enum ('trip', 'dinner', 'event', 'outing');
create type public.group_plan_status as enum ('planning', 'booked', 'completed', 'cancelled');

create table public.group_plans (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  kind public.group_plan_kind not null default 'trip',
  title text not null check (char_length(btrim(title)) between 2 and 80),
  place text check (char_length(place) <= 120),
  start_date date,
  end_date date,
  status public.group_plan_status not null default 'planning',
  -- "Split costs equally" on Create plan: the split starts equal, else on custom amounts.
  split_equally boolean not null default true,
  decided_option_id uuid,
  booking_id uuid references public.bookings (id) on delete set null,
  booked_by uuid references public.profiles (id) on delete set null,
  booked_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
comment on table public.group_plans is 'Something a group is doing together (Plans 1973:4017): options to vote on, a decided option, dates, who is coming, one group booking and a split payment.';
create index group_plans_group_idx on public.group_plans (group_id, created_at desc);
create index group_plans_created_by_idx on public.group_plans (created_by);
create index group_plans_booking_idx on public.group_plans (booking_id);
create index group_plans_booked_by_idx on public.group_plans (booked_by);
create index group_plans_decided_idx on public.group_plans (decided_option_id);

create trigger group_plans_updated_at before update on public.group_plans
  for each row execute function private.set_updated_at();

-- "Who's coming?" on Create plan.
create table public.group_plan_people (
  plan_id uuid not null references public.group_plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);
comment on table public.group_plan_people is 'Members going on a plan. Split payments divide the booking between them.';
create index group_plan_people_user_idx on public.group_plan_people (user_id);

-- The shortlist: listings the group is choosing between.
create table public.group_plan_options (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.group_plans (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (plan_id, listing_id),
  unique (plan_id, id)
);
comment on table public.group_plan_options is 'A plan''s shortlist: listings the members vote between. One becomes the decided option.';
create index group_plan_options_listing_idx on public.group_plan_options (listing_id);
create index group_plan_options_added_by_idx on public.group_plan_options (added_by);

alter table public.group_plans
  add constraint group_plans_decided_option_fk foreign key (id, decided_option_id)
  references public.group_plan_options (plan_id, id) on delete set null (decided_option_id);

-- One vote per member and plan: the option they want.
create table public.group_plan_votes (
  plan_id uuid not null references public.group_plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  option_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (plan_id, user_id),
  foreign key (plan_id, option_id) references public.group_plan_options (plan_id, id) on delete cascade
);
comment on table public.group_plan_votes is 'Each member''s pick on a plan''s shortlist; changeable until an option is decided.';
create index group_plan_votes_option_idx on public.group_plan_votes (option_id);
create index group_plan_votes_user_idx on public.group_plan_votes (user_id);

-- ---------------------------------------------------------------------------
-- Checklist
-- ---------------------------------------------------------------------------
create table public.group_plan_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.group_plans (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  assignee_id uuid references public.profiles (id) on delete set null,
  due_on date,
  done_at timestamptz,
  done_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
comment on table public.group_plan_tasks is 'Plan checklist (Checklist 1974:4044): tasks with an assignee, a due date and done. Reminders are local notifications on the assignee''s phone.';
create index group_plan_tasks_plan_idx on public.group_plan_tasks (plan_id, created_at);
create index group_plan_tasks_assignee_idx on public.group_plan_tasks (assignee_id);
create index group_plan_tasks_done_by_idx on public.group_plan_tasks (done_by);
create index group_plan_tasks_created_by_idx on public.group_plan_tasks (created_by);

-- ---------------------------------------------------------------------------
-- Split payments
-- ---------------------------------------------------------------------------
create table public.group_plan_splits (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null unique references public.group_plans (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  total_amount integer not null check (total_amount >= 0),
  currency char(3) not null default 'PKR',
  mode text not null default 'equal' check (mode in ('equal', 'custom')),
  hold_until timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.group_plan_splits is 'Split payment for a plan''s group booking (Split payment 1974:4167): the total and how it is shared. Payments are mocked.';
create index group_plan_splits_booking_idx on public.group_plan_splits (booking_id);
create index group_plan_splits_created_by_idx on public.group_plan_splits (created_by);

create trigger group_plan_splits_updated_at before update on public.group_plan_splits
  for each row execute function private.set_updated_at();

create table public.group_plan_shares (
  split_id uuid not null references public.group_plan_splits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at timestamptz,
  paid_by uuid references public.profiles (id) on delete set null,
  provider text,
  provider_ref text,
  created_at timestamptz not null default now(),
  primary key (split_id, user_id),
  check ((status = 'paid') = (paid_at is not null))
);
comment on table public.group_plan_shares is 'One member''s share of a split payment: amount, paid or pending, who paid it (themselves, or an admin covering it) and the payment provider ref.';
create index group_plan_shares_user_idx on public.group_plan_shares (user_id);
create index group_plan_shares_paid_by_idx on public.group_plan_shares (paid_by);

-- ---------------------------------------------------------------------------
-- Helpers and RLS
-- ---------------------------------------------------------------------------
create function private.plan_group(pid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select group_id from public.group_plans where id = pid;
$$;

-- A plan the caller can still vote on and change the shortlist of.
create function private.plan_is_open(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.group_plans where id = pid and status = 'planning' and decided_option_id is null);
$$;

-- The plan's creator or a group admin.
create function private.can_manage_plan(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_plans p
    where p.id = pid and (p.created_by = (select auth.uid()) or private.is_group_admin(p.group_id))
  );
$$;

create function private.split_plan(sid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select plan_id from public.group_plan_splits where id = sid;
$$;

alter table public.group_plans enable row level security;
alter table public.group_plan_people enable row level security;
alter table public.group_plan_options enable row level security;
alter table public.group_plan_votes enable row level security;
alter table public.group_plan_tasks enable row level security;
alter table public.group_plan_splits enable row level security;
alter table public.group_plan_shares enable row level security;

-- Plans: members read; created and changed through the functions below; the
-- creator or an admin deletes.
create policy "group_plans: members read" on public.group_plans
  for select to authenticated
  using ((select private.is_group_member(group_id)) or (select private.is_super_admin()));
create policy "group_plans: creator or admins delete" on public.group_plans
  for delete to authenticated
  using ((select private.can_manage_plan(id)));

create policy "group_plan_people: members read" on public.group_plan_people
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))) or (select private.is_super_admin()));
-- "I'm in": members join a plan that is not booked yet.
create policy "group_plan_people: members join" on public.group_plan_people
  for insert to authenticated
  with check (
    (user_id = (select auth.uid()) or (select private.can_manage_plan(plan_id)))
    and (select private.is_group_member(private.plan_group(plan_id)))
    and exists (select 1 from public.group_plans p where p.id = plan_id and p.status = 'planning')
  );
create policy "group_plan_people: leave or creator removes" on public.group_plan_people
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) or (select private.can_manage_plan(plan_id)))
    and exists (select 1 from public.group_plans p where p.id = plan_id and p.status = 'planning')
  );

create policy "group_plan_options: members read" on public.group_plan_options
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))) or (select private.is_super_admin()));
create policy "group_plan_options: members add while voting" on public.group_plan_options
  for insert to authenticated
  with check (
    added_by = (select auth.uid())
    and (select private.is_group_member(private.plan_group(plan_id)))
    and (select private.plan_is_open(plan_id))
  );
create policy "group_plan_options: adder or creator removes while voting" on public.group_plan_options
  for delete to authenticated
  using (
    (added_by = (select auth.uid()) or (select private.can_manage_plan(plan_id)))
    and (select private.plan_is_open(plan_id))
  );

create policy "group_plan_votes: members read" on public.group_plan_votes
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))) or (select private.is_super_admin()));
create policy "group_plan_votes: members vote while open" on public.group_plan_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_group_member(private.plan_group(plan_id)))
    and (select private.plan_is_open(plan_id))
  );
create policy "group_plan_votes: change own vote while open" on public.group_plan_votes
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.plan_is_open(plan_id)))
  with check (user_id = (select auth.uid()));
create policy "group_plan_votes: take back own vote while open" on public.group_plan_votes
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.plan_is_open(plan_id)));

-- Checklist: any member adds, ticks and assigns; the creator, the assignee or
-- the plan's creator or an admin deletes.
create policy "group_plan_tasks: members read" on public.group_plan_tasks
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))) or (select private.is_super_admin()));
create policy "group_plan_tasks: members add" on public.group_plan_tasks
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.is_group_member(private.plan_group(plan_id))));
create policy "group_plan_tasks: members update" on public.group_plan_tasks
  for update to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))))
  with check ((select private.is_group_member(private.plan_group(plan_id))));
create policy "group_plan_tasks: creator, assignee or plan creator deletes" on public.group_plan_tasks
  for delete to authenticated
  using (
    created_by = (select auth.uid()) or assignee_id = (select auth.uid()) or (select private.can_manage_plan(plan_id))
  );

-- Split payments: members read; only the functions below write.
create policy "group_plan_splits: members read" on public.group_plan_splits
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(plan_id))) or (select private.is_super_admin()));
create policy "group_plan_shares: members read" on public.group_plan_shares
  for select to authenticated
  using ((select private.is_group_member(private.plan_group(private.split_plan(split_id)))) or (select private.is_super_admin()));

-- Tasks: keep done_by in step with done_at, the assignee in the group, and the
-- plan fixed. Not security definer: is_client_request() must see the caller.
create function private.group_plan_tasks_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.plan_id is distinct from old.plan_id then
    raise exception 'A task cannot move to another plan' using errcode = '42501';
  end if;
  if new.done_at is null then
    new.done_by := null;
  elsif tg_op = 'INSERT' or old.done_at is null then
    new.done_by := coalesce((select auth.uid()), new.done_by);
  end if;
  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) and not exists (
    select 1 from public.group_members m
    where m.group_id = private.plan_group(new.plan_id) and m.user_id = new.assignee_id and m.status = 'active'
  ) then
    raise exception 'Assign tasks to people in the group' using errcode = '22023';
  end if;
  if private.is_client_request() and tg_op = 'UPDATE' and new.created_by is distinct from old.created_by then
    raise exception 'You cannot change who added a task' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger group_plan_tasks_guard before insert or update on public.group_plan_tasks
  for each row execute function private.group_plan_tasks_guard();

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------
-- Starter checklist for "Start with a packing checklist", by kind of plan.
create function private.plan_checklist_template(p_kind public.group_plan_kind)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'trip' then array['Power bank', 'Warm jacket', 'Torch', 'First aid kit', 'Snacks for the road', 'CNIC copies']
    when 'dinner' then array['Confirm the table', 'Collect everyone''s share']
    when 'event' then array['Tickets for everyone', 'Plan the ride there']
    else array['Plan the ride there', 'Snacks and water']
  end;
$$;

-- Create plan: the plan, who is coming, its shortlist and a starter
-- checklist. From a decided suggestion, that listing is the decided option.
create function public.create_group_plan(
  p_group_id uuid,
  p_kind public.group_plan_kind,
  p_title text,
  p_place text default null,
  p_start_date date default null,
  p_end_date date default null,
  p_people uuid[] default null,
  p_with_checklist boolean default false,
  p_listing_ids uuid[] default null,
  p_suggestion_id uuid default null,
  p_split_equally boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan uuid;
  v_suggestion public.group_suggestions;
  v_option uuid;
begin
  if not private.is_group_member(p_group_id) then
    raise exception 'You are not a member of this group' using errcode = '42501';
  end if;
  if p_title is null or char_length(btrim(p_title)) < 2 then
    raise exception 'Give the plan a name' using errcode = '22023';
  end if;
  if p_end_date is not null and p_start_date is not null and p_end_date < p_start_date then
    raise exception 'The end date is before the start date' using errcode = '22023';
  end if;
  if p_suggestion_id is not null then
    select * into v_suggestion from public.group_suggestions where id = p_suggestion_id and group_id = p_group_id;
    if not found then
      raise exception 'Suggestion not found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.group_plans (group_id, created_by, kind, title, place, start_date, end_date, split_equally)
  values (p_group_id, v_uid, p_kind, btrim(p_title), nullif(btrim(p_place), ''), p_start_date, coalesce(p_end_date, p_start_date), coalesce(p_split_equally, true))
  returning id into v_plan;

  -- Who's coming: active members picked, always including the creator.
  insert into public.group_plan_people (plan_id, user_id)
  select v_plan, m.user_id
  from public.group_members m
  where m.group_id = p_group_id and m.status = 'active'
    and (m.user_id = v_uid or p_people is null or m.user_id = any (p_people));

  -- Shortlist: published listings only.
  insert into public.group_plan_options (plan_id, listing_id, added_by)
  select distinct v_plan, l.id, v_uid
  from public.listings l
  where l.id = any (coalesce(p_listing_ids, '{}') || coalesce(array[v_suggestion.listing_id], '{}'))
    and private.is_listing_public(l.id)
  on conflict do nothing;

  if v_suggestion.listing_id is not null and v_suggestion.status = 'decided' then
    select id into v_option from public.group_plan_options where plan_id = v_plan and listing_id = v_suggestion.listing_id;
    update public.group_plans set decided_option_id = v_option where id = v_plan;
  end if;

  if p_with_checklist then
    insert into public.group_plan_tasks (plan_id, title, created_by)
    select v_plan, t, v_uid from unnest(private.plan_checklist_template(p_kind)) t;
  end if;
  return v_plan;
end;
$$;

-- Pick the option the group goes with (or null to reopen voting). The plan's
-- creator or a group admin, before it is booked.
create function public.decide_group_plan_option(p_plan_id uuid, p_option_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.group_plans;
begin
  select * into v_plan from public.group_plans where id = p_plan_id;
  if not found or not private.is_group_member(v_plan.group_id) then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  if not private.can_manage_plan(p_plan_id) then
    raise exception 'Only the person who made the plan or a group admin can decide' using errcode = '42501';
  end if;
  if v_plan.status <> 'planning' then
    raise exception 'This plan is already booked' using errcode = '22023';
  end if;
  if p_option_id is not null and not exists (select 1 from public.group_plan_options where id = p_option_id and plan_id = p_plan_id) then
    raise exception 'That option is not on this plan' using errcode = 'P0002';
  end if;
  update public.group_plans set decided_option_id = p_option_id where id = p_plan_id;
end;
$$;

-- After a member books for the group (create_booking with the group's id),
-- link the booking to the plan and open the split payment: the booking total
-- shared equally between the people going (any rounding goes to the booker).
-- Seats are held until 9 PM tomorrow (Asia/Karachi) for everyone to pay.
create function public.link_group_plan_booking(p_plan_id uuid, p_booking_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan public.group_plans;
  v_booking public.bookings;
  v_option uuid;
  v_people integer;
  v_each integer;
  v_split uuid;
begin
  select * into v_plan from public.group_plans where id = p_plan_id for update;
  if not found or not private.is_group_member(v_plan.group_id) then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  if v_plan.status <> 'planning' or v_plan.booking_id is not null then
    raise exception 'This plan is already booked' using errcode = '22023';
  end if;
  select * into v_booking from public.bookings where id = p_booking_id and consumer_id = v_uid;
  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;
  if v_booking.group_id is distinct from v_plan.group_id then
    raise exception 'Book with the group to link it to this plan' using errcode = '22023';
  end if;

  -- The booked listing becomes the decided option.
  insert into public.group_plan_options (plan_id, listing_id, added_by)
  values (p_plan_id, v_booking.listing_id, v_uid)
  on conflict (plan_id, listing_id) do nothing;
  select id into v_option from public.group_plan_options where plan_id = p_plan_id and listing_id = v_booking.listing_id;

  insert into public.group_plan_people (plan_id, user_id) values (p_plan_id, v_uid) on conflict do nothing;

  update public.group_plans
  set booking_id = v_booking.id, booked_by = v_uid, booked_at = now(), status = 'booked', decided_option_id = v_option,
      start_date = coalesce(start_date, (v_booking.starts_at at time zone 'Asia/Karachi')::date),
      end_date = coalesce(end_date, (v_booking.ends_at at time zone 'Asia/Karachi')::date)
  where id = p_plan_id;

  insert into public.group_plan_splits (plan_id, booking_id, total_amount, currency, mode, hold_until, created_by)
  values (
    p_plan_id, v_booking.id, v_booking.total_amount, v_booking.currency, case when v_plan.split_equally then 'equal' else 'custom' end,
    ((now() at time zone 'Asia/Karachi')::date + 1 + time '21:00') at time zone 'Asia/Karachi',
    v_uid
  )
  returning id into v_split;

  select count(*) into v_people from public.group_plan_people where plan_id = p_plan_id;
  v_each := v_booking.total_amount / greatest(v_people, 1);
  insert into public.group_plan_shares (split_id, user_id, amount)
  select v_split, pp.user_id,
    v_each + case when pp.user_id = v_uid then v_booking.total_amount - v_each * v_people else 0 end
  from public.group_plan_people pp
  where pp.plan_id = p_plan_id;
  return v_split;
end;
$$;

-- Equal split, or custom amounts ({user_id: amount}) for the shares not yet
-- paid. Amounts must add up to what is still owed. The booker or an admin.
create function public.set_group_plan_split(p_plan_id uuid, p_mode text, p_amounts jsonb default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_split public.group_plan_splits;
  v_plan public.group_plans;
  v_owed integer;
  v_pending integer;
  v_each integer;
  v_sum integer;
begin
  select * into v_plan from public.group_plans where id = p_plan_id;
  if not found or not private.is_group_member(v_plan.group_id) then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  if v_plan.booked_by is distinct from (select auth.uid()) and not private.is_group_admin(v_plan.group_id) then
    raise exception 'Only the person who booked or a group admin can change the split' using errcode = '42501';
  end if;
  select * into v_split from public.group_plan_splits where plan_id = p_plan_id for update;
  if not found then
    raise exception 'Book first, then split the cost' using errcode = 'P0002';
  end if;
  if p_mode not in ('equal', 'custom') then
    raise exception 'Unknown split' using errcode = '22023';
  end if;

  select v_split.total_amount - coalesce(sum(amount) filter (where status = 'paid'), 0), count(*) filter (where status = 'pending')
  into v_owed, v_pending
  from public.group_plan_shares where split_id = v_split.id;
  if v_pending = 0 then
    raise exception 'Everyone has paid' using errcode = '22023';
  end if;

  if p_mode = 'equal' then
    v_each := v_owed / v_pending;
    update public.group_plan_shares s
    set amount = v_each + case when s.user_id = (
      select user_id from public.group_plan_shares where split_id = v_split.id and status = 'pending' order by user_id limit 1
    ) then v_owed - v_each * v_pending else 0 end
    where s.split_id = v_split.id and s.status = 'pending';
  else
    if p_amounts is null or jsonb_typeof(p_amounts) <> 'object' then
      raise exception 'Enter an amount for each person' using errcode = '22023';
    end if;
    if exists (
      select 1 from public.group_plan_shares s
      where s.split_id = v_split.id and s.status = 'pending'
        and (not (p_amounts ? s.user_id::text) or jsonb_typeof(p_amounts -> s.user_id::text) <> 'number' or (p_amounts ->> s.user_id::text)::numeric < 0
             or (p_amounts ->> s.user_id::text)::numeric <> trunc((p_amounts ->> s.user_id::text)::numeric))
    ) then
      raise exception 'Enter an amount for each person' using errcode = '22023';
    end if;
    select sum((p_amounts ->> s.user_id::text)::integer) into v_sum
    from public.group_plan_shares s where s.split_id = v_split.id and s.status = 'pending';
    if v_sum <> v_owed then
      raise exception 'Amounts must add up to %', v_owed using errcode = '22023';
    end if;
    update public.group_plan_shares s
    set amount = (p_amounts ->> s.user_id::text)::integer
    where s.split_id = v_split.id and s.status = 'pending';
  end if;
  update public.group_plan_splits set mode = p_mode where id = v_split.id;
end;
$$;

-- Pay a share (mocked provider). Your own, or an admin or the booker covers
-- someone else's. When every share is paid the booking is paid.
create function public.pay_group_plan_share(
  p_plan_id uuid,
  p_user_id uuid default null,
  p_provider text default 'mock',
  p_provider_ref text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_user uuid := coalesce(p_user_id, (select auth.uid()));
  v_plan public.group_plans;
  v_split uuid;
begin
  select * into v_plan from public.group_plans where id = p_plan_id;
  if not found or not private.is_group_member(v_plan.group_id) then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  if v_user <> v_uid and v_plan.booked_by is distinct from v_uid and not private.is_group_admin(v_plan.group_id) then
    raise exception 'Only a group admin can cover someone else''s share' using errcode = '42501';
  end if;
  select id into v_split from public.group_plan_splits where plan_id = p_plan_id;
  update public.group_plan_shares
  set status = 'paid', paid_at = now(), paid_by = v_uid, provider = coalesce(p_provider, 'mock'), provider_ref = p_provider_ref
  where split_id = v_split and user_id = v_user and status = 'pending';
  if not found then
    raise exception 'Nothing to pay' using errcode = 'P0002';
  end if;

  if v_plan.booking_id is not null then
    update public.bookings
    set payment_status = case
      when not exists (select 1 from public.group_plan_shares where split_id = v_split and status = 'pending') then 'paid'
      else 'partially_paid'
    end::public.booking_payment_status
    where id = v_plan.booking_id;
  end if;
end;
$$;

-- Mark a plan done or call it off (or back to planning). The creator or an admin.
create function public.set_group_plan_status(p_plan_id uuid, p_status public.group_plan_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.group_plans;
begin
  select * into v_plan from public.group_plans where id = p_plan_id;
  if not found or not private.is_group_member(v_plan.group_id) then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;
  if not private.can_manage_plan(p_plan_id) then
    raise exception 'Only the person who made the plan or a group admin can do that' using errcode = '42501';
  end if;
  if p_status = 'booked' and v_plan.booking_id is null then
    raise exception 'Book for the group first' using errcode = '22023';
  end if;
  if p_status = 'planning' and v_plan.booking_id is not null then
    p_status := 'booked';
  end if;
  update public.group_plans
  set status = p_status, completed_at = case when p_status = 'completed' then now() else null end
  where id = p_plan_id;
end;
$$;

revoke all on function public.create_group_plan(uuid, public.group_plan_kind, text, text, date, date, uuid[], boolean, uuid[], uuid, boolean) from public, anon;
revoke all on function public.decide_group_plan_option(uuid, uuid) from public, anon;
revoke all on function public.link_group_plan_booking(uuid, uuid) from public, anon;
revoke all on function public.set_group_plan_split(uuid, text, jsonb) from public, anon;
revoke all on function public.pay_group_plan_share(uuid, uuid, text, text) from public, anon;
revoke all on function public.set_group_plan_status(uuid, public.group_plan_status) from public, anon;
grant execute on function public.create_group_plan(uuid, public.group_plan_kind, text, text, date, date, uuid[], boolean, uuid[], uuid, boolean) to authenticated;
grant execute on function public.decide_group_plan_option(uuid, uuid) to authenticated;
grant execute on function public.link_group_plan_booking(uuid, uuid) to authenticated;
grant execute on function public.set_group_plan_split(uuid, text, jsonb) to authenticated;
grant execute on function public.pay_group_plan_share(uuid, uuid, text, text) to authenticated;
grant execute on function public.set_group_plan_status(uuid, public.group_plan_status) to authenticated;
