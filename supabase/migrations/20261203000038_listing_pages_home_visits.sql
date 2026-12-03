-- Mobile v2 listing pages (App Design 2: Business details 1990:3572, Solo pro
-- profile 1991:3898, Write a review 1991:3827).
--
-- 1. Home visits (decided 2026-12-03): a solo pro (or any provider) can come
--    to the customer. `businesses.comes_to_you` is the provider default;
--    `listings.comes_to_you` overrides it per service (null = follow the
--    provider). The service area is either named areas in the provider's city
--    (`service_areas`) or a radius in km around their base location
--    (`service_radius_km`), not both. The booking flow asks for the address
--    when the service is a home visit (Phase 6); the business portal setting
--    comes later.
-- 2. Review quick tags ("On time", "Friendly", "Clean", "Good value").
-- 3. discover_providers returns comes_to_you, so solo pro subtitles on Home
--    and See all can say "Home visits" (1989:3576).

-- ---------------------------------------------------------------------------
-- 1. Home visits
-- ---------------------------------------------------------------------------
alter table public.businesses
  add column comes_to_you boolean not null default false,
  add column service_areas text[] not null default '{}',
  add column service_radius_km numeric(4, 1),
  add constraint businesses_service_radius_check
    check (service_radius_km is null or service_radius_km > 0 and service_radius_km <= 50),
  add constraint businesses_service_areas_check
    check (cardinality(service_areas) <= 30 and array_position(service_areas, null) is null),
  add constraint businesses_service_area_one_kind_check
    check (service_radius_km is null or cardinality(service_areas) = 0);

comment on column public.businesses.comes_to_you is
  'Home visits: the provider comes to the customer by default ("Comes to you"). Services can override it (listings.comes_to_you).';
comment on column public.businesses.service_areas is
  'Home visits: named areas (in the provider''s city) they travel to. Empty when the area is a radius or not set.';
comment on column public.businesses.service_radius_km is
  'Home visits: how far (km) from their base location they travel. Null when the area is named areas or not set.';

create index businesses_active_comes_to_you_idx on public.businesses (provider_type) where status = 'active' and comes_to_you;

alter table public.listings add column comes_to_you boolean;

comment on column public.listings.comes_to_you is
  'Home visit override for this service: true (at the customer''s place), false (at the provider''s place) or null (follow businesses.comes_to_you).';

-- ---------------------------------------------------------------------------
-- 2. Review quick tags
-- ---------------------------------------------------------------------------
alter table public.reviews
  add column tags text[] not null default '{}',
  add constraint reviews_tags_check
    check (tags <@ array['on_time', 'friendly', 'clean', 'good_value']::text[] and cardinality(tags) <= 4);

comment on column public.reviews.tags is
  'Quick tags picked on Write a review: on_time, friendly, clean, good_value.';

-- ---------------------------------------------------------------------------
-- 3. discover_providers with comes_to_you (the return type changes, so the
--    function is dropped and created again with the same body plus the column)
-- ---------------------------------------------------------------------------
drop function public.discover_providers(public.provider_type[], text[], double precision, double precision, text, boolean, text, integer);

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
  open_now boolean,
  comes_to_you boolean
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
      b.comes_to_you,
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
         p.booking_count, p.is_verified, p.currency, p.area, p.city, p.category_name, p.from_price, p.distance_km, p.open_now,
         p.comes_to_you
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
  'Home "Popular near you" and "Top pros": active shops and solo pros with what their cards show (including home visits).';

revoke execute on function public.discover_providers from public;
grant execute on function public.discover_providers to anon, authenticated, service_role;
