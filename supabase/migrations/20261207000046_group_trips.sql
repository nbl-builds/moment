-- Group Trips (App Design 2: Group Trips tab 1977:4327, Tour detail 2011:2582,
-- Book seats 2012:2446, Seats booked 2012:2524, Trip group (hosted) 2012:2588).
--
-- Decided 2026-12-03 (V2_GAP_LIST "Decisions" 2): a Group Trip reuses
-- listings (type experience, booking mode slot), slots (one slot is one
-- departure: capacity = seats) and listing_itinerary_steps. This migration adds
-- only what is missing:
--   * multi-day days on itinerary steps ("Day 1", "Day 4 to 5");
--   * group trips run by solo guides (tour companies' experiences already are);
--   * the payer mode of a group booking (each pays their own seat, or one pays);
--   * the hosted trip group: one group per departure, owned by the host, that
--     travellers join when they book (official host badge), with the host's
--     updates and each traveller's "What to bring" ticks;
--   * book_trip_seats: create_booking (seats left, locks the slot) plus the
--     group plan and split payment from Phase 8c, and the trip group.
-- Payments stay mocked (shares store provider and ref; no provider is called).

-- ---------------------------------------------------------------------------
-- 1. Listings: multi-day days and solo guides' trips
-- ---------------------------------------------------------------------------
alter table public.listing_itinerary_steps
  add column day_from smallint check (day_from between 1 and 60),
  add column day_to smallint check (day_to between 1 and 60),
  add constraint listing_itinerary_steps_days check (day_to is null or (day_from is not null and day_to >= day_from));

comment on column public.listing_itinerary_steps.day_from is 'Multi-day trips: the day this step is on ("Day 1"). Null for single-day experiences.';
comment on column public.listing_itinerary_steps.day_to is 'Multi-day trips: the last day of a step that spans days ("Day 4 to 5"); null for one day.';

alter table public.listings
  add column is_group_trip boolean not null default false;

comment on column public.listings.is_group_trip is
  'A solo guide''s experience sold as a Group Trip. Tour companies'' published experiences are Group Trips without this flag.';

-- A listing is a Group Trip: a published slot experience of a tour company, or of a solo guide that flags it.
create function private.is_group_trip(lid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.listings l join public.businesses b on b.id = l.business_id
    where l.id = lid and l.type = 'experience' and l.booking_mode = 'slot'
      and (b.provider_type = 'tour_company' or l.is_group_trip)
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Bookings: payer mode
-- ---------------------------------------------------------------------------
alter table public.bookings
  add column payer_mode text check (payer_mode in ('each', 'one'));

comment on column public.bookings.payer_mode is
  'Group Trip booked with a group (Book seats): each traveller pays their own seat (split payment) or the booker pays for everyone. Null for other bookings.';

-- ---------------------------------------------------------------------------
-- 3. Hosted trip groups
-- ---------------------------------------------------------------------------
alter table public.groups
  add column trip_slot_id uuid unique references public.slots (id) on delete set null,
  add column host_business_id uuid references public.businesses (id) on delete set null;

comment on column public.groups.trip_slot_id is 'Hosted trip group (2012:2588): the Group Trip departure (slot) this group is for. One group per departure.';
comment on column public.groups.host_business_id is 'Hosted trip group: the tour company or solo guide running it. Its owner is the official host.';
create index groups_host_business_idx on public.groups (host_business_id);

-- Host updates ("Updates" tab): only the host side posts; travellers read.
create table public.trip_updates (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.trip_updates is 'Hosted trip group updates from the host (Trip group 2012:2588: "Bus leaves Faizabad at 6 AM sharp", Pinned).';
create index trip_updates_group_idx on public.trip_updates (group_id, pinned desc, created_at desc);
create index trip_updates_author_idx on public.trip_updates (author_id);

-- "What to bring": each traveller ticks the trip's items (listings.what_to_bring) for themselves.
create table public.trip_packing_ticks (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  item text not null check (char_length(item) between 1 and 120),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id, item)
);
comment on table public.trip_packing_ticks is 'Hosted trip group "What to bring": the items a traveller has packed. Private to them.';
create index trip_packing_ticks_user_idx on public.trip_packing_ticks (user_id);

-- The host side of a trip group: its owner or admins (the host's people).
create function private.is_trip_host(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.groups g where g.id = gid and g.trip_slot_id is not null)
     and private.is_group_admin(gid);
$$;

alter table public.trip_updates enable row level security;
alter table public.trip_packing_ticks enable row level security;

create policy "trip_updates: members read" on public.trip_updates
  for select to authenticated
  using ((select private.is_group_member(group_id)) or (select private.is_super_admin()));
create policy "trip_updates: host posts" on public.trip_updates
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_trip_host(group_id)));
create policy "trip_updates: host edits" on public.trip_updates
  for update to authenticated
  using ((select private.is_trip_host(group_id)))
  with check ((select private.is_trip_host(group_id)));
create policy "trip_updates: host deletes" on public.trip_updates
  for delete to authenticated
  using ((select private.is_trip_host(group_id)) or (select private.is_super_admin()));

create policy "trip_packing_ticks: own read" on public.trip_packing_ticks
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "trip_packing_ticks: own tick" on public.trip_packing_ticks
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_group_member(group_id)));
create policy "trip_packing_ticks: own untick" on public.trip_packing_ticks
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Travellers still see their departure once it has started (the public policy only shows upcoming slots).
create policy "slots: trip group members read their departure" on public.slots
  for select to authenticated
  using (exists (
    select 1 from public.groups g
    where g.trip_slot_id = slots.id and (select private.is_group_member(g.id))
  ));

-- Trip groups are made by book_trip_seats only, and keep their departure.
create function private.groups_trip_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.is_client_request() then
    return new;
  end if;
  if tg_op = 'INSERT' and (new.trip_slot_id is not null or new.host_business_id is not null) then
    raise exception 'Trip groups are created when someone books a Group Trip' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (new.trip_slot_id is distinct from old.trip_slot_id or new.host_business_id is distinct from old.host_business_id) then
    raise exception 'A trip group stays with its trip' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger groups_trip_guard before insert or update on public.groups
  for each row execute function private.groups_trip_guard();

-- The departure's trip group, made on the first booking. Its owner is the
-- host: the business's owner (else its earliest admin member). Null when the
-- business has no member to host it yet (the booking still goes through).
create function private.ensure_trip_group(p_slot_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group uuid;
  v_slot public.slots;
  v_listing public.listings;
  v_host uuid;
begin
  select id into v_group from public.groups where trip_slot_id = p_slot_id;
  if found then
    return v_group;
  end if;
  select * into v_slot from public.slots where id = p_slot_id;
  select * into v_listing from public.listings where id = v_slot.listing_id;
  select m.user_id into v_host
  from public.business_members m
  where m.business_id = v_slot.business_id
  order by (m.role = 'owner') desc, m.created_at
  limit 1;
  if v_host is null then
    return null;
  end if;

  insert into public.groups (
    owner_id, name, description, cover_url, start_date, end_date, visibility, max_members, type,
    requires_approval, hide_phone, trip_slot_id, host_business_id
  )
  values (
    v_host,
    left(v_listing.title, 80),
    'Official trip group. Updates, the plan and what to bring from your host.',
    (select m.url from public.listing_media m where m.listing_id = v_listing.id order by m.sort_order limit 1),
    (v_slot.starts_at at time zone 'Asia/Karachi')::date,
    (v_slot.ends_at at time zone 'Asia/Karachi')::date,
    'private',
    least(v_slot.capacity + 5, 100),
    'trip_crew',
    true,
    true,
    p_slot_id,
    v_slot.business_id
  )
  on conflict (trip_slot_id) do nothing
  returning id into v_group;
  if v_group is null then
    select id into v_group from public.groups where trip_slot_id = p_slot_id;
  end if;
  return v_group;
end;
$$;

-- Add a traveller to a trip group (or bring them back if they left).
create function private.join_trip_group(p_group_id uuid, p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.group_members (group_id, user_id, role, status, joined_at)
  values (p_group_id, p_user_id, 'member', 'active', now())
  on conflict (group_id, user_id) do update set status = 'active', joined_at = coalesce(public.group_members.joined_at, now())
  where public.group_members.status <> 'active';
$$;

-- Friends on a group booking join the trip group once their seat is paid.
create function private.group_plan_shares_join_trip()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group uuid;
begin
  if new.status = 'paid' and old.status <> 'paid' then
    select g.id into v_group
    from public.group_plan_splits sp
    join public.bookings b on b.id = sp.booking_id
    join public.groups g on g.trip_slot_id = b.slot_id
    where sp.id = new.split_id;
    if v_group is not null then
      perform private.join_trip_group(v_group, new.user_id);
    end if;
  end if;
  return null;
end;
$$;
create trigger group_plan_shares_join_trip after update of status on public.group_plan_shares
  for each row execute function private.group_plan_shares_join_trip();

-- ---------------------------------------------------------------------------
-- 4. Book seats
-- ---------------------------------------------------------------------------
-- Just me: one booking for p_seats seats; the client pays it (mocked).
-- With my group (p_group_id): one booking with the group's id, linked to the
-- group's plan for this trip (else a new trip plan with everyone in the group)
-- and its split payment (link_group_plan_booking: the total shared equally,
-- seats held until 9 PM tomorrow). p_payer_mode 'each': everyone pays their own
-- share; 'one': the booker pays every share (the client covers them).
-- Either way the booker joins the departure's trip group now; friends join
-- when their share is paid. Retrying with the same idempotency key returns the
-- same result.
create function public.book_trip_seats(
  p_slot_id uuid,
  p_seats integer,
  p_group_id uuid default null,
  p_payer_mode text default null,
  p_notes text default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_slot public.slots;
  v_listing public.listings;
  v_booking public.bookings;
  v_existing boolean := false;
  v_plan uuid;
  v_new_plan boolean := false;
  v_trip_group uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to book' using errcode = '42501';
  end if;
  select * into v_slot from public.slots where id = p_slot_id;
  if not found or not private.is_group_trip(v_slot.listing_id) then
    raise exception 'This trip is not available' using errcode = 'P0002';
  end if;
  select * into v_listing from public.listings where id = v_slot.listing_id;
  if p_group_id is not null and coalesce(p_payer_mode, '') not in ('each', 'one') then
    raise exception 'Choose who pays' using errcode = '22023';
  end if;
  if p_group_id is not null and exists (select 1 from public.groups where id = p_group_id and trip_slot_id is not null) then
    raise exception 'Book with one of your own groups' using errcode = '22023';
  end if;

  if p_idempotency_key is not null then
    select * into v_booking from public.bookings where consumer_id = v_uid and idempotency_key = p_idempotency_key;
    v_existing := found;
  end if;

  if not v_existing then
    -- No double booking: one active booking per person and departure.
    if exists (
      select 1 from public.bookings b
      where b.slot_id = p_slot_id and b.consumer_id = v_uid and b.status in ('pending', 'confirmed')
    ) then
      raise exception 'You already have seats on this trip. See it in Bookings.' using errcode = '23505';
    end if;
    -- create_booking locks the slot and checks the seats left.
    v_booking := public.create_booking(
      p_listing_id => v_listing.id,
      p_slot_id => p_slot_id,
      p_guest_count => p_seats,
      p_notes => p_notes,
      p_group_id => p_group_id,
      p_idempotency_key => p_idempotency_key
    );
    if p_group_id is not null then
      update public.bookings set payer_mode = p_payer_mode where id = v_booking.id returning * into v_booking;
    end if;
  end if;

  if p_group_id is not null then
    select id into v_plan from public.group_plans where booking_id = v_booking.id;
    if v_plan is null then
      -- The group's open plan for this trip (on its shortlist or decided), else a new one.
      select p.id into v_plan
      from public.group_plans p
      where p.group_id = p_group_id and p.status = 'planning' and p.booking_id is null
        and exists (select 1 from public.group_plan_options o where o.plan_id = p.id and o.listing_id = v_listing.id)
      order by (p.decided_option_id is not null) desc, p.created_at desc
      limit 1;
      if v_plan is null then
        v_plan := public.create_group_plan(
          p_group_id => p_group_id,
          p_kind => 'trip',
          p_title => left(v_listing.title, 80),
          p_place => v_listing.city,
          p_start_date => (v_slot.starts_at at time zone 'Asia/Karachi')::date,
          p_end_date => (v_slot.ends_at at time zone 'Asia/Karachi')::date,
          p_listing_ids => array[v_listing.id]
        );
        v_new_plan := true;
      end if;
      perform public.link_group_plan_booking(v_plan, v_booking.id);
    end if;
  end if;

  v_trip_group := private.ensure_trip_group(p_slot_id);
  if v_trip_group is not null then
    perform private.join_trip_group(v_trip_group, v_uid);
  end if;

  return jsonb_build_object(
    'booking_id', v_booking.id,
    'code', v_booking.code,
    'status', v_booking.status,
    'total_amount', v_booking.total_amount,
    'currency', v_booking.currency,
    'plan_id', v_plan,
    'new_plan', v_new_plan,
    'trip_group_id', v_trip_group
  );
end;
$$;

comment on function public.book_trip_seats is
  'Book seats (2012:2446): create_booking for a Group Trip departure, solo or with one of my groups (plan + split payment), and join its hosted trip group.';

-- ---------------------------------------------------------------------------
-- 5. Reading trips
-- ---------------------------------------------------------------------------
-- Home "Group Trips", See all and the Groups "Group Trips" tab: Group Trips
-- with an upcoming departure that has seats left, with that departure.
drop function public.group_trips(text, boolean, text, integer, integer);
create function public.group_trips(
  p_city text default null,
  p_this_month boolean default false,
  p_tag text default null,
  p_max_price integer default null,
  p_limit integer default 20
)
returns table (
  id uuid,
  slug text,
  title text,
  cover_url text,
  price_amount integer,
  price_unit public.price_unit,
  currency text,
  duration_minutes integer,
  city text,
  rating_avg numeric,
  rating_count integer,
  business_id uuid,
  business_slug text,
  business_name text,
  provider_type public.provider_type,
  next_starts_at timestamptz,
  seats_left integer,
  slot_id uuid,
  next_ends_at timestamptz,
  capacity integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with month_end as (
    select (date_trunc('month', now() at time zone 'Asia/Karachi') + interval '1 month') at time zone 'Asia/Karachi' as ends
  )
  select
    l.id, l.slug::text, l.title,
    (select m.url from public.listing_media m where m.listing_id = l.id order by m.sort_order limit 1) as cover_url,
    l.price_amount, l.price_unit, l.currency::text, l.duration_minutes, l.city,
    l.rating_avg, l.rating_count,
    b.id, b.slug::text, b.name, b.provider_type,
    s.starts_at, s.seats_left, s.id, s.ends_at, s.capacity
  from public.listings l
  join public.businesses b on b.id = l.business_id
  cross join lateral (
    select sl.id, sl.starts_at, sl.ends_at, sl.capacity, (sl.capacity - sl.seats_booked) as seats_left
    from public.slots sl
    where sl.listing_id = l.id and sl.status = 'open' and sl.starts_at > now() and sl.capacity > sl.seats_booked
      and private.slot_bookable(l.id, sl.starts_at)
      and (not coalesce(p_this_month, false) or sl.starts_at < (select ends from month_end))
    order by sl.starts_at
    limit 1
  ) s
  where l.status = 'published'
    and l.type = 'experience'
    and l.booking_mode = 'slot'
    and b.status = 'active'
    and (b.provider_type = 'tour_company' or l.is_group_trip)
    and (p_max_price is null or l.price_amount <= p_max_price)
    and (p_tag is null or exists (
      select 1 from public.listing_tags lt join public.tags t on t.id = lt.tag_id
      where lt.listing_id = l.id and t.slug::text = p_tag
    ))
  order by (p_city is not null and l.city = p_city) desc, l.popularity_score desc, s.starts_at, l.title
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

comment on function public.group_trips is
  'Group Trips (Home, See all, Groups tab): tour companies'' and solo guides'' trips with their next departure that has seats left.';

-- Tour detail: a trip's upcoming departures with seats and who is going
-- (first names and photos of travellers in the trip group, never more), and
-- how many trips the host has run. Guests too.
create function public.trip_departures(p_listing_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'trips_run', (
      select count(*) from public.slots s
      join public.listings l on l.id = s.listing_id
      where s.business_id = (select business_id from public.listings where id = p_listing_id)
        and s.ends_at < now() and s.seats_booked > 0 and s.status <> 'cancelled'
        and private.is_group_trip(l.id)
    ),
    'departures', coalesce((
      select jsonb_agg(d order by d.starts_at)
      from (
        select s.id, s.starts_at, s.ends_at, s.capacity, s.seats_booked,
               greatest(s.capacity - s.seats_booked, 0) as seats_left,
               private.slot_bookable(s.listing_id, s.starts_at) as bookable,
               g.id as trip_group_id,
               coalesce((
                 select jsonb_agg(jsonb_build_object('first_name', split_part(p.display_name, ' ', 1), 'avatar_url', p.avatar_url) order by m.joined_at)
                 from (
                   select m.user_id, m.joined_at from public.group_members m
                   where m.group_id = g.id and m.status = 'active' and m.user_id <> g.owner_id
                   order by m.joined_at limit 5
                 ) m
                 join public.profiles p on p.id = m.user_id
               ), '[]'::jsonb) as travellers
        from public.slots s
        left join public.groups g on g.trip_slot_id = s.id
        where s.listing_id = p_listing_id and s.status = 'open' and s.starts_at > now()
        order by s.starts_at
        limit 12
      ) d
    ), '[]'::jsonb)
  )
  where private.is_listing_public(p_listing_id) and private.is_group_trip(p_listing_id);
$$;

comment on function public.trip_departures is
  'Tour detail (2011:2582): upcoming departures with seats left, travellers'' first names and photos, and the host''s trips run.';

-- My trips: hosted trip groups I am in whose trip has not ended, soonest
-- first ("Your next trip" on Group Trips).
create function public.my_trip_groups()
returns table (
  group_id uuid,
  slot_id uuid,
  listing_id uuid,
  title text,
  cover_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  business_name text,
  travellers integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, s.id, l.id, l.title,
         (select m.url from public.listing_media m where m.listing_id = l.id order by m.sort_order limit 1),
         s.starts_at, s.ends_at, b.name, s.seats_booked
  from public.group_members gm
  join public.groups g on g.id = gm.group_id and g.trip_slot_id is not null
  join public.slots s on s.id = g.trip_slot_id
  join public.listings l on l.id = s.listing_id
  join public.businesses b on b.id = s.business_id
  where gm.user_id = (select auth.uid()) and gm.status = 'active' and s.ends_at > now()
  order by s.starts_at;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function public.book_trip_seats(uuid, integer, uuid, text, text, text) from public, anon;
grant execute on function public.book_trip_seats(uuid, integer, uuid, text, text, text) to authenticated;
revoke execute on function public.group_trips(text, boolean, text, integer, integer) from public;
grant execute on function public.group_trips(text, boolean, text, integer, integer) to anon, authenticated, service_role;
revoke execute on function public.trip_departures(uuid) from public;
grant execute on function public.trip_departures(uuid) to anon, authenticated, service_role;
revoke all on function public.my_trip_groups() from public, anon;
grant execute on function public.my_trip_groups() to authenticated;
grant select, insert, update, delete on public.trip_updates to authenticated;
grant select, insert, delete on public.trip_packing_ticks to authenticated;
