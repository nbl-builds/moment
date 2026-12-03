-- Mobile v2 booking flow (App Design 2, Confirm booking 1993:3570): the
-- address step for home visits (decided 2026-12-03, Phase 5 plan).
--
-- When a booked service is a home visit (`listings.comes_to_you`, or the
-- provider's `businesses.comes_to_you` when the listing doesn't say), the
-- customer says where the pro should come. The address is stored on each
-- booking of the visit, so the provider sees it with the booking.
--
-- Service area: a provider with named areas (`service_areas`) only comes to
-- those areas, so the area must be one of them (checked here). A provider
-- with a radius (`service_radius_km`) is checked by the customer in the app
-- ("within 8 km of G-11"): there are no maps or geocoding yet, so the server
-- cannot measure the distance.

alter table public.bookings
  add column visit_area text,
  add column visit_address text,
  add constraint bookings_visit_area_check
    check (visit_area is null or char_length(btrim(visit_area)) between 1 and 80),
  add constraint bookings_visit_address_check
    check (visit_address is null or char_length(btrim(visit_address)) between 5 and 300),
  add constraint bookings_visit_both_check
    check ((visit_area is null) = (visit_address is null));

comment on column public.bookings.visit_area is
  'Home visits: the area the pro comes to (one of businesses.service_areas when the provider names areas). Null when the customer goes to the provider.';
comment on column public.bookings.visit_address is
  'Home visits: house, street and directions for the pro. Null when the customer goes to the provider.';

-- ---------------------------------------------------------------------------
-- create_bookings: same as before (20261124000024_booking_flow.sql), plus the
-- visit address for carts with home-visit services.
-- ---------------------------------------------------------------------------
drop function public.create_bookings(jsonb, text, text, text, text, public.booking_source);

create function public.create_bookings(
  p_bookings jsonb,
  p_coupon_code text default null,
  p_notes text default null,
  p_idempotency_key text default null,
  p_contact_phone text default null,
  p_source public.booking_source default 'app',
  p_visit_area text default null,
  p_visit_address text default null
)
returns setof public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := jsonb_array_length(coalesce(p_bookings, '[]'::jsonb));
  v_coupon_index integer := -1;
  v_best integer := -1;
  v_subtotal integer;
  v_listing public.listings;
  v_business public.businesses;
  v_home boolean[] := '{}';
  v_area text := nullif(btrim(coalesce(p_visit_area, '')), '');
  v_address text := nullif(btrim(coalesce(p_visit_address, '')), '');
  v_row public.bookings;
  v_el jsonb;
  i integer;
begin
  if v_count = 0 then
    raise exception 'Add a service to book' using errcode = '22023';
  end if;
  if v_count > 10 then
    raise exception 'Book up to 10 services at a time' using errcode = '22023';
  end if;

  -- Which services are home visits, and is the address good for them?
  for i in 0 .. v_count - 1 loop
    v_el := p_bookings -> i;
    select * into v_listing from public.listings where id = (v_el ->> 'listing_id')::uuid;
    select * into v_business from public.businesses where id = v_listing.business_id;
    v_home := v_home || coalesce(v_listing.comes_to_you, v_business.comes_to_you, false);
    if v_home[i + 1] then
      if v_area is null or v_address is null then
        raise exception 'Add the address where % should come', v_business.name using errcode = '22023';
      end if;
      if cardinality(v_business.service_areas) > 0
         and not exists (select 1 from unnest(v_business.service_areas) a where lower(a) = lower(v_area)) then
        raise exception '% doesn''t come to %. Pick one of their areas.', v_business.name, v_area using errcode = '22023';
      end if;
    end if;
  end loop;

  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    for i in 0 .. v_count - 1 loop
      v_el := p_bookings -> i;
      select * into v_listing from public.listings where id = (v_el ->> 'listing_id')::uuid;
      v_subtotal := private.booking_subtotal(v_listing, 1, v_el -> 'items', false);
      if v_subtotal > v_best then
        v_best := v_subtotal;
        v_coupon_index := i;
      end if;
    end loop;
  end if;

  for i in 0 .. v_count - 1 loop
    v_el := p_bookings -> i;
    for v_row in
      select * from public.create_booking(
        p_listing_id => (v_el ->> 'listing_id')::uuid,
        p_starts_at => (v_el ->> 'starts_at')::timestamptz,
        p_staff_id => (v_el ->> 'staff_id')::uuid,
        p_guest_count => 1,
        p_items => case when jsonb_typeof(v_el -> 'items') = 'array' then v_el -> 'items' end,
        p_coupon_code => case when i = v_coupon_index then p_coupon_code end,
        p_notes => p_notes,
        p_source => p_source,
        p_idempotency_key => case when p_idempotency_key is not null then p_idempotency_key || ':' || i end,
        p_contact_phone => p_contact_phone
      )
    loop
      -- A retry with the same idempotency key returns the stored row as it is.
      if v_home[i + 1] and v_row.visit_address is null then
        update public.bookings
        set visit_area = v_area, visit_address = v_address
        where id = v_row.id
        returning * into v_row;
      end if;
      return next v_row;
    end loop;
  end loop;
end;
$$;

revoke execute on function public.create_bookings(jsonb, text, text, text, text, public.booking_source, text, text) from public, anon;
grant execute on function public.create_bookings(jsonb, text, text, text, text, public.booking_source, text, text) to authenticated, service_role;
