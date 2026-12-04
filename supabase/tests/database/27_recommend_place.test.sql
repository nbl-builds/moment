-- Recommend a place v2: type, area and Instagram handle; city optional.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

select has_column('public', 'place_recommendations', 'provider_type', 'recommendations say business or solo pro');
select has_column('public', 'place_recommendations', 'area', 'recommendations keep the Where text');
select has_column('public', 'place_recommendations', 'contact_handle', 'recommendations keep an Instagram handle');
select col_is_null('public', 'place_recommendations', 'city', 'city is optional now');

select pg_temp.login('00000000-0000-4000-a000-000000000099');

select lives_ok(
  $$ insert into public.place_recommendations (user_id, provider_type, name, area, contact_handle)
     values ('00000000-0000-4000-a000-000000000099', 'solo_pro', 'Ayesha makeup', 'DHA Phase 5', '@ayesha.mua') $$,
  'a v2 recommendation needs no city');
select throws_ok(
  $$ insert into public.place_recommendations (user_id, provider_type, name)
     values ('00000000-0000-4000-a000-000000000099', 'shop', 'Nowhere spa') $$,
  '23514', null, 'a recommendation needs a city or an area');
select throws_ok(
  $$ insert into public.place_recommendations (user_id, provider_type, name, area)
     values ('00000000-0000-4000-a000-000000000099', 'tour_company', 'Hunza tours', 'Karimabad') $$,
  '23514', null, 'only business (shop) or solo pro');
select throws_ok(
  $$ insert into public.place_recommendations (user_id, provider_type, name, area, status)
     values ('00000000-0000-4000-a000-000000000099', 'shop', 'Sneaky spa', 'F-7', 'onboarded') $$,
  '42501', null, 'people still cannot set the status');

-- Someone else cannot read it.
select pg_temp.login('00000000-0000-4000-a000-000000000005');
select is((select count(*)::int from public.place_recommendations where name = 'Ayesha makeup'), 0, 'others cannot read your recommendation');

select * from finish();
rollback;
