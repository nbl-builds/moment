-- Mobile v2 Groups (App Design 2 1969:3842): public groups in every launch
-- city so Discover isn't empty, plus groups for the dev user (Ali Raza,
-- ...0099): two of his own, one he is in, an invite, and join requests on the
-- public group he runs. Runs after seed.sql (supabase db reset). Fictional
-- groups and people. Covers are the Figma exports in seed-media/groups.

-- Older seeded groups get a type.
update public.groups set type = 'trip_crew' where id in ('00000000-0000-4000-7000-000000000001', '00000000-0000-4000-7000-000000000003');
update public.groups set type = 'friends' where id = '00000000-0000-4000-7000-000000000002';

insert into public.groups (id, owner_id, name, description, destination_city, start_date, end_date, visibility, type,
  requires_approval, verified_only, women_only, hide_phone, max_members, interest_tag_ids, cover_url) values
  -- Islamabad
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000099', 'Islamabad Hikers',
   'Weekend hikes on the Margalla trails and day trips to the hills.', 'Islamabad', null, null, 'public', 'trip_crew',
   true, true, false, true, 100, array(select id from public.tags where slug in ('hiking', 'mountains', 'camping')), 'storage://seed-media/groups/cabin.jpg'),
  ('00000000-0000-4000-7100-000000000002', '00000000-0000-4000-a000-000000000026', 'Women Who Travel PK',
   'Trips and meetups for women who love to travel.', 'Islamabad', null, null, 'public', 'trip_crew',
   true, false, true, true, 100, array(select id from public.tags where slug in ('road-trips', 'beaches', 'photography')), 'storage://seed-media/groups/beach.jpg'),
  ('00000000-0000-4000-7100-000000000003', '00000000-0000-4000-a000-000000000033', 'Margalla Cafe Crawl',
   'New cafes every other Saturday, F-6 to E-7.', 'Islamabad', null, null, 'public', 'friends',
   false, false, false, true, 60, array(select id from public.tags where slug in ('cafes', 'dessert-spots')), 'storage://seed-media/groups/friends.jpg'),
  -- Lahore
  ('00000000-0000-4000-7100-000000000004', '00000000-0000-4000-a000-000000000021', 'Lahore Food Walks',
   'Food tours through the Walled City and Gawalmandi.', 'Lahore', null, null, 'public', 'friends',
   true, true, false, true, 100, array(select id from public.tags where slug in ('food-walks', 'bbq', 'heritage')), 'storage://seed-media/groups/party.jpg'),
  ('00000000-0000-4000-7100-000000000005', '00000000-0000-4000-a000-000000000032', 'Old Lahore Heritage',
   'Walking tours of havelis, mosques and bazaars.', 'Lahore', null, null, 'public', 'study',
   true, true, false, true, 100, array(select id from public.tags where slug in ('heritage', 'museums', 'photography')), 'storage://seed-media/groups/heritage.jpg'),
  ('00000000-0000-4000-7100-000000000006', '00000000-0000-4000-a000-000000000025', 'Lahore Gaming Nights',
   'Board games and FIFA every Friday in Gulberg.', 'Lahore', null, null, 'public', 'friends',
   false, false, false, true, 40, array(select id from public.tags where slug in ('gaming', 'cafes')), 'storage://seed-media/groups/gym.jpg'),
  -- Karachi
  ('00000000-0000-4000-7100-000000000007', '00000000-0000-4000-a000-000000000031', 'Clifton Sunset Walkers',
   'Evening walks on Sea View, then chai.', 'Karachi', null, null, 'public', 'fitness',
   false, false, false, true, 80, array(select id from public.tags where slug in ('beaches', 'cafes')), 'storage://seed-media/groups/beach.jpg'),
  ('00000000-0000-4000-7100-000000000008', '00000000-0000-4000-a000-000000000023', 'Karachi BBQ Nights',
   'Burns Road, Boat Basin and backyard grills.', 'Karachi', null, null, 'public', 'friends',
   true, false, false, true, 80, array(select id from public.tags where slug in ('bbq', 'food-walks')), 'storage://seed-media/groups/party.jpg'),
  -- Ali's private groups
  ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000099', 'Uni Friends',
   'Trip to the north after exams.', 'Hunza', current_date + 3, current_date + 8, 'private', 'trip_crew',
   true, false, false, true, 12, array(select id from public.tags where slug in ('mountains', 'camping', 'road-trips', 'bbq')), 'storage://seed-media/groups/friends.jpg'),
  ('00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000032', 'Ahmed family',
   'Ayesha''s mehndi and everything around it.', 'Lahore', current_date + 20, current_date + 20, 'private', 'family',
   true, false, false, true, 30, array(select id from public.tags where slug in ('food-walks', 'shopping')), 'storage://seed-media/groups/party.jpg'),
  ('00000000-0000-4000-7100-000000000013', '00000000-0000-4000-a000-000000000033', 'Gym buddies',
   'Morning sessions and the odd hike.', 'Islamabad', null, null, 'private', 'fitness',
   true, false, false, true, 10, array(select id from public.tags where slug in ('hiking')), 'storage://seed-media/groups/gym.jpg');

-- Members (owners are added by trigger).
insert into public.group_members (group_id, user_id, role, status, invited_by, interest_tag_ids) values
  -- Islamabad Hikers: members, and three waiting for Ali to approve
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000021', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000024', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000031', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000025', 'member', 'requested', null,
   array(select id from public.tags where slug in ('hiking', 'mountains', 'camping'))),
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000022', 'member', 'requested', null,
   array(select id from public.tags where slug in ('hiking', 'mountains', 'cafes'))),
  ('00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000023', 'member', 'requested', null, '{}'),
  -- Women Who Travel PK
  ('00000000-0000-4000-7100-000000000002', '00000000-0000-4000-a000-000000000022', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000002', '00000000-0000-4000-a000-000000000024', 'member', 'active', null, '{}'),
  -- Margalla Cafe Crawl
  ('00000000-0000-4000-7100-000000000003', '00000000-0000-4000-a000-000000000021', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000003', '00000000-0000-4000-a000-000000000026', 'member', 'active', null, '{}'),
  -- Lahore Food Walks
  ('00000000-0000-4000-7100-000000000004', '00000000-0000-4000-a000-000000000022', 'admin', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000004', '00000000-0000-4000-a000-000000000023', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000004', '00000000-0000-4000-a000-000000000025', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000004', '00000000-0000-4000-a000-000000000031', 'member', 'active', null, '{}'),
  -- Old Lahore Heritage
  ('00000000-0000-4000-7100-000000000005', '00000000-0000-4000-a000-000000000021', 'member', 'active', null, '{}'),
  -- Lahore Gaming Nights
  ('00000000-0000-4000-7100-000000000006', '00000000-0000-4000-a000-000000000023', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000006', '00000000-0000-4000-a000-000000000032', 'member', 'active', null, '{}'),
  -- Clifton Sunset Walkers
  ('00000000-0000-4000-7100-000000000007', '00000000-0000-4000-a000-000000000024', 'member', 'active', null, '{}'),
  ('00000000-0000-4000-7100-000000000007', '00000000-0000-4000-a000-000000000026', 'member', 'active', null, '{}'),
  -- Karachi BBQ Nights
  ('00000000-0000-4000-7100-000000000008', '00000000-0000-4000-a000-000000000031', 'member', 'active', null, '{}'),
  -- Uni Friends (Ali's)
  ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000021', 'member', 'active', '00000000-0000-4000-a000-000000000099', '{}'),
  ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000022', 'member', 'active', '00000000-0000-4000-a000-000000000099', '{}'),
  ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000025', 'member', 'active', '00000000-0000-4000-a000-000000000099', '{}'),
  -- Ahmed family: Ali is a member
  ('00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000099', 'member', 'active', '00000000-0000-4000-a000-000000000032', '{}'),
  ('00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000024', 'member', 'active', '00000000-0000-4000-a000-000000000032', '{}'),
  ('00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000026', 'member', 'active', '00000000-0000-4000-a000-000000000032', '{}'),
  -- Gym buddies: Zara invited Ali
  ('00000000-0000-4000-7100-000000000013', '00000000-0000-4000-a000-000000000023', 'member', 'active', '00000000-0000-4000-a000-000000000033', '{}'),
  ('00000000-0000-4000-7100-000000000013', '00000000-0000-4000-a000-000000000099', 'member', 'invited', '00000000-0000-4000-a000-000000000033', '{}');

-- Two of the people asking to join have verified their identity (Join requests "CNIC verified").
update public.profiles set identity_verified_at = now() - interval '40 days'
where id in ('00000000-0000-4000-a000-000000000025', '00000000-0000-4000-a000-000000000022') and identity_verified_at is null;

-- A private group Ali is not in, with a fixed invite code to try "Join with
-- invite code" (code: CUZ7SWAT, link: moment://group/join/CUZ7SWAT).
insert into public.groups (id, owner_id, name, description, destination_city, start_date, end_date, visibility, type,
  requires_approval, verified_only, women_only, hide_phone, max_members, interest_tag_ids, cover_url, invite_code) values
  ('00000000-0000-4000-7100-000000000014', '00000000-0000-4000-a000-000000000021', 'Cousins Eid trip',
   'Swat after Eid, two cars.', 'Swat', current_date + 30, current_date + 33, 'private', 'trip_crew',
   true, false, false, true, 12, array(select id from public.tags where slug in ('mountains', 'lakes', 'road-trips')), 'storage://seed-media/groups/lake.jpg', 'CUZ7SWAT');
insert into public.group_members (group_id, user_id, role, status, invited_by, interest_tag_ids) values
  ('00000000-0000-4000-7100-000000000014', '00000000-0000-4000-a000-000000000024', 'member', 'active', '00000000-0000-4000-a000-000000000021', '{}'),
  ('00000000-0000-4000-7100-000000000014', '00000000-0000-4000-a000-000000000031', 'member', 'active', '00000000-0000-4000-a000-000000000021', '{}');
