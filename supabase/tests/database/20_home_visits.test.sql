-- Listing pages v2: home visits on providers and services, review quick tags,
-- and discover_providers returning comes_to_you.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select has_column('public', 'businesses', 'comes_to_you', 'businesses have a comes to you flag');
select has_column('public', 'businesses', 'service_areas', 'businesses have named service areas');
select has_column('public', 'businesses', 'service_radius_km', 'businesses have a service radius');
select has_column('public', 'listings', 'comes_to_you', 'listings have a home visit override');
select has_column('public', 'reviews', 'tags', 'reviews have quick tags');
select col_not_null('public', 'businesses', 'comes_to_you', 'comes_to_you is never null on businesses');
select col_is_null('public', 'listings', 'comes_to_you', 'a listing may follow its provider (null)');

insert into public.businesses (id, slug, name, kind, status) values
  ('99999999-0000-4000-b000-000000000020', 'home-visit-test', 'Home Visit Test', 'host', 'active');

select is((select comes_to_you from public.businesses where id = '99999999-0000-4000-b000-000000000020'), false, 'providers do not come to you by default');

select lives_ok(
  $$ update public.businesses set comes_to_you = true, service_radius_km = 8 where id = '99999999-0000-4000-b000-000000000020' $$,
  'a radius service area');
select lives_ok(
  $$ update public.businesses set service_radius_km = null, service_areas = '{F-10,F-11}' where id = '99999999-0000-4000-b000-000000000020' $$,
  'a named-areas service area');
select throws_ok(
  $$ update public.businesses set service_radius_km = 5 where id = '99999999-0000-4000-b000-000000000020' $$,
  '23514', null, 'areas and a radius together are refused');
select throws_ok(
  $$ update public.businesses set service_areas = '{}', service_radius_km = 80 where id = '99999999-0000-4000-b000-000000000020' $$,
  '23514', null, 'the radius is at most 50 km');
select throws_ok(
  $$ update public.businesses set service_areas = array['F-10', null] where id = '99999999-0000-4000-b000-000000000020' $$,
  '23514', null, 'no empty area names');

select throws_ok(
  $$ update public.reviews set tags = '{rude}' where id = (select id from public.reviews limit 1) $$,
  '23514', null, 'only the known review tags');
select lives_ok(
  $$ update public.reviews set tags = '{on_time,friendly}' where id = (select id from public.reviews limit 1) $$,
  'known review tags are kept');

-- Seeded solo pros (v2_providers_home_visits.sql): Ayesha comes to you, Hamza does not.
select is(
  (select comes_to_you from public.discover_providers(p_types => array['solo_pro']::public.provider_type[], p_limit => 100) where slug = 'ayesha-khan'),
  true, 'discover_providers says a solo pro comes to you');
select is(
  (select comes_to_you from public.discover_providers(p_types => array['solo_pro']::public.provider_type[], p_limit => 100) where slug = 'hamza-raza'),
  false, 'and that one does not');

select * from finish();
rollback;
