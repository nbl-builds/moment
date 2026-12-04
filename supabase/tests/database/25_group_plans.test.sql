-- Groups v2 part c: plans, options and votes, deciding, the group booking and
-- split payment (mocked), and the checklist.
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

-- Uni Friends (...7100-11): Ali (...99, owner), Hamza (...21), Fatima (...22), Usman (...25).
-- Seed plans: 1 trek booked (Hamza booked, Ali and Usman owe), 2 Naran decided,
-- 3 food night voting, 4 Hunza completed. Sana (...23) is not in the group.
select has_table('public', 'group_plans', 'group_plans exists');
select has_table('public', 'group_plan_shares', 'group_plan_shares exists');

select pg_temp.login('00000000-0000-4000-a000-000000000023');
select is((select count(*)::int from public.group_plans), 0, 'outsiders see no plans');
select is((select count(*)::int from public.group_plan_tasks), 0, 'or their checklists');
select is((select count(*)::int from public.group_plan_shares), 0, 'or who paid');
select throws_ok(
  $$ select public.create_group_plan('00000000-0000-4000-7100-000000000011', 'trip', 'Sneaky trip') $$,
  '42501', null, 'outsiders cannot make plans');

select pg_temp.login('00000000-0000-4000-a000-000000000099');
select is((select count(*)::int from public.group_plans where group_id = '00000000-0000-4000-7100-000000000011'), 4, 'members see the group''s plans');
select throws_ok(
  $$ insert into public.group_plans (group_id, kind, title) values ('00000000-0000-4000-7100-000000000011', 'trip', 'Direct') $$,
  '42501', null, 'plans are only made through create_group_plan');

-- Voting on the food night.
select lives_ok(
  $$ insert into public.group_plan_votes (plan_id, user_id, option_id)
     values ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-7410-000000000004') $$,
  'a member votes for an option');
select lives_ok(
  $$ update public.group_plan_votes set option_id = '00000000-0000-4000-7410-000000000005'
     where plan_id = '00000000-0000-4000-7400-000000000003' and user_id = '00000000-0000-4000-a000-000000000099' $$,
  'and changes it');
select throws_ok(
  $$ insert into public.group_plan_votes (plan_id, user_id, option_id)
     values ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-7410-000000000004') $$,
  '23505', null, 'one vote per member and plan');
select throws_ok(
  $$ update public.group_plan_votes set option_id = '00000000-0000-4000-7410-000000000002'
     where plan_id = '00000000-0000-4000-7400-000000000003' and user_id = '00000000-0000-4000-a000-000000000099' $$,
  '23503', null, 'only for this plan''s options');
select throws_ok(
  $$ insert into public.group_plan_votes (plan_id, user_id, option_id)
     values ('00000000-0000-4000-7400-000000000002', '00000000-0000-4000-a000-000000000025', '00000000-0000-4000-7410-000000000002') $$,
  '42501', null, 'not as someone else');
select lives_ok(
  $$ insert into public.group_plan_options (plan_id, listing_id, added_by)
     values ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-e000-000000000011', '00000000-0000-4000-a000-000000000099') $$,
  'a member adds an option to the shortlist');

select pg_temp.login('00000000-0000-4000-a000-000000000021');
select throws_ok(
  $$ select public.decide_group_plan_option('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-7410-000000000004') $$,
  '42501', null, 'a member who did not make the plan cannot decide');

select pg_temp.login('00000000-0000-4000-a000-000000000099');
select lives_ok(
  $$ select public.decide_group_plan_option('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-7410-000000000004') $$,
  'an admin decides');
update public.group_plan_votes set option_id = '00000000-0000-4000-7410-000000000004'
where plan_id = '00000000-0000-4000-7400-000000000003' and user_id = '00000000-0000-4000-a000-000000000099';
select is(
  (select option_id from public.group_plan_votes where plan_id = '00000000-0000-4000-7400-000000000003' and user_id = '00000000-0000-4000-a000-000000000099'),
  '00000000-0000-4000-7410-000000000005'::uuid, 'votes close once decided');

-- Create plan, from the decided Naran suggestion, with a packing checklist.
create temp table t_ids (k text primary key, id uuid);
grant all on t_ids to authenticated;
insert into t_ids
select 'from_suggestion', public.create_group_plan(
  '00000000-0000-4000-7100-000000000011', 'trip', 'Naran again', 'Naran', current_date + 40, current_date + 42,
  array['00000000-0000-4000-a000-000000000021']::uuid[], true, null, '00000000-0000-4000-7200-000000000001');
select is((select count(*)::int from public.group_plan_people where plan_id = (select id from t_ids where k = 'from_suggestion')), 2, 'who is coming: the people picked and the creator');
select ok((select decided_option_id is not null from public.group_plans where id = (select id from t_ids where k = 'from_suggestion')), 'a decided suggestion becomes the decided option');
select is((select count(*)::int from public.group_plan_tasks where plan_id = (select id from t_ids where k = 'from_suggestion')), 6, 'with a starter packing checklist');
select throws_ok(
  $$ select public.create_group_plan('00000000-0000-4000-7100-000000000011', 'trip', 'Backwards', null, current_date + 5, current_date + 2) $$,
  '22023', null, 'the end date cannot be before the start');

-- Group booking: book the Naran session for the group, then link it.
insert into t_ids
select 'booking', (public.create_booking(
  p_listing_id => '00000000-0000-4000-e000-000000006012',
  p_slot_id => (select s.id from public.slots s where s.listing_id = '00000000-0000-4000-e000-000000006012' and s.status = 'open' and s.starts_at > now() + interval '2 days' order by s.starts_at limit 1),
  p_guest_count => 4,
  p_group_id => '00000000-0000-4000-7100-000000000011'
)).id;
insert into t_ids
select 'solo', (public.create_booking(
  p_listing_id => '00000000-0000-4000-e000-000000006012',
  p_slot_id => (select s.id from public.slots s where s.listing_id = '00000000-0000-4000-e000-000000006012' and s.status = 'open' and s.starts_at > now() + interval '2 days' order by s.starts_at limit 1),
  p_guest_count => 1
)).id;
select throws_ok(
  $$ select public.link_group_plan_booking('00000000-0000-4000-7400-000000000002', (select id from t_ids where k = 'solo')) $$,
  '22023', null, 'only a booking made with the group links to a plan');
select lives_ok(
  $$ select public.link_group_plan_booking('00000000-0000-4000-7400-000000000002', (select id from t_ids where k = 'booking')) $$,
  'link the group booking');
select is((select status::text from public.group_plans where id = '00000000-0000-4000-7400-000000000002'), 'booked', 'the plan is booked');
select is(
  (select count(*)::int from public.group_plan_shares s join public.group_plan_splits sp on sp.id = s.split_id
   where sp.plan_id = '00000000-0000-4000-7400-000000000002' and s.status = 'pending'),
  4, 'everyone going gets a share to pay');
select is(
  (select sum(s.amount)::int from public.group_plan_shares s join public.group_plan_splits sp on sp.id = s.split_id
   where sp.plan_id = '00000000-0000-4000-7400-000000000002'),
  (select total_amount from public.bookings where id = (select id from t_ids where k = 'booking')),
  'the shares add up to the booking');
select throws_ok(
  $$ select public.link_group_plan_booking('00000000-0000-4000-7400-000000000002', (select id from t_ids where k = 'booking')) $$,
  '22023', null, 'a plan is booked once');

-- Split payment on the trek: custom amounts, then paying.
select pg_temp.login('00000000-0000-4000-a000-000000000022');
select throws_ok(
  $$ select public.set_group_plan_split('00000000-0000-4000-7400-000000000001', 'equal') $$,
  '42501', null, 'only the booker or an admin changes the split');
select throws_ok(
  $$ select public.pay_group_plan_share('00000000-0000-4000-7400-000000000001', '00000000-0000-4000-a000-000000000025') $$,
  '42501', null, 'members cannot cover someone else');
select throws_ok(
  $$ select public.pay_group_plan_share('00000000-0000-4000-7400-000000000001') $$,
  'P0002', null, 'nothing to pay once paid');

select pg_temp.login('00000000-0000-4000-a000-000000000021');
select throws_ok(
  $$ select public.set_group_plan_split('00000000-0000-4000-7400-000000000001', 'custom',
       '{"00000000-0000-4000-a000-000000000099": 3000000, "00000000-0000-4000-a000-000000000025": 2000000}') $$,
  '22023', null, 'custom amounts must add up to what is owed');
select lives_ok(
  $$ select public.set_group_plan_split('00000000-0000-4000-7400-000000000001', 'custom',
       '{"00000000-0000-4000-a000-000000000099": 3000000, "00000000-0000-4000-a000-000000000025": 2600000}') $$,
  'the booker sets custom amounts');
select is(
  (select amount from public.group_plan_shares where split_id = '00000000-0000-4000-7430-000000000001' and user_id = '00000000-0000-4000-a000-000000000099'),
  3000000, 'Ali now owes Rs 30,000');

select pg_temp.login('00000000-0000-4000-a000-000000000099');
select lives_ok($$ select public.pay_group_plan_share('00000000-0000-4000-7400-000000000001') $$, 'pay my share (mock)');
select is(
  (select count(*)::int from public.group_plan_shares where split_id = '00000000-0000-4000-7430-000000000001' and status = 'paid'),
  3, '3 of 4 paid');
select lives_ok(
  $$ select public.pay_group_plan_share('00000000-0000-4000-7400-000000000001', '00000000-0000-4000-a000-000000000025') $$,
  'an admin covers the last share');
select is(
  (select paid_by from public.group_plan_shares where split_id = '00000000-0000-4000-7430-000000000001' and user_id = '00000000-0000-4000-a000-000000000025'),
  '00000000-0000-4000-a000-000000000099'::uuid, 'who covered it is kept');
select pg_temp.logout();
select is((select payment_status::text from public.bookings where id = '00000000-0000-4000-8000-000000000501'), 'paid', 'all paid: the booking is paid');

-- Checklist.
select pg_temp.login('00000000-0000-4000-a000-000000000025');
select lives_ok(
  $$ update public.group_plan_tasks set done_at = now() where plan_id = '00000000-0000-4000-7400-000000000001' and title = 'Warm jacket' $$,
  'a member ticks a task');
select is(
  (select done_by from public.group_plan_tasks where plan_id = '00000000-0000-4000-7400-000000000001' and title = 'Warm jacket'),
  '00000000-0000-4000-a000-000000000025'::uuid, 'done by is who ticked it');
select lives_ok(
  $$ update public.group_plan_tasks set assignee_id = '00000000-0000-4000-a000-000000000025' where plan_id = '00000000-0000-4000-7400-000000000001' and title = 'Sleeping bags' $$,
  'take an unassigned task');
select throws_ok(
  $$ update public.group_plan_tasks set assignee_id = '00000000-0000-4000-a000-000000000023' where plan_id = '00000000-0000-4000-7400-000000000001' and title = 'Sleeping bags' $$,
  '22023', null, 'only people in the group get tasks');
select lives_ok(
  $$ insert into public.group_plan_tasks (plan_id, title, created_by) values ('00000000-0000-4000-7400-000000000001', 'Rain covers', '00000000-0000-4000-a000-000000000025') $$,
  'add a task');
select throws_ok(
  $$ select public.set_group_plan_status('00000000-0000-4000-7400-000000000001', 'completed') $$,
  '42501', null, 'members cannot close someone else''s plan');

select pg_temp.login('00000000-0000-4000-a000-000000000021');
select lives_ok($$ select public.set_group_plan_status('00000000-0000-4000-7400-000000000001', 'completed') $$, 'the creator marks it done');
select pg_temp.logout();

-- Live updates (migration 045): votes, deciding, booking and paying go out on the group topic.
select ok(
  (select count(*) from realtime.messages m
   where m.event = 'plan' and m.topic = 'group:00000000-0000-4000-7100-000000000011'
     and m.payload ->> 'id' = '00000000-0000-4000-7400-000000000003') > 0,
  'plan votes and deciding are broadcast to the group');
select ok(
  (select count(*) from realtime.messages m
   where m.event = 'plan' and m.topic = 'group:00000000-0000-4000-7100-000000000011'
     and m.payload ->> 'id' = '00000000-0000-4000-7400-000000000001') > 0,
  'paid shares are broadcast to the group');

-- Checklist ticks go out too (migration 050).
create temp table t_before as
select count(*) as n from realtime.messages m
where m.event = 'plan' and m.topic = 'group:00000000-0000-4000-7100-000000000011'
  and m.payload ->> 'id' = '00000000-0000-4000-7400-000000000001';
update public.group_plan_tasks set done_at = null, done_by = null
where plan_id = '00000000-0000-4000-7400-000000000001' and title = 'Warm jacket';
select ok(
  (select count(*) from realtime.messages m
   where m.event = 'plan' and m.topic = 'group:00000000-0000-4000-7100-000000000011'
     and m.payload ->> 'id' = '00000000-0000-4000-7400-000000000001') > (select n from t_before),
  'checklist changes are broadcast to the group');
select ok(private.realtime_group_topic_allowed('group:00000000-0000-4000-7100-000000000011') is false, 'the topic needs a signed-in member');
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select ok(private.realtime_group_topic_allowed('group:00000000-0000-4000-7100-000000000011'), 'members may receive the group topic');
select pg_temp.login('00000000-0000-4000-a000-000000000023');
select ok(not private.realtime_group_topic_allowed('group:00000000-0000-4000-7100-000000000011'), 'outsiders may not');
select pg_temp.logout();

select * from finish();
rollback;
