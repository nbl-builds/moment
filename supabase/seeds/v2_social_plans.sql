-- Groups v2 part c: Uni Friends plans in every state (Plans 1973:4017).
-- Runs after v2_social_groups.sql. Ali Raza (the dev user, 0099) is the
-- group owner; Hamza booked the trek, so Ali still owes his share.
--   1. Fairy Meadows trek: booked, 2 of 4 paid, checklist 5 of 9 done
--   2. Naran weekend: decided (from the decided suggestion), not booked yet
--   3. Food night: vote open, Ali has not voted
--   4. Hunza & Khunjerab: completed in May

-- 1. Booked: Hamza's group booking on the next Fairy Meadows session at least
-- two days out (4 guests, Rs 28,000 each).
insert into public.bookings (
  id, business_id, consumer_id, listing_id, slot_id, location_id, starts_at, ends_at, guest_count, status, payment_status,
  contact_name, contact_phone, subtotal_amount, discount_amount, total_amount, group_id, source, confirmed_at, created_at
)
select '00000000-0000-4000-8000-000000000501'::uuid, l.business_id, '00000000-0000-4000-a000-000000000021'::uuid, l.id, s.id, l.location_id,
       s.starts_at, s.ends_at, 4, 'confirmed', 'partially_paid',
       'Hamza Khan', '+923001234521', l.price_amount * 4, 0, l.price_amount * 4,
       '00000000-0000-4000-7100-000000000011'::uuid, 'app', now() - interval '2 days', now() - interval '2 days'
from public.listings l
join lateral (
  select * from public.slots s
  where s.listing_id = l.id and s.status = 'open' and s.starts_at > now() + interval '2 days'
  order by s.starts_at limit 1
) s on true
where l.id = '00000000-0000-4000-e000-000000006021';

insert into public.group_plans (id, group_id, created_by, kind, title, place, start_date, end_date, status, created_at) values
  ('00000000-0000-4000-7400-000000000001', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000021',
   'trip', 'Fairy Meadows trek', 'Fairy Meadows, Gilgit-Baltistan', null, null, 'planning', now() - interval '6 days'),
  ('00000000-0000-4000-7400-000000000002', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000099',
   'trip', 'Naran weekend', 'Naran, Kaghan Valley', current_date + 16, current_date + 19, 'planning', now() - interval '2 days'),
  ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000022',
   'dinner', 'Food night in Lahore', 'Old Lahore', current_date + 9, current_date + 9, 'planning', now() - interval '1 day'),
  ('00000000-0000-4000-7400-000000000004', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000099',
   'trip', 'Hunza & Khunjerab', 'Hunza Valley', date '2026-05-14', date '2026-05-18', 'completed', timestamptz '2026-04-02 10:00+05');

update public.group_plans set completed_at = timestamptz '2026-05-18 20:00+05' where id = '00000000-0000-4000-7400-000000000004';

insert into public.group_plan_people (plan_id, user_id)
select p.id::uuid, u.id::uuid
from (values ('00000000-0000-4000-7400-000000000001'), ('00000000-0000-4000-7400-000000000002'),
             ('00000000-0000-4000-7400-000000000003'), ('00000000-0000-4000-7400-000000000004')) p (id)
cross join (values ('00000000-0000-4000-a000-000000000099'), ('00000000-0000-4000-a000-000000000021'),
                   ('00000000-0000-4000-a000-000000000022'), ('00000000-0000-4000-a000-000000000025')) u (id);

insert into public.group_plan_options (id, plan_id, listing_id, added_by) values
  ('00000000-0000-4000-7410-000000000001', '00000000-0000-4000-7400-000000000001', '00000000-0000-4000-e000-000000006021', '00000000-0000-4000-a000-000000000021'),
  ('00000000-0000-4000-7410-000000000002', '00000000-0000-4000-7400-000000000002', '00000000-0000-4000-e000-000000006012', '00000000-0000-4000-a000-000000000099'),
  ('00000000-0000-4000-7410-000000000003', '00000000-0000-4000-7400-000000000002', '00000000-0000-4000-e000-000000006022', '00000000-0000-4000-a000-000000000021'),
  ('00000000-0000-4000-7410-000000000004', '00000000-0000-4000-7400-000000000003', '00000000-0000-4000-e000-000000000038', '00000000-0000-4000-a000-000000000022'),
  ('00000000-0000-4000-7410-000000000005', '00000000-0000-4000-7400-000000000003', '00000000-0000-4000-e000-000000000331', '00000000-0000-4000-a000-000000000022'),
  ('00000000-0000-4000-7410-000000000006', '00000000-0000-4000-7400-000000000003', '00000000-0000-4000-e000-000000000039', '00000000-0000-4000-a000-000000000025'),
  ('00000000-0000-4000-7410-000000000007', '00000000-0000-4000-7400-000000000004', '00000000-0000-4000-e000-000000006011', '00000000-0000-4000-a000-000000000099');

insert into public.group_plan_votes (plan_id, user_id, option_id) values
  ('00000000-0000-4000-7400-000000000002', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-7410-000000000002'),
  ('00000000-0000-4000-7400-000000000002', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-7410-000000000002'),
  ('00000000-0000-4000-7400-000000000002', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-7410-000000000003'),
  ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-7410-000000000004'),
  ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-7410-000000000004'),
  ('00000000-0000-4000-7400-000000000003', '00000000-0000-4000-a000-000000000025', '00000000-0000-4000-7410-000000000005');

-- Decided options (after the votes: votes close once an option is decided).
update public.group_plans set decided_option_id = '00000000-0000-4000-7410-000000000002' where id = '00000000-0000-4000-7400-000000000002';
update public.group_plans set decided_option_id = '00000000-0000-4000-7410-000000000007' where id = '00000000-0000-4000-7400-000000000004';

-- The trek: linked to Hamza's booking, dates from the session.
update public.group_plans p
set decided_option_id = '00000000-0000-4000-7410-000000000001', status = 'booked',
    booking_id = b.id, booked_by = b.consumer_id, booked_at = b.created_at,
    start_date = (b.starts_at at time zone 'Asia/Karachi')::date, end_date = (b.ends_at at time zone 'Asia/Karachi')::date
from public.bookings b
where p.id = '00000000-0000-4000-7400-000000000001' and b.id = '00000000-0000-4000-8000-000000000501';

insert into public.group_plan_splits (id, plan_id, booking_id, total_amount, mode, hold_until, created_by, created_at)
select '00000000-0000-4000-7430-000000000001', '00000000-0000-4000-7400-000000000001', b.id, b.total_amount, 'equal',
       ((now() at time zone 'Asia/Karachi')::date + 1 + time '21:00') at time zone 'Asia/Karachi',
       b.consumer_id, b.created_at
from public.bookings b where b.id = '00000000-0000-4000-8000-000000000501';

insert into public.group_plan_shares (split_id, user_id, amount, status, paid_at, paid_by, provider, provider_ref)
select s.id, v.user_id::uuid, s.total_amount / 4, v.status,
       case when v.status = 'paid' then now() - interval '1 day' end,
       case when v.status = 'paid' then v.user_id::uuid end,
       case when v.status = 'paid' then 'mock' end,
       case when v.status = 'paid' then 'MOCK-' || left(v.user_id, 8) || right(v.user_id, 4) end
from public.group_plan_splits s
cross join (values
  ('00000000-0000-4000-a000-000000000021', 'paid'),
  ('00000000-0000-4000-a000-000000000022', 'paid'),
  ('00000000-0000-4000-a000-000000000099', 'pending'),
  ('00000000-0000-4000-a000-000000000025', 'pending')
) as v (user_id, status)
where s.id = '00000000-0000-4000-7430-000000000001';

-- Trek checklist: 5 of 9 done, 2 are Ali's, 1 unassigned.
insert into public.group_plan_tasks (plan_id, title, assignee_id, due_on, done_at, done_by, created_by, created_at)
select '00000000-0000-4000-7400-000000000001'::uuid, v.title, v.assignee::uuid,
       case when v.due is not null then p.start_date - v.due end,
       case when v.done then now() - interval '1 day' end,
       case when v.done then v.assignee::uuid end,
       '00000000-0000-4000-a000-000000000021'::uuid, now() - make_interval(mins => 100 - v.n)
from (values
  (1, 'Power bank', '00000000-0000-4000-a000-000000000099', null::integer, true),
  (2, 'Warm jacket', '00000000-0000-4000-a000-000000000099', 1, false),
  (3, 'Torch', '00000000-0000-4000-a000-000000000021', null, true),
  (4, 'First aid kit', '00000000-0000-4000-a000-000000000022', null, true),
  (5, 'Sunscreen', '00000000-0000-4000-a000-000000000022', null, true),
  (6, 'CNIC copies', '00000000-0000-4000-a000-000000000021', null, true),
  (7, 'Book the jeep from Raikot', '00000000-0000-4000-a000-000000000021', 2, false),
  (8, 'Snacks for the road', '00000000-0000-4000-a000-000000000025', 1, false),
  (9, 'Sleeping bags', null, 2, false)
) as v (n, title, assignee, due, done)
cross join public.group_plans p
where p.id = '00000000-0000-4000-7400-000000000001';

-- Naran: a short starter list.
insert into public.group_plan_tasks (plan_id, title, assignee_id, created_by) values
  ('00000000-0000-4000-7400-000000000002', 'Warm jacket', null, '00000000-0000-4000-a000-000000000099'),
  ('00000000-0000-4000-7400-000000000002', 'Plan the drive from Islamabad', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-a000-000000000099');
