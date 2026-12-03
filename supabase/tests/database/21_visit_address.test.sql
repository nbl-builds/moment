-- Booking flow v2: the visit address for home-visit services (create_bookings).
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;
create function pg_temp.listing(p_slug text) returns uuid language sql as $$
  select id from public.listings where slug = p_slug;
$$;
create function pg_temp.free_time(p_listing uuid, p_from int default 1) returns timestamptz language sql as $$
  select t.starts_at from generate_series(p_from, p_from + 13) d
  cross join lateral public.get_available_times(p_listing, (now() at time zone 'Asia/Karachi')::date + d) t
  order by t.starts_at limit 1;
$$;
create function pg_temp.cart(p_slug text) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('listing_id', pg_temp.listing(p_slug), 'starts_at', pg_temp.free_time(pg_temp.listing(p_slug))));
$$;

select has_column('public', 'bookings', 'visit_area', 'bookings keep the visit area');
select has_column('public', 'bookings', 'visit_address', 'bookings keep the visit address');
select isnt(pg_temp.free_time(pg_temp.listing('ayesha-party-makeup')), null, 'Ayesha has a free time to book');

-- Ayesha (seeded) comes to F-10, F-11, F-7, E-11 and G-11.
select pg_temp.login('00000000-0000-4000-a000-000000000099');

select throws_ok(
  format($$ select * from public.create_bookings(%L::jsonb) $$, pg_temp.cart('ayesha-party-makeup')),
  '22023', null, 'a home visit needs an address');
select throws_ok(
  format($$ select * from public.create_bookings(%L::jsonb, p_visit_area => 'Bahria Town', p_visit_address => 'House 12, Street 4') $$, pg_temp.cart('ayesha-party-makeup')),
  '22023', null, 'an area the pro does not come to is refused');

select is(
  (select visit_area || ' / ' || visit_address from public.create_bookings(
    pg_temp.cart('ayesha-party-makeup'), p_visit_area => 'f-10', p_visit_address => ' House 12, Street 4 ', p_idempotency_key => 'visit-test-1')),
  'f-10 / House 12, Street 4', 'the address is saved on the booking (area matched without case)');

select is(
  (select count(*)::int from public.create_bookings(
    pg_temp.cart('ayesha-party-makeup'), p_visit_area => 'f-10', p_visit_address => ' House 12, Street 4 ', p_idempotency_key => 'visit-test-1')),
  1, 'a retry returns the same booking');

-- A service at the shop: the address is ignored.
select is(
  (select visit_address from public.create_bookings(
    pg_temp.cart('swedish-massage'), p_visit_area => 'F-10', p_visit_address => 'House 12, Street 4', p_idempotency_key => 'visit-test-2')),
  null, 'services at the provider keep no address');

select pg_temp.logout();

select throws_ok(
  $$ update public.bookings set visit_area = 'F-10', visit_address = null where id = (select id from public.bookings limit 1) $$,
  '23514', null, 'area and address go together');

select * from finish();
rollback;
