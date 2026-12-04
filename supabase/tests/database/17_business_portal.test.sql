-- Business portal: listing views, shared inbox, insights (roles).
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);
end;
$$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

\set biz '''00000000-0000-4000-b000-000000000031'''
\set walk '''00000000-0000-4000-e000-000000000331'''
\set draft '''00000000-0000-4000-e000-000000000335'''
\set owner '''00000000-0000-4000-a000-000000000031'''
\set manager '''00000000-0000-4000-a000-000000000032'''
\set staff '''00000000-0000-4000-a000-000000000033'''
\set hamza '''00000000-0000-4000-a000-000000000021'''
\set fatima '''00000000-0000-4000-a000-000000000022'''

select ok((select relrowsecurity from pg_class where oid = 'public.listing_views'::regclass), 'RLS on listing_views');

-- Views
select pg_temp.login(:hamza);
select is(public.record_listing_view(:walk), true, 'a guest view is recorded');
select is(public.record_listing_view(:walk), false, 'the same viewer within 30 minutes is not counted again');
select is(public.record_listing_view(null, :biz), true, 'business page views are separate');
select is(public.record_listing_view(:draft), false, 'drafts are not viewable');
select is((select count(*)::int from public.listing_views), 0, 'consumers cannot read view rows');
select throws_ok($$ insert into public.listing_views (business_id) values ('00000000-0000-4000-b000-000000000031') $$,
  '42501', null, 'no direct inserts');
select pg_temp.login(:owner);
select is(public.record_listing_view(:walk), false, 'the business team does not count');
select is((select count(*)::int from public.listing_views), 0, 'the business cannot read raw rows either');
select pg_temp.anon();
select is(public.record_listing_view(:walk, null, 'install-abc-123'), true, 'anonymous view with a session key');
select is(public.record_listing_view(:walk, null, 'install-abc-123'), false, 'same session de-duplicated');
select pg_temp.logout();

-- Inbox
-- The integration suite (portal.test.ts) chats in these conversations and marks
-- them read. Put back the portal_demo seed state (rolled back at the end) so the
-- counts below don't depend on what ran before.
delete from public.messages m
using public.conversations c
where c.id = m.conversation_id and c.business_id = :biz
  and m.body not in (
    'Assalam o alaikum! Is the food walk okay for my 70 year old father? He walks slowly.',
    'Walaikum assalam Hamza! Absolutely, it is about 2 km with lots of stops. We will keep a gentle pace.',
    'Thank you! Also, can we skip the spicy stops?', 'And is there parking near Delhi Gate?',
    'Hi, I sent a booking request for the sunrise tour. Could you confirm soon? We fly back on Sunday.',
    'Just checking in on this.', 'Also, what should I bring?', 'Is it okay to bring a camera inside the mosque?', 'Thanks!',
    'We are three people for tonight, all good?', 'Yes Usman, see you at 6 under Delhi Gate!',
    'Thank you for the lovely workshop, the kettle made it home safe.', 'So happy to hear that Zainab! Tag us when you use it.',
    'Can we move our booking 30 minutes later?', 'Of course, I have noted it. See you then!');
delete from public.conversations c where c.business_id = :biz and c.id::text not like '00000000-0000-4000-6300-%';
delete from public.conversation_participants p
using public.conversations c
where c.id = p.conversation_id and c.business_id = :biz and p.user_id in (:manager, :staff);
-- Seed time: Bilal's "Thanks!" was sent 58 minutes before it.
create temp table seed_time on commit drop as
select max(m.created_at) + interval '58 minutes' as t
from public.messages m where m.conversation_id = '00000000-0000-4000-6300-000000000002' and m.body = 'Thanks!';
update public.conversation_participants p set last_read_at = case
    when p.conversation_id = '00000000-0000-4000-6300-000000000001' then s.t - interval '70 hours'
    when p.conversation_id::text in ('00000000-0000-4000-6300-000000000003', '00000000-0000-4000-6300-000000000004',
                                     '00000000-0000-4000-6300-000000000005') then s.t
    else s.t - interval '4 days' end
from seed_time s, public.conversations c
where c.id = p.conversation_id and c.business_id = :biz and p.user_id = :owner;
update public.conversations c set last_message_at = (select max(m.created_at) from public.messages m where m.conversation_id = c.id)
where c.business_id = :biz;

select pg_temp.login(:owner);
select ok((select count(*) from public.business_inbox(:biz)) >= 5, 'owner sees the shared inbox');
select is((select unread from public.business_inbox(:biz) where guest_name = 'Bilal Hussain'), 5, 'unread guest messages counted');
select is((select count(*)::int from public.business_inbox(:biz, null, true)), 2, 'unread filter');
select is((select count(*)::int from public.business_inbox(:biz, 'parking')), 1, 'search matches the last message');
select pg_temp.login(:staff);
select ok((select count(*) from public.business_inbox(:biz)) >= 5, 'staff share the inbox');
select is((select unread from public.business_inbox(:biz) where guest_name = 'Bilal Hussain'), 5, 'unread is per team member');
select pg_temp.login(:fatima);
select throws_ok($$ select * from public.business_inbox('00000000-0000-4000-b000-000000000031') $$, 'P0002', null, 'outsiders cannot read the inbox');
select pg_temp.logout();

-- Insights: revenue and wallet are for owners only
select pg_temp.login(:owner);
select ok((public.business_insights(:biz, 'weekly') -> 'revenue') <> 'null'::jsonb, 'owner sees revenue');
select ok(((public.business_insights(:biz, 'weekly') -> 'wallet' ->> 'balance')::bigint) > 0, 'owner sees the wallet');
select is(jsonb_array_length(public.business_insights(:biz, 'yearly') -> 'bookings' -> 'series'), 12, 'yearly: 12 buckets');
select is(jsonb_array_length(public.business_insights(:biz, 'monthly') -> 'bookings' -> 'series'), 4, 'monthly: 4 weeks');
select pg_temp.login(:manager);
select is(public.business_insights(:biz, 'weekly') -> 'revenue', 'null'::jsonb, 'managers do not see revenue');
select is(public.business_insights(:biz, 'weekly') -> 'wallet', 'null'::jsonb, 'managers do not see the wallet');
select ok((public.business_insights(:biz, 'weekly') -> 'views' ->> 'total')::int > 0, 'managers see views');
select pg_temp.login(:staff);
select is(public.business_insights(:biz, 'weekly') -> 'revenue', 'null'::jsonb, 'staff do not see revenue');
select pg_temp.login(:hamza);
select throws_ok($$ select public.business_insights('00000000-0000-4000-b000-000000000031') $$, 'P0002', null, 'outsiders get nothing');
select pg_temp.logout();

-- Message guest
select pg_temp.login(:owner);
select lives_ok($$ select public.start_guest_conversation((select id from public.bookings
  where business_id = '00000000-0000-4000-b000-000000000031' and status = 'confirmed' order by starts_at desc limit 1)) $$,
  'team member opens a chat with the guest');
select is((select count(*)::int from public.conversations c join public.bookings b on b.id = c.booking_id
  where b.business_id = '00000000-0000-4000-b000-000000000031' and b.status = 'confirmed'
    and b.id = (select id from public.bookings where business_id = '00000000-0000-4000-b000-000000000031' and status = 'confirmed' order by starts_at desc limit 1)), 1,
  'one conversation for the reservation');
select pg_temp.login(:fatima);
select throws_ok($$ select public.start_guest_conversation((select id from public.bookings where consumer_id = '00000000-0000-4000-a000-000000000021' limit 1)) $$,
  'P0002', null, 'outsiders cannot');
select pg_temp.logout();

select * from finish();
rollback;
