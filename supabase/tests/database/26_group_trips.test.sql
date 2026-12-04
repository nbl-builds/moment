-- Group Trips (Phase 9): trips list, departures, booking seats solo and with a
-- group (8c split), the hosted trip group, host updates and packing ticks.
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

-- Seed: Ali (...99) has 1 seat on Hunza (6011) with 8 others, 12 of 20 booked.
-- Uni Friends (...7100-11): Ali, Hamza (...21), Fatima (...22), Usman (...25);
-- its "Naran weekend" plan (...7400-02) has Naran (6012) as an option.
-- Sana (...23) is a Hunza traveller; Northern Trails' owner is ...0041.
create temp table t (k text primary key, v uuid);
grant all on t to authenticated;
insert into t
select 'hunza_slot', s.id from public.slots s
where s.listing_id = '00000000-0000-4000-e000-000000006011'
  and exists (select 1 from public.bookings b where b.slot_id = s.id and b.consumer_id = '00000000-0000-4000-a000-000000000099');
insert into t select 'hunza_group', g.id from public.groups g where g.trip_slot_id = (select v from t where k = 'hunza_slot');
insert into t
select k, id from (
  select 'naran_slot' k, s.id from public.slots s
  where s.listing_id = '00000000-0000-4000-e000-000000006012' and s.starts_at > now() + interval '2 days' and s.status = 'open'
  order by s.starts_at limit 1) x;
insert into t
select k, id from (
  select 'ratti_slot' k, s.id from public.slots s
  where s.listing_id = '00000000-0000-4000-e000-000000007011' and s.starts_at > now() + interval '2 days' and s.status = 'open'
  order by s.starts_at limit 1) x;

select has_table('public', 'trip_updates', 'trip_updates exists');
select has_table('public', 'trip_packing_ticks', 'trip_packing_ticks exists');
select has_column('public', 'listing_itinerary_steps', 'day_from', 'itinerary steps have days');
select has_column('public', 'bookings', 'payer_mode', 'bookings keep who pays');

-- Guests browse trips and departures.
select pg_temp.logout();
set local role anon;
select ok((select count(*) from public.group_trips()) > 0, 'guests see group trips');
select ok(
  (select count(*) from public.group_trips() where id = '00000000-0000-4000-e000-000000007011') > 0,
  'solo guides'' group trips are listed');
select is(
  (select (public.trip_departures('00000000-0000-4000-e000-000000006011') ->> 'trips_run')::int),
  62, 'trips run counts past departures');
select pg_temp.logout();

-- The trip group: travellers read it, others don't.
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select is((select count(*)::int from public.groups where id = (select v from t where k = 'hunza_group')), 1, 'a traveller sees the trip group');
select ok((select count(*) from public.trip_updates where group_id = (select v from t where k = 'hunza_group')) >= 3, 'and its updates');
select is((select count(*)::int from public.my_trip_groups()), 1, 'my_trip_groups lists the Hunza trip');
select throws_ok(
  $$ insert into public.trip_updates (group_id, body) values ((select v from t where k = 'hunza_group'), 'Hi from a traveller') $$,
  '42501', null, 'travellers cannot post host updates');
select lives_ok(
  $$ insert into public.trip_packing_ticks (group_id, user_id, item) values ((select v from t where k = 'hunza_group'), '00000000-0000-4000-a000-000000000099', 'Power bank') $$,
  'a traveller ticks an item');
select is((select count(*)::int from public.trip_packing_ticks where group_id = (select v from t where k = 'hunza_group')), 3, 'and sees only their own ticks');

select pg_temp.login('00000000-0000-4000-a000-000000000041');
select lives_ok(
  $$ insert into public.trip_updates (group_id, body, pinned) values ((select v from t where k = 'hunza_group'), 'Weather looks clear', false) $$,
  'the host posts an update');
select is((select count(*)::int from public.trip_packing_ticks), 0, 'the host does not see travellers'' ticks');
select throws_ok(
  $$ update public.groups set trip_slot_id = null where id = (select v from t where k = 'hunza_group') $$,
  '42501', null, 'even the host cannot unlink the trip group from its trip');

select pg_temp.login('00000000-0000-4000-a000-000000000005');
select is((select count(*)::int from public.groups where id = (select v from t where k = 'hunza_group')), 0, 'outsiders do not see the trip group');
select is((select count(*)::int from public.trip_updates where group_id = (select v from t where k = 'hunza_group')), 0, 'or its updates');

-- Double booking the same departure.
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select throws_ok(
  $$ select public.book_trip_seats((select v from t where k = 'hunza_slot'), 1) $$,
  '23505', null, 'no second booking on a departure I already have seats on');

-- Solo booking on Ratti Gali.
select lives_ok(
  $$ insert into t select 'solo', (public.book_trip_seats((select v from t where k = 'ratti_slot'), 2, null, null, null, 'test-solo') ->> 'booking_id')::uuid $$,
  'book 2 seats just for me');
select is(
  (select guest_count from public.bookings where id = (select v from t where k = 'solo')),
  2, 'the booking holds 2 seats');
select is(
  (public.book_trip_seats((select v from t where k = 'ratti_slot'), 2, null, null, null, 'test-solo') ->> 'booking_id')::uuid,
  (select v from t where k = 'solo'), 'the same key returns the same booking');
select ok(
  exists (select 1 from public.group_members gm join public.groups g on g.id = gm.group_id
          where g.trip_slot_id = (select v from t where k = 'ratti_slot') and gm.user_id = '00000000-0000-4000-a000-000000000099' and gm.status = 'active'),
  'the booker joins the hosted trip group');

-- Naran with Uni Friends, each pays: joins the existing Naran weekend plan.
select lives_ok(
  $$ insert into t select 'grp', (public.book_trip_seats((select v from t where k = 'naran_slot'), 4, '00000000-0000-4000-7100-000000000011', 'each', null, 'test-group') ->> 'plan_id')::uuid $$,
  'book 4 seats with Uni Friends');
select is((select v from t where k = 'grp'), '00000000-0000-4000-7400-000000000002'::uuid, 'the trip goes on the group''s Naran plan');
select is(
  (select count(*)::int from public.group_plan_shares sh join public.group_plan_splits sp on sp.id = sh.split_id where sp.plan_id = (select v from t where k = 'grp')),
  4, 'each person gets a share');
select is(
  (select b.payer_mode from public.bookings b join public.group_plan_splits sp on sp.booking_id = b.id where sp.plan_id = (select v from t where k = 'grp')),
  'each', 'the booking keeps the payer mode');
select ok(
  not exists (select 1 from public.group_members gm join public.groups g on g.id = gm.group_id
              where g.trip_slot_id = (select v from t where k = 'naran_slot') and gm.user_id = '00000000-0000-4000-a000-000000000021'),
  'friends are not in the trip group before paying');

-- Hamza pays his share and joins.
select pg_temp.login('00000000-0000-4000-a000-000000000021');
select lives_ok(
  $$ select public.pay_group_plan_share((select v from t where k = 'grp'), null, 'mock', 'TEST-1') $$,
  'Hamza pays his share');
select ok(
  exists (select 1 from public.group_members gm join public.groups g on g.id = gm.group_id
          where g.trip_slot_id = (select v from t where k = 'naran_slot') and gm.user_id = '00000000-0000-4000-a000-000000000021' and gm.status = 'active'),
  'and joins the trip group');

select * from finish();
rollback;
