-- Mobile v2 Group Trips (Phase 9, migration 046): multi-day trips in every
-- launch city with real-looking days, hosts for every tour company and two
-- solo guides, past departures ("62 trips run"), and Ali Raza's (the dev user)
-- next trip: Hunza & Khunjerab with 11 other travellers and its official trip
-- group (host updates, chat, what to bring). Runs after v2_providers.sql and
-- v2_social_plans.sql (file order). Fictional people and businesses; PKR minor units.

-- ---------------------------------------------------------------------------
-- Hosts: one account per tour company and solo guide (business owner). They
-- own the hosted trip groups. Password password123, like every seed account.
-- ---------------------------------------------------------------------------
create function pg_temp.seed_host(p_id uuid, p_email text, p_name text, p_phone text)
returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    phone, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('password123', extensions.gen_salt('bf')), now(),
    ltrim(p_phone, '+'), now(), '{"provider": "email", "providers": ["email", "phone"]}',
    jsonb_build_object('display_name', p_name), now(), now(),
    '', '', '', '', '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), p_id, p_id::text, 'email',
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    now(), now(), now()
  );
end;
$$;

-- Two solo guides who run their own multi-day trips (kind host -> solo_pro).
insert into public.businesses (id, slug, name, kind, status, tagline, description, phone, logo_url, is_verified, rating_avg, rating_count) values
  ('00000000-0000-4000-b000-000000000701', 'daniyal-shah', 'Daniyal Shah', 'host', 'active', 'Trekking guide',
   'Trekking guide from Neelum valley, based in Islamabad. Small groups, slow pace.', '+923010000701', 'storage://seed-media/hosts/host-2.png', true, 4.9, 37),
  ('00000000-0000-4000-b000-000000000702', 'zubair-baloch', 'Zubair Baloch', 'host', 'active', 'Coast and camping guide',
   'Grew up in Pasni. Camping trips on the Makran coast from Karachi.', '+923010000702', 'storage://seed-media/hosts/host-3.png', true, 4.8, 22);

update public.business_private bp set legal_name = b.name, contact_name = b.name, verified_at = now() - interval '60 days'
from public.businesses b
where bp.business_id = b.id and b.id in ('00000000-0000-4000-b000-000000000701', '00000000-0000-4000-b000-000000000702');

-- Guides answer messages and bookings from 9 to 6, Monday to Saturday.
insert into public.business_hours (business_id, weekday, opens_at, closes_at)
select g.id, d.weekday, '09:00'::time, '18:00'::time
from (values ('00000000-0000-4000-b000-000000000701'::uuid), ('00000000-0000-4000-b000-000000000702'::uuid)) as g(id)
cross join generate_series(1, 6) as d(weekday);

insert into public.business_locations (id, business_id, name, address_line1, area, city, province, postal_code, geo, is_primary) values
  ('00000000-0000-4000-c000-000000000701', '00000000-0000-4000-b000-000000000701', 'Daniyal Shah', 'G-9 Markaz, Islamabad', 'G-9 Markaz', 'Islamabad',
   'Islamabad Capital Territory', '44000', extensions.st_setsrid(extensions.st_makepoint(73.0300, 33.6930), 4326)::extensions.geography, true),
  ('00000000-0000-4000-c000-000000000702', '00000000-0000-4000-b000-000000000702', 'Zubair Baloch', 'Gizri, Karachi', 'Gizri', 'Karachi',
   'Sindh', '75600', extensions.st_setsrid(extensions.st_makepoint(67.0490, 24.8130), 4326)::extensions.geography, true);

insert into public.staff_members (id, business_id, display_name, title, languages, is_host, is_bookable, avatar_url) values
  ('00000000-0000-4000-d000-000000000701', '00000000-0000-4000-b000-000000000701', 'Daniyal Shah', 'Trekking guide', '{ur,en}', true, false, 'storage://seed-media/hosts/host-2.png'),
  ('00000000-0000-4000-d000-000000000702', '00000000-0000-4000-b000-000000000702', 'Zubair Baloch', 'Camping guide', '{ur,en,bal}', true, false, 'storage://seed-media/hosts/host-3.png');

select pg_temp.seed_host(v.id::uuid, v.email, v.name, v.phone)
from (values
  ('00000000-0000-4000-a000-000000000041', 'host.northern-trails@moment.test', 'Imtiaz Ali', '+923000000041'),
  ('00000000-0000-4000-a000-000000000042', 'host.karakoram-treks@moment.test', 'Ali Khan', '+923000000042'),
  ('00000000-0000-4000-a000-000000000043', 'host.safarnama@moment.test', 'Usman Ghani', '+923000000043'),
  ('00000000-0000-4000-a000-000000000044', 'host.lahore-food-walks@moment.test', 'Bilal Sheikh', '+923000000044'),
  ('00000000-0000-4000-a000-000000000045', 'host.coastline@moment.test', 'Salman Baloch', '+923000000045'),
  ('00000000-0000-4000-a000-000000000046', 'daniyal@moment.test', 'Daniyal Shah', '+923000000046'),
  ('00000000-0000-4000-a000-000000000047', 'zubair@moment.test', 'Zubair Baloch', '+923000000047')
) as v (id, email, name, phone);

insert into public.business_members (business_id, user_id, role, status)
select ('00000000-0000-4000-b000-' || lpad(b::text, 12, '0'))::uuid, ('00000000-0000-4000-a000-' || lpad(u::text, 12, '0'))::uuid, 'owner', 'active'
from (values (601, 41), (602, 42), (603, 43), (604, 44), (605, 45), (701, 46), (702, 47)) as v (b, u);

-- ---------------------------------------------------------------------------
-- New trips: Kalash (Lahore), Mohenjo-daro (Karachi) and the guides' trips
-- ---------------------------------------------------------------------------
insert into public.listings (
  id, business_id, type, booking_mode, slug, title, summary, description, category_id, location_id,
  city, duration_minutes, min_guests, max_guests, price_amount, price_unit, instant_book, cancellation_policy,
  languages, status, rating_avg, rating_count, booking_count, popularity_score, is_group_trip
) values
  ('00000000-0000-4000-e000-000000006033', '00000000-0000-4000-b000-000000000603', 'experience', 'slot', 'kalash-chitral-5-days', 'Kalash Valley & Chitral',
   'Lowari Tunnel, Chitral fort and three days with the Kalash.', 'Lowari Tunnel, Chitral fort and three days with the Kalash.',
   (select id from public.categories where slug = 'outdoor-adventure'), '00000000-0000-4000-c000-000000000603',
   'Lahore', 7200, 1, 14, 5500000, 'per_person', true, 'moderate', '{ur,en}', 'published', 4.8, 31, 58, 27.8, false),
  ('00000000-0000-4000-e000-000000006053', '00000000-0000-4000-b000-000000000605', 'experience', 'slot', 'mohenjo-daro-larkana-3-days', 'Mohenjo-daro & Larkana',
   'The Indus Valley city, the Great Bath and Sukkur on the way back.', 'The Indus Valley city, the Great Bath and Sukkur on the way back.',
   (select id from public.categories where slug = 'outdoor-adventure'), '00000000-0000-4000-c000-000000000605',
   'Karachi', 4320, 1, 16, 3200000, 'per_person', true, 'moderate', '{ur,en}', 'published', 4.7, 18, 34, 26.2, false),
  ('00000000-0000-4000-e000-000000007011', '00000000-0000-4000-b000-000000000701', 'experience', 'slot', 'ratti-gali-lake-trek-3-days', 'Ratti Gali Lake trek',
   'Neelum valley, a jeep to the base and an alpine lake at 12,000 feet.', 'Neelum valley, a jeep to the base and an alpine lake at 12,000 feet.',
   (select id from public.categories where slug = 'outdoor-adventure'), '00000000-0000-4000-c000-000000000701',
   'Islamabad', 4320, 1, 10, 2600000, 'per_person', true, 'moderate', '{ur,en}', 'published', 4.9, 37, 52, 28.4, true),
  ('00000000-0000-4000-e000-000000007021', '00000000-0000-4000-b000-000000000702', 'experience', 'slot', 'astola-island-camping-2-days', 'Astola Island camping',
   'Boat to Pakistan''s biggest island, a night on the beach and turtles at dawn.', 'Boat to Pakistan''s biggest island, a night on the beach and turtles at dawn.',
   (select id from public.categories where slug = 'outdoor-adventure'), '00000000-0000-4000-c000-000000000702',
   'Karachi', 2880, 1, 12, 2200000, 'per_person', true, 'strict', '{ur,en}', 'published', 4.8, 22, 29, 26.8, true);

insert into public.listing_media (business_id, listing_id, url, alt, sort_order)
select l.business_id, l.id, 'storage://seed-media/' || v.photo, l.title, 0
from (values
  ('00000000-0000-4000-e000-000000006033', 'groups/heritage.jpg'),
  ('00000000-0000-4000-e000-000000006053', 'listings/museum-gallery.jpg'),
  ('00000000-0000-4000-e000-000000007011', 'groups/lake.jpg'),
  ('00000000-0000-4000-e000-000000007021', 'groups/beach.jpg')
) as v (id, photo)
join public.listings l on l.id = v.id::uuid;

insert into public.listing_tags (business_id, listing_id, tag_id)
select l.business_id, l.id, tg.id
from (values
  ('00000000-0000-4000-e000-000000006033', '{north,culture,heritage,nature}'),
  ('00000000-0000-4000-e000-000000006053', '{culture,heritage,history}'),
  ('00000000-0000-4000-e000-000000007011', '{north,hiking,lakes,nature,adventure}'),
  ('00000000-0000-4000-e000-000000007021', '{beaches,camping,water,adventure}')
) as v (id, tags)
join public.listings l on l.id = v.id::uuid
cross join lateral unnest(v.tags::text[]) as tag(slug)
join public.tags tg on tg.slug = tag.slug;

insert into public.listing_staff (business_id, listing_id, staff_id) values
  ('00000000-0000-4000-b000-000000000603', '00000000-0000-4000-e000-000000006033', '00000000-0000-4000-d000-000000000603'),
  ('00000000-0000-4000-b000-000000000605', '00000000-0000-4000-e000-000000006053', '00000000-0000-4000-d000-000000000605'),
  ('00000000-0000-4000-b000-000000000701', '00000000-0000-4000-e000-000000007011', '00000000-0000-4000-d000-000000000701'),
  ('00000000-0000-4000-b000-000000000702', '00000000-0000-4000-e000-000000007021', '00000000-0000-4000-d000-000000000702');

-- Weekly departures for the new trips (slots are generated by trigger).
insert into public.availability_rules (business_id, listing_id, staff_id, weekdays, start_time, capacity, valid_from)
select l.business_id, l.id, ls.staff_id, v.weekdays::smallint[], v.start_time::time, l.max_guests, (now() at time zone 'Asia/Karachi')::date
from (values
  ('00000000-0000-4000-e000-000000006033', '{4}', '05:00'),
  ('00000000-0000-4000-e000-000000006053', '{5}', '06:00'),
  ('00000000-0000-4000-e000-000000007011', '{5}', '05:30'),
  ('00000000-0000-4000-e000-000000007021', '{6}', '04:30')
) as v (id, weekdays, start_time)
join public.listings l on l.id = v.id::uuid
join public.listing_staff ls on ls.listing_id = l.id;

-- ---------------------------------------------------------------------------
-- Every multi-day trip: seats, meeting point, what's included, what to bring
-- and cancellation
-- ---------------------------------------------------------------------------
-- days: trip length; a multi-day trip ends at 8 PM on its last day (duration (days - 1) x 24 h + 14 h from a 6 AM start).
create temp table seed_trip_facts (id text, days int, seats int, meet text, includes text[], bring text[], policy public.cancellation_policy);
insert into seed_trip_facts values
  ('6011', 5, 20, 'Faizabad', '{Transport,4 nights hotel,Breakfast,Local guide,Entry tickets}', '{CNIC copy,Warm jacket,Power bank,Medicines}', 'moderate'),
  ('6012', 4, 16, 'Faizabad', '{Transport,3 nights hotel,Breakfast and dinner,Jeep rides}', '{CNIC copy,Warm layers,Walking shoes,Sunscreen}', 'moderate'),
  ('6021', 3, 12, 'F-11 Markaz', '{Transport,Jeep to Tato,Tents and sleeping bags,All meals,Trek guide}', '{CNIC copy,Hiking shoes,Warm jacket,Torch,Water bottle}', 'strict'),
  ('6022', 6, 14, 'F-11 Markaz', '{Transport,5 nights hotel,Breakfast and dinner,Deosai jeep safari,Local guide}', '{CNIC copy,Warm jacket,Sunglasses,Power bank,Medicines}', 'moderate'),
  ('6031', 4, 18, 'Liberty Market, Gulberg', '{Transport,3 nights hotel,Breakfast,Chairlift tickets,Local guide}', '{CNIC copy,Warm layers,Walking shoes,Snacks for the road}', 'moderate'),
  ('6032', 2, 20, 'Liberty Market, Gulberg', '{Transport,1 night hotel,Breakfast}', '{CNIC copy,Light jacket,Walking shoes}', 'flexible'),
  ('6033', 5, 14, 'Liberty Market, Gulberg', '{Transport,4 nights guesthouse,Breakfast and dinner,Museum tickets,Local guide}', '{CNIC copy,Warm jacket,Cash for crafts,Power bank}', 'moderate'),
  ('6051', 2, 16, 'Teen Talwar, Clifton', '{Transport,Jeep up the hill,Tents,Dinner and breakfast}', '{CNIC copy,Warm layers,Torch,Water bottle}', 'moderate'),
  ('6053', 3, 16, 'Teen Talwar, Clifton', '{Transport,2 nights hotel,Breakfast,Site entry,Local guide}', '{CNIC copy,Hat,Sunscreen,Water bottle}', 'moderate'),
  ('7011', 3, 10, 'G-9 Markaz', '{Transport,2 nights camp,All meals,Jeep to the base}', '{CNIC copy,Hiking shoes,Warm jacket,Rain jacket,Torch}', 'moderate'),
  ('7021', 2, 12, 'Teen Talwar, Clifton', '{Transport,Boat to Astola,Tents,All meals,Snorkel gear}', '{CNIC copy,Swimwear,Sunscreen,Torch,Medicines}', 'strict');

update public.listings l
set duration_minutes = (f.days - 1) * 1440 + 840, max_guests = f.seats, meeting_point_notes = f.meet, includes = f.includes, what_to_bring = f.bring, cancellation_policy = f.policy
from seed_trip_facts f
where l.id = ('00000000-0000-4000-e000-' || lpad(f.id, 12, '0'))::uuid;

update public.availability_rules r set capacity = f.seats
from seed_trip_facts f
where r.listing_id = ('00000000-0000-4000-e000-' || lpad(f.id, 12, '0'))::uuid;

update public.slots s set capacity = greatest(f.seats, s.capacity), ends_at = s.starts_at + make_interval(mins => (f.days - 1) * 1440 + 840)
from seed_trip_facts f
where s.listing_id = ('00000000-0000-4000-e000-' || lpad(f.id, 12, '0'))::uuid and s.starts_at > now();

-- Bookings already on those departures (the Uni Friends trek) end with them.
update public.bookings b set ends_at = s.ends_at
from public.slots s
where b.slot_id = s.id and b.ends_at <> s.ends_at and s.starts_at > now();

-- ---------------------------------------------------------------------------
-- Days (itinerary steps with day_from / day_to)
-- ---------------------------------------------------------------------------
delete from public.listing_itinerary_steps
where listing_id in (select ('00000000-0000-4000-e000-' || lpad(id, 12, '0'))::uuid from seed_trip_facts);

insert into public.listing_itinerary_steps (business_id, listing_id, position, day_from, day_to, title, description)
select l.business_id, l.id, v.pos, v.day_from, v.day_to, v.title, v.description
from (values
  ('6011', 0, 1, null, 'Islamabad to Chilas', 'Drive along the Karakoram Highway'),
  ('6011', 1, 2, null, 'Karimabad and Baltit Fort', 'Old town walk and sunset point'),
  ('6011', 2, 3, null, 'Khunjerab Pass', 'Highest paved border crossing'),
  ('6011', 3, 4, 5, 'Attabad Lake, return', 'Boating, then drive home'),
  ('6012', 0, 1, null, 'Islamabad to Naran', 'Motorway to Mansehra, lunch by the river in Balakot'),
  ('6012', 1, 2, null, 'Lake Saif-ul-Malook', 'Jeep up at sunrise, boating on the lake'),
  ('6012', 2, 3, null, 'Babusar Top and Lulusar Lake', 'Snow at the top, tea at Lulusar'),
  ('6012', 3, 4, null, 'Shogran, then home', 'Short walk in the pines, back by night'),
  ('6021', 0, 1, null, 'Islamabad to Raikot Bridge', 'Karakoram Highway to Chilas, night at Raikot'),
  ('6021', 1, 2, null, 'Jeep to Tato, trek to the meadows', 'Three hour hike, camp facing Nanga Parbat'),
  ('6021', 2, 3, null, 'Beyal Camp sunrise, return', 'Morning walk to Beyal, drive back to Islamabad'),
  ('6022', 0, 1, null, 'Islamabad to Chilas', 'Karakoram Highway, tea at Besham'),
  ('6022', 1, 2, null, 'Chilas to Skardu', 'Along the Indus gorge to Skardu town'),
  ('6022', 2, 3, null, 'Shangrila and Upper Kachura Lake', 'Lakeside lunch and a boat ride'),
  ('6022', 3, 4, null, 'Deosai plains and Sheosar Lake', 'Jeep safari on the roof of the world'),
  ('6022', 4, 5, null, 'Cold desert and Manthokha waterfall', 'Dunes at Katpana, the falls after lunch'),
  ('6022', 5, 6, null, 'Back to Islamabad', 'Morning flight or the long drive home'),
  ('6031', 0, 1, null, 'Lahore to Mingora', 'Motorway north, Swat river in the evening'),
  ('6031', 1, 2, null, 'Malam Jabba', 'Chairlift, zipline and the ski slopes'),
  ('6031', 2, 3, null, 'Kalam and Ushu forest', 'Jeep to Mahodand Lake'),
  ('6031', 3, 4, null, 'Back to Lahore', 'White Palace on the way out'),
  ('6032', 0, 1, null, 'Lahore to Murree', 'Mall Road and Kashmir Point at night'),
  ('6032', 1, 2, null, 'Pipeline Track and Nathia Gali', 'Pine walk, lunch, home by night'),
  ('6033', 0, 1, null, 'Lahore to Dir', 'Motorway and the Malakand pass'),
  ('6033', 1, 2, null, 'Lowari Tunnel to Chitral', 'Shahi Mosque and the fort by the river'),
  ('6033', 2, 3, null, 'Bumburet valley', 'Kalash homes, museum and a village walk'),
  ('6033', 3, 4, null, 'Rumbur valley', 'Walk with a Kalash host, local food'),
  ('6033', 4, 5, null, 'Back to Lahore', 'Long drive home with a stop in Peshawar'),
  ('6051', 0, 1, null, 'Karachi to Gorakh Hill', 'Drive to Dadu, jeep up for sunset'),
  ('6051', 1, 2, null, 'Sunrise at the top, return', 'Short walk on the ridge, back to Karachi'),
  ('6053', 0, 1, null, 'Karachi to Larkana', 'Indus Highway, evening in town'),
  ('6053', 1, 2, null, 'Mohenjo-daro', 'Guided walk through the Great Bath and the museum'),
  ('6053', 2, 3, null, 'Sukkur, then home', 'Lansdowne Bridge and Sadhu Bela temple'),
  ('7011', 0, 1, null, 'Islamabad to Dawarian', 'Neelum valley road, night by the river'),
  ('7011', 1, 2, null, 'Trek to Ratti Gali Lake', 'Jeep to the base, two hour climb, camp by the lake'),
  ('7011', 2, 3, null, 'Back to Islamabad', 'Sunrise at the lake, drive home'),
  ('7021', 0, 1, null, 'Karachi to Pasni, boat to Astola', 'Coastal Highway, camp on the beach'),
  ('7021', 1, 2, null, 'Turtles, snorkelling, return', 'Green turtles at dawn, back by night')
) as v (id, pos, day_from, day_to, title, description)
join public.listings l on l.id = ('00000000-0000-4000-e000-' || lpad(v.id, 12, '0'))::uuid;

drop table seed_trip_facts;

-- ---------------------------------------------------------------------------
-- Past departures: how many trips each host has run
-- ---------------------------------------------------------------------------
insert into public.slots (business_id, listing_id, starts_at, ends_at, capacity, seats_booked, status)
select l.business_id, l.id,
       ((now() at time zone 'Asia/Karachi')::date - 7 * w + time '06:00') at time zone 'Asia/Karachi',
       ((now() at time zone 'Asia/Karachi')::date - 7 * w + time '06:00') at time zone 'Asia/Karachi' + make_interval(mins => l.duration_minutes),
       l.max_guests, greatest(4, l.max_guests - (w % 5)), 'open'
from (values ('6011', 62), ('6021', 41), ('6031', 28), ('6051', 19), ('7011', 12), ('7021', 7)) as v (id, runs)
join public.listings l on l.id = ('00000000-0000-4000-e000-' || lpad(v.id, 12, '0'))::uuid
cross join lateral generate_series(2, v.runs + 1) as w
on conflict (listing_id, starts_at) do nothing;

-- ---------------------------------------------------------------------------
-- Ali's next trip: Hunza & Khunjerab, the first departure at least a week out
-- ---------------------------------------------------------------------------
create temp table seed_hunza as
select s.* from public.slots s
where s.listing_id = '00000000-0000-4000-e000-000000006011' and s.status = 'open' and s.starts_at > now() + interval '7 days'
order by s.starts_at limit 1;

insert into public.bookings (
  id, business_id, consumer_id, listing_id, slot_id, location_id, starts_at, ends_at, guest_count, status, payment_status,
  contact_name, contact_phone, subtotal_amount, discount_amount, total_amount, source, confirmed_at, created_at
)
select ('00000000-0000-4000-8000-' || lpad((600 + v.n)::text, 12, '0'))::uuid, s.business_id, ('00000000-0000-4000-a000-' || lpad(v.u::text, 12, '0'))::uuid,
       s.listing_id, s.id, l.location_id, s.starts_at, s.ends_at, v.seats, 'confirmed', 'paid',
       p.display_name, '+9230000000' || lpad(v.u::text, 2, '0'), l.price_amount * v.seats, 0, l.price_amount * v.seats,
       'app', now() - v.ago::interval, now() - v.ago::interval
from seed_hunza s
join public.listings l on l.id = s.listing_id
cross join (values
  (1, 99, 1, '6 days'),
  (2, 21, 2, '12 days'),
  (3, 26, 2, '11 days'),
  (4, 22, 1, '9 days'),
  (5, 23, 2, '8 days'),
  (6, 24, 1, '5 days'),
  (7, 25, 2, '3 days'),
  (8, 31, 1, '2 days')
) as v (n, u, seats, ago)
join public.profiles p on p.id = ('00000000-0000-4000-a000-' || lpad(v.u::text, 12, '0'))::uuid;

-- The trip group (made as on the first booking) with every traveller in it, in booking order.
select private.ensure_trip_group(id) from seed_hunza;

insert into public.group_members (group_id, user_id, role, status, joined_at)
select g.id, b.consumer_id, 'member', 'active', b.created_at
from seed_hunza s
join public.groups g on g.trip_slot_id = s.id
join public.bookings b on b.slot_id = s.id
on conflict do nothing;

insert into public.trip_updates (group_id, author_id, body, pinned, created_at)
select g.id, '00000000-0000-4000-a000-000000000041', v.body, v.pinned,
       ((now() at time zone 'Asia/Karachi')::date + v.day_offset + v.at::time) at time zone 'Asia/Karachi'
from seed_hunza s
join public.groups g on g.trip_slot_id = s.id
cross join (values
  ('Bus leaves Faizabad at 6 AM sharp. Look for bus LE-4421 with the Northern Trails banner.', true, 0, '10:15'),
  ('Khunjerab is around 2 °C. Bring warm jackets and gloves, it gets windy at the top.', false, -1, '18:40'),
  ('Welcome aboard! Your rooms in Karimabad are confirmed, all with a view of Rakaposhi.', false, -4, '12:05')
) as v (body, pinned, day_offset, at);

insert into public.messages (conversation_id, sender_id, sender_business_id, body, created_at)
select c.id, v.sender::uuid, v.business::uuid, v.body, now() - v.ago::interval
from seed_hunza s
join public.groups g on g.trip_slot_id = s.id
join public.conversations c on c.group_id = g.id
cross join (values
  ('00000000-0000-4000-a000-000000000041', '00000000-0000-4000-b000-000000000601', 'Salaam everyone! I''m Imtiaz, your trip leader. Ask anything here.', '4 days'),
  ('00000000-0000-4000-a000-000000000026', null, 'Is there a place to charge phones on the bus?', '3 days 4 hours'),
  ('00000000-0000-4000-a000-000000000041', '00000000-0000-4000-b000-000000000601', 'Yes, USB ports on every seat. A power bank still helps up north.', '3 days 3 hours'),
  ('00000000-0000-4000-a000-000000000021', null, 'Can''t wait for Attabad!', '1 day')
) as v (sender, business, body, ago);

-- Ali has packed two of the four things.
insert into public.trip_packing_ticks (group_id, user_id, item)
select g.id, '00000000-0000-4000-a000-000000000099', v.item
from seed_hunza s
join public.groups g on g.trip_slot_id = s.id
cross join (values ('CNIC copy'), ('Warm jacket')) as v (item);

drop table seed_hunza;

-- ---------------------------------------------------------------------------
-- Older providers and trips, brought up to the same content as the rest
-- (DB tests 09 and 13). Every statement only fills what is missing, so this
-- block can run again on a database that already has it.
-- ---------------------------------------------------------------------------

-- Trips from the Home seed (v2_providers.sql): reasons to go.
update public.listings l set highlights = v.highlights
from (values
  ('00000000-0000-4000-e000-000000006011', array['Khunjerab Pass at 4,693 m, the China border', 'Two nights in Karimabad below Baltit Fort', 'Boat ride on Attabad Lake']),
  ('00000000-0000-4000-e000-000000006012', array['Lake Saiful Muluk at sunrise', 'Jeep up to Babusar Top', 'Riverside camp in Naran']),
  ('00000000-0000-4000-e000-000000006021', array['Night under Nanga Parbat', 'Jeep ride on the Raikot road', 'Guide and porters for the trek']),
  ('00000000-0000-4000-e000-000000006022', array['Deosai plains, the roof of the world', 'Shangrila and Upper Kachura lakes', 'Cold desert at Sarfaranga']),
  ('00000000-0000-4000-e000-000000006031', array['Malam Jabba chairlift', 'Mahodand Lake in Kalam', 'Swat museum and Buddhist sites']),
  ('00000000-0000-4000-e000-000000006032', array['Pipeline track walk to Ayubia', 'Mall Road evening in Murree', 'Easy pace, good for families']),
  ('00000000-0000-4000-e000-000000006033', array['Kalash villages in Bumburet', 'Chitral Fort and Shahi Mosque', 'Lowari Tunnel drive']),
  ('00000000-0000-4000-e000-000000006041', array['Six stops from paya to kulfi', 'Old Lahore lanes after dark', 'Small group, local host']),
  ('00000000-0000-4000-e000-000000006051', array['Camp at 5,600 ft above Sindh', 'Sunset and stargazing', 'Bonfire dinner included']),
  ('00000000-0000-4000-e000-000000006052', array['Princess of Hope and the Sphinx rocks', 'Kund Malir beach on the Makran coast', 'Lunch by the sea']),
  ('00000000-0000-4000-e000-000000006053', array['Guided walk through Mohenjo-daro', 'Museum of the Indus valley', 'Larkana and Garhi Khuda Bakhsh']),
  ('00000000-0000-4000-e000-000000007011', array['Ratti Gali Lake at 12,130 ft', 'Neelum valley drive and Dowarian', 'Camp by the lake']),
  ('00000000-0000-4000-e000-000000007021', array['Pakistan''s largest island', 'Snorkelling in clear water', 'Night camp under the stars'])
) as v (id, highlights)
where l.id = v.id::uuid and cardinality(l.highlights) = 0;

update public.listings l set what_to_bring = v.items
from (values
  ('00000000-0000-4000-e000-000000006041', array['An empty stomach', 'Comfortable shoes', 'Cash for extra snacks']),
  ('00000000-0000-4000-e000-000000006052', array['CNIC copy', 'Sunscreen and a hat', 'Swimwear and a towel'])
) as v (id, items)
where l.id = v.id::uuid and cardinality(l.what_to_bring) = 0;

-- Day trips without an itinerary.
insert into public.listing_itinerary_steps (business_id, listing_id, position, title, description, day_from, day_to)
select l.business_id, l.id, v.position, v.title, v.description, 1, 1
from (values
  ('00000000-0000-4000-e000-000000006041', 1, 'Paya at Gawalmandi', 'Start with nihari and paya at a 60 year old stall'),
  ('00000000-0000-4000-e000-000000006041', 2, 'Delhi Gate and Wazir Khan', 'Walk the old lanes to the mosque'),
  ('00000000-0000-4000-e000-000000006041', 3, 'Fried fish and tikka', 'Two stops on Fort Road'),
  ('00000000-0000-4000-e000-000000006041', 4, 'Kulfi to finish', 'Falooda and kulfi by Badshahi Mosque'),
  ('00000000-0000-4000-e000-000000006052', 1, 'Karachi to Hingol', 'Leave at 5 AM on the coastal highway'),
  ('00000000-0000-4000-e000-000000006052', 2, 'Princess of Hope', 'Short walk to the rock formations'),
  ('00000000-0000-4000-e000-000000006052', 3, 'Kund Malir beach', 'Lunch and time by the sea'),
  ('00000000-0000-4000-e000-000000006052', 4, 'Back to Karachi', 'Home by 9 PM')
) as v (id, position, title, description)
join public.listings l on l.id = v.id::uuid
where not exists (select 1 from public.listing_itinerary_steps s where s.listing_id = l.id);

-- Older single-day trips (seed.sql) use the day format: all their stops are on Day 1.
update public.listing_itinerary_steps s set day_from = 1, day_to = 1
from public.listings l
join public.businesses b on b.id = l.business_id
where s.listing_id = l.id
  and s.day_from is null
  and l.type = 'experience'
  and l.duration_minutes < 1440
  and (b.provider_type = 'tour_company' or l.is_group_trip);

-- At least six photos per trip, from the seed photos that fit the trip.
insert into public.listing_media (business_id, listing_id, url, alt, sort_order)
select l.business_id, l.id, 'storage://seed-media/' || p.path, l.title, 100 + p.n
from public.listings l
join (values
  ('00000000-0000-4000-e000-000000006011', 'mountains'), ('00000000-0000-4000-e000-000000006012', 'mountains'),
  ('00000000-0000-4000-e000-000000006021', 'mountains'), ('00000000-0000-4000-e000-000000006022', 'mountains'),
  ('00000000-0000-4000-e000-000000006031', 'mountains'), ('00000000-0000-4000-e000-000000006032', 'mountains'),
  ('00000000-0000-4000-e000-000000007011', 'mountains'), ('00000000-0000-4000-e000-000000006033', 'heritage'),
  ('00000000-0000-4000-e000-000000006053', 'heritage'), ('00000000-0000-4000-e000-000000006041', 'food'),
  ('00000000-0000-4000-e000-000000006051', 'coast'), ('00000000-0000-4000-e000-000000006052', 'coast'),
  ('00000000-0000-4000-e000-000000007021', 'coast')
) as t (id, theme) on l.id = t.id::uuid
join (values
  ('mountains', 1, 'trips/hunza.jpg'), ('mountains', 2, 'trips/fairy-meadows.jpg'), ('mountains', 3, 'groups/lake.jpg'),
  ('mountains', 4, 'groups/cabin.jpg'), ('mountains', 5, 'listings/kids-adventure.jpg'), ('mountains', 6, 'groups/friends.jpg'),
  ('mountains', 7, 'listings/plane-window.jpg'),
  ('heritage', 1, 'groups/heritage.jpg'), ('heritage', 2, 'listings/museum-gallery.jpg'), ('heritage', 3, 'listings/old-town-walk.jpg'),
  ('heritage', 4, 'groups/friends.jpg'), ('heritage', 5, 'trips/fairy-meadows.jpg'), ('heritage', 6, 'listings/plane-window.jpg'),
  ('heritage', 7, 'groups/lake.jpg'),
  ('food', 1, 'trips/lahore-food-walk.jpg'), ('food', 2, 'listings/food-tasting.jpg'), ('food', 3, 'listings/night-market.jpg'),
  ('food', 4, 'listings/street-drinks.jpg'), ('food', 5, 'listings/family-cooking.jpg'), ('food', 6, 'listings/old-town-walk.jpg'),
  ('food', 7, 'groups/friends.jpg'),
  ('coast', 1, 'groups/beach.jpg'), ('coast', 2, 'listings/kids-adventure.jpg'), ('coast', 3, 'groups/friends.jpg'),
  ('coast', 4, 'groups/cabin.jpg'), ('coast', 5, 'groups/lake.jpg'), ('coast', 6, 'listings/plane-window.jpg'),
  ('coast', 7, 'trips/fairy-meadows.jpg')
) as p (theme, n, path) on p.theme = t.theme
where not exists (select 1 from public.listing_media m where m.listing_id = l.id and m.url = 'storage://seed-media/' || p.path)
  and (select count(*) from public.listing_media m where m.listing_id = l.id) < 6;

-- Solo pros and tour companies without a gallery: their cover and their listings' photos.
insert into public.business_photos (business_id, url, alt, sort_order)
select x.business_id, x.url, x.name, row_number() over (partition by x.business_id order by x.url)
from (
  select distinct b.id as business_id, b.name, u.url
  from public.businesses b
  cross join lateral (
    select b.cover_url as url where b.cover_url is not null
    union
    select m.url from public.listings l join public.listing_media m on m.listing_id = l.id where l.business_id = b.id
  ) u
  where b.slug <> 'hours-test-co'
    and not exists (select 1 from public.business_photos p where p.business_id = b.id)
) x;
