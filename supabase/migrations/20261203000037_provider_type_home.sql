-- Mobile v2 Home (App Design 2: Home 1988:3862, See all 1989:3576 / 3724 / 3862 / 3974).
--
-- 1. provider_type on businesses (decision 2026-12-03): shop / solo_pro /
--    tour_company, backfilled from kind (venue -> shop, host -> solo_pro,
--    operator -> tour_company). `kind` stays so the business portal keeps
--    working; new rows get provider_type from kind unless they set it.
-- 2. Home discovery RPCs: providers (Popular near you, Top pros), group trips
--    (listings of tour companies with an upcoming departure) and Just for you
--    (listings ranked by the user's quiz badge, falling back to popular).
-- 3. Offer values for the app (placeholders until the final amounts are set):
--    first booking discount, invite reward Rs 1,000, recommend reward Rs 500.

-- ---------------------------------------------------------------------------
-- 1. provider_type
-- ---------------------------------------------------------------------------
create type public.provider_type as enum ('shop', 'solo_pro', 'tour_company');

create function private.provider_type_for(p_kind public.business_kind)
returns public.provider_type
language sql
immutable
set search_path = ''
as $$
  select case p_kind
    when 'venue' then 'shop'
    when 'host' then 'solo_pro'
    else 'tour_company'
  end::public.provider_type;
$$;

alter table public.businesses add column provider_type public.provider_type;
update public.businesses set provider_type = private.provider_type_for(kind);
alter table public.businesses alter column provider_type set not null;

comment on column public.businesses.provider_type is
  'Who sells: shop (registered business), solo_pro (independent person) or tour_company (runs Group Trips). Set from kind when not given.';

create index businesses_active_provider_type_idx on public.businesses (provider_type) where status = 'active';

-- New businesses (portal onboarding still sets only kind) and kind changes keep
-- provider_type in step, unless the same statement sets provider_type itself.
create function private.sync_provider_type()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.provider_type is null then
      new.provider_type := private.provider_type_for(new.kind);
    end if;
  elsif new.kind is distinct from old.kind and new.provider_type is not distinct from old.provider_type then
    new.provider_type := private.provider_type_for(new.kind);
  end if;
  return new;
end;
$$;

create trigger businesses_sync_provider_type
  before insert or update of kind, provider_type on public.businesses
  for each row execute function private.sync_provider_type();

-- ---------------------------------------------------------------------------
-- 2a. Providers: Popular near you (shops + solo pros) and Top pros (solo pros)
-- ---------------------------------------------------------------------------
-- p_types: which providers (default shops and solo pros).
-- p_category_slugs: only providers with a published listing in one of these
--   categories or in a child of these category groups.
-- p_open_now: only providers whose business hours cover the current local time.
-- p_sort: 'nearby' (default): nearest first with a location, else the city by
--   rating then bookings; 'rating': best rated first (Top pros).
create function public.discover_providers(
  p_types public.provider_type[] default null,
  p_category_slugs text[] default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_city text default null,
  p_open_now boolean default false,
  p_sort text default 'nearby',
  p_limit integer default 20
)
returns table (
  id uuid,
  slug text,
  name text,
  provider_type public.provider_type,
  tagline text,
  logo_url text,
  cover_url text,
  rating_avg numeric,
  rating_count integer,
  booking_count integer,
  is_verified boolean,
  currency text,
  area text,
  city text,
  category_name text,
  from_price integer,
  distance_km numeric,
  open_now boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with here as (
    select case
      when p_lat between -90 and 90 and p_lng between -180 and 180
        then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
    end as point
  ),
  providers as (
    select
      b.id,
      b.slug::text,
      b.name,
      b.provider_type,
      b.tagline,
      b.logo_url,
      coalesce(
        b.cover_url,
        (select ph.url from public.business_photos ph where ph.business_id = b.id order by ph.sort_order limit 1)
      ) as cover_url,
      b.rating_avg,
      b.rating_count,
      (select coalesce(sum(l.booking_count), 0)::integer from public.listings l
        where l.business_id = b.id and l.status = 'published') as booking_count,
      b.is_verified,
      b.currency::text,
      loc.area,
      loc.city,
      (
        select c.name from public.listings l join public.categories c on c.id = l.category_id
        where l.business_id = b.id and l.status = 'published'
        group by c.name order by count(*) desc, c.name limit 1
      ) as category_name,
      (select min(l.price_amount)::integer from public.listings l
        where l.business_id = b.id and l.status = 'published') as from_price,
      case when (select point from here) is not null and loc.geo is not null
        then round((extensions.st_distance(loc.geo, (select point from here)) / 1000)::numeric, 1)
      end as distance_km,
      exists (
        select 1 from public.business_hours h
        cross join lateral (select (now() at time zone b.timezone) as local_now) t
        where h.business_id = b.id
          and h.weekday = extract(dow from t.local_now) -- 0 = Sunday (business_hours)
          and case
            when h.closes_at > h.opens_at then t.local_now::time >= h.opens_at and t.local_now::time < h.closes_at
            else t.local_now::time >= h.opens_at or t.local_now::time < h.closes_at
          end
      ) as open_now
    from public.businesses b
    left join lateral (
      select bl.area, bl.city, bl.geo from public.business_locations bl
      where bl.business_id = b.id order by bl.is_primary desc, bl.created_at limit 1
    ) loc on true
    where b.status = 'active'
      and b.provider_type = any (coalesce(p_types, array['shop', 'solo_pro']::public.provider_type[]))
      and exists (
        select 1 from public.listings l
        left join public.categories c on c.id = l.category_id
        left join public.categories g on g.id = c.parent_id
        where l.business_id = b.id and l.status = 'published'
          and (p_category_slugs is null or c.slug::text = any (p_category_slugs) or g.slug::text = any (p_category_slugs))
      )
  )
  select p.id, p.slug, p.name, p.provider_type, p.tagline, p.logo_url, p.cover_url, p.rating_avg, p.rating_count,
         p.booking_count, p.is_verified, p.currency, p.area, p.city, p.category_name, p.from_price, p.distance_km, p.open_now
  from providers p
  where (not coalesce(p_open_now, false) or p.open_now)
    and ((select point from here) is not null or p_city is null or p.city = p_city)
  order by
    case when p_sort = 'rating' then p.rating_avg end desc nulls last,
    case when p_sort = 'rating' then p.rating_count end desc nulls last,
    case when p_sort <> 'rating' and (select point from here) is not null then p.distance_km end asc nulls last,
    round(p.rating_avg, 1) desc,
    p.booking_count desc,
    p.name
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

comment on function public.discover_providers is
  'Home "Popular near you" and "Top pros": active shops and solo pros with what their cards show.';

-- ---------------------------------------------------------------------------
-- 2b. Group Trips: tour companies' listings with an upcoming departure
-- ---------------------------------------------------------------------------
-- Until the Group Trips model lands (Phase 9), a trip is a published
-- experience of a tour company with an open slot that has seats left.
-- p_city: trips leaving from this city come first (not a filter).
-- p_this_month: only trips with a departure before the end of this month.
-- p_tag: only trips with this tag (e.g. 'north').
-- p_max_price: per person, minor units.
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
  seats_left integer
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
    s.starts_at, s.seats_left
  from public.listings l
  join public.businesses b on b.id = l.business_id
  cross join lateral (
    select sl.starts_at, (sl.capacity - sl.seats_booked) as seats_left
    from public.slots sl
    where sl.listing_id = l.id and sl.status = 'open' and sl.starts_at > now() and sl.capacity > sl.seats_booked
      and (not coalesce(p_this_month, false) or sl.starts_at < (select ends from month_end))
    order by sl.starts_at
    limit 1
  ) s
  where l.status = 'published'
    and l.type = 'experience'
    and b.status = 'active'
    and b.provider_type = 'tour_company'
    and (p_max_price is null or l.price_amount <= p_max_price)
    and (p_tag is null or exists (
      select 1 from public.listing_tags lt join public.tags t on t.id = lt.tag_id
      where lt.listing_id = l.id and t.slug::text = p_tag
    ))
  order by (p_city is not null and l.city = p_city) desc, l.popularity_score desc, s.starts_at, l.title
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

comment on function public.group_trips is
  'Home "Group Trips": tour companies'' published experiences with an upcoming departure and seats left.';

-- ---------------------------------------------------------------------------
-- 2c. Just for you: listings ranked by the user's quiz badge
-- ---------------------------------------------------------------------------
-- Affinity is the sum of the current badge's weights over the listing's tags
-- (0 for guests and users without a badge, so the list falls back to popular).
-- p_city: listings in this city come first. p_kind: 'shop', 'solo_pro' or
-- 'trips' (tour companies' experiences); null for all.
create function public.just_for_you(
  p_city text default null,
  p_kind text default null,
  p_limit integer default 20
)
returns table (
  id uuid,
  slug text,
  title text,
  type public.listing_type,
  cover_url text,
  price_amount integer,
  price_unit public.price_unit,
  currency text,
  duration_minutes integer,
  rating_avg numeric,
  rating_count integer,
  area text,
  city text,
  business_id uuid,
  business_slug text,
  business_name text,
  provider_type public.provider_type,
  affinity numeric,
  has_badge boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with badge as (
    select p.personality_badge_id as id from public.profiles p where p.id = (select auth.uid())
  ),
  scored as (
  select
    l.id, l.slug::text, l.title, l.type,
    (select m.url from public.listing_media m where m.listing_id = l.id order by m.sort_order limit 1) as cover_url,
    l.price_amount, l.price_unit, l.currency::text, l.duration_minutes, l.rating_avg, l.rating_count,
    coalesce(loc.area, primary_loc.area) as area,
    l.city,
    b.id as business_id, b.slug::text as business_slug, b.name as business_name, b.provider_type,
    coalesce((
      select sum(bt.weight) from public.listing_tags lt
      join public.badge_tags bt on bt.tag_id = lt.tag_id
      where lt.listing_id = l.id and bt.badge_id = (select id from badge)
    ), 0) as affinity,
    (select id from badge) is not null as has_badge,
    (p_city is not null and l.city = p_city) as in_city,
    l.popularity_score
  from public.listings l
  join public.businesses b on b.id = l.business_id
  left join public.business_locations loc on loc.id = l.location_id
  left join lateral (
    select bl.area from public.business_locations bl
    where bl.business_id = b.id order by bl.is_primary desc, bl.created_at limit 1
  ) primary_loc on true
  where l.status = 'published'
    and b.status = 'active'
    and (
      p_kind is null
      or (p_kind = 'shop' and b.provider_type = 'shop')
      or (p_kind = 'solo_pro' and b.provider_type = 'solo_pro')
      or (p_kind = 'trips' and b.provider_type = 'tour_company' and l.type = 'experience')
    )
    -- Tour companies' private extras (gear rental, private guide) aren't picks.
    and not (b.provider_type = 'tour_company' and l.type = 'service')
  ),
  -- Mix the list: one listing per business first, and shops, solo pros and
  -- trips take turns, each best first (city, badge affinity, popularity).
  ranked as (
    select s.*,
      row_number() over (partition by s.business_id order by s.in_city desc, s.affinity desc, s.popularity_score desc, s.title) as per_business
    from scored s
  ),
  turns as (
    select r.*,
      row_number() over (
        partition by r.provider_type, r.per_business = 1
        order by r.in_city desc, r.affinity desc, r.popularity_score desc, r.title
      ) as turn
    from ranked r
  )
  select t.id, t.slug, t.title, t.type, t.cover_url, t.price_amount, t.price_unit, t.currency, t.duration_minutes,
    t.rating_avg, t.rating_count, t.area, t.city, t.business_id, t.business_slug, t.business_name, t.provider_type,
    t.affinity, t.has_badge
  from turns t
  order by
    t.in_city desc,
    (t.per_business = 1) desc,
    t.turn,
    t.affinity desc,
    t.popularity_score desc,
    t.title
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

comment on function public.just_for_you is
  'Home "Just for you": listings ranked by the user''s quiz badge, then popularity (guests get popular), mixing shops, solo pros and trips and one listing per business first.';

revoke execute on function public.discover_providers from public;
revoke execute on function public.group_trips from public;
revoke execute on function public.just_for_you from public;
grant execute on function public.discover_providers to anon, authenticated, service_role;
grant execute on function public.group_trips to anon, authenticated, service_role;
grant execute on function public.just_for_you to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Offer values (read by the app; final amounts are still an open decision)
-- ---------------------------------------------------------------------------
insert into public.platform_settings (key, value, description, is_public) values
  ('offers.first_booking_discount_pct', '60', 'Placeholder offer: "up to N% off" a first booking.', true),
  ('referrals.reward_amount', '100000', 'Invite friends: what the friend and the referrer each get, PKR minor units.', true),
  ('recommendations.reward_amount', '50000', 'Recommend a place: credit when a recommended place joins, PKR minor units.', true)
on conflict (key) do update set value = excluded.value, description = excluded.description, is_public = excluded.is_public;
