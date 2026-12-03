-- Mobile v2 Home (App Design 2 1988:3862): solo pros and tour companies in
-- every launch city, so Popular near you, Top pros, Group Trips and Just for
-- you are full. Runs after seed.sql (supabase db reset). Fictional people and
-- businesses; money in PKR minor units. Photos are the Figma exports in
-- seed-media/pros and seed-media/trips (plus the older host and avatar photos).

-- ---------------------------------------------------------------------------
-- Taxonomy: the v2 Home categories (Beauty, Tutoring, Fitness, Repairs) and a
-- "north" tag for the Group Trips "North" filter.
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, kind, icon, sort_order, parent_id) values
  ('makeup', 'Makeup & Mehndi', 'service', 'diamond', 15, (select id from public.categories where slug = 'beauty')),
  ('fitness', 'Fitness & Yoga', 'service', 'activity', 16, (select id from public.categories where slug = 'health-wellness')),
  ('tutoring', 'Tutoring', 'service', 'teacher', 17, null),
  ('repairs', 'Home Repairs', 'service', 'home', 18, null)
on conflict (slug) do nothing;

insert into public.tags (slug, name) values ('north', 'Northern Areas') on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Solo pros: the business is the person (kind host -> provider_type solo_pro)
-- ---------------------------------------------------------------------------
create temp table seed_pros (
  n int, slug text, name text, role text, area text, city text, province text, postal text,
  lat float8, lng float8, avatar text, cover text, rating numeric, ratings int, bookings int, verified boolean
);
insert into seed_pros values
  (1,  'usman-tariq',     'Usman Tariq',     'Math tutor',          'G-11',            'Islamabad', 'Islamabad Capital Territory', '44000', 33.6687, 72.9970, 'pros/usman.jpg',      'pros/usman-cover.jpg',      4.9, 64,  120, true),
  (2,  'ayesha-khan',     'Ayesha Khan',     'Makeup artist',       'F-10',            'Islamabad', 'Islamabad Capital Territory', '44000', 33.6950, 73.0130, 'pros/ayesha.jpg',     'pros/ayesha-cover.jpg',     4.9, 58,  98,  true),
  (3,  'sana-malik',      'Sana Malik',      'Yoga coach',          'F-6',             'Islamabad', 'Islamabad Capital Territory', '44000', 33.7290, 73.0760, 'pros/sana.jpg',       'pros/sana-cover.jpg',       4.8, 41,  76,  true),
  (4,  'bilal-ahmed',     'Bilal Ahmed',     'Electrician',         'I-8',             'Islamabad', 'Islamabad Capital Territory', '44000', 33.6680, 73.0750, 'pros/bilal.jpg',      'pros/bilal.jpg',            4.7, 96,  210, true),
  (5,  'hamza-raza',      'Hamza Raza',      'Tour guide',          'Walled City',     'Lahore',    'Punjab',                      '54000', 31.5820, 74.3150, 'pros/hamza.jpg',      'trips/lahore-food-walk.jpg', 4.8, 33,  54,  true),
  (6,  'zara-butt',       'Zara Butt',       'Makeup artist',       'DHA Phase 6',     'Lahore',    'Punjab',                      '54792', 31.4720, 74.4580, 'hosts/host-2.png',    'hosts/host-2.png',          4.8, 37,  64,  true),
  (7,  'ali-hassan',      'Ali Hassan',      'Physics tutor',       'Johar Town',      'Lahore',    'Punjab',                      '54782', 31.4690, 74.2720, 'hosts/host-1.png',    'hosts/host-1.png',          4.7, 45,  88,  false),
  (8,  'mariam-iqbal',    'Mariam Iqbal',    'Personal trainer',    'Gulberg III',     'Lahore',    'Punjab',                      '54660', 31.5130, 74.3500, 'hosts/host-3.png',    'hosts/host-3.png',          4.9, 26,  45,  true),
  (9,  'faisal-qureshi',  'Faisal Qureshi',  'O level Maths tutor', 'Clifton',         'Karachi',   'Sindh',                       '75600', 24.8140, 67.0300, 'hosts/host-4.png',    'hosts/host-4.png',          4.8, 52,  102, true),
  (10, 'hira-siddiqui',   'Hira Siddiqui',   'Mehndi artist',       'Gulshan-e-Iqbal', 'Karachi',   'Sindh',                       '75300', 24.9210, 67.0930, 'avatars/avatar-1.png','avatars/avatar-1.png',      4.9, 40,  71,  true),
  (11, 'nida-shah',       'Nida Shah',       'Pilates coach',       'DHA Phase 5',     'Karachi',   'Sindh',                       '75500', 24.8170, 67.0420, 'avatars/avatar-2.png','avatars/avatar-2.png',      4.7, 22,  39,  false),
  (12, 'asad-khan',       'Asad Khan',       'Plumber',             'North Nazimabad', 'Karachi',   'Sindh',                       '74700', 24.9370, 67.0400, 'pros/bilal.jpg',      'pros/bilal.jpg',            4.6, 71,  150, true);

-- (pro n, service k, slug, title, summary, category, minutes, price, tags)
create temp table seed_pro_services (n int, k int, slug text, title text, summary text, category text, minutes int, price int, tags text[]);
insert into seed_pro_services values
  (1, 1, 'usman-grade-8-math', 'Grade 8 Math, home tuition', 'One-to-one maths at your home in G-11 or online.', 'tutoring', 60, 150000, '{}'),
  (1, 2, 'usman-o-level-crash', 'O level Maths crash course', 'Past papers and exam technique, 90 minutes.', 'tutoring', 90, 250000, '{}'),
  (2, 1, 'ayesha-bridal-makeup', 'Bridal makeup', 'Full bridal look at your home, trial included.', 'makeup', 180, 1200000, '{beauty}'),
  (2, 2, 'ayesha-party-makeup', 'Party makeup', 'Evening makeup and hair styling.', 'makeup', 90, 800000, '{beauty}'),
  (3, 1, 'sana-private-yoga', 'Private yoga session', 'Hatha yoga at your home or the F-6 studio.', 'fitness', 60, 200000, '{wellness}'),
  (3, 2, 'sana-park-yoga', 'Morning yoga in F-9 Park', 'Small group class under the trees.', 'fitness', 60, 120000, '{wellness,nature}'),
  (4, 1, 'bilal-electrical-check', 'Home electrical check', 'Wiring, breakers and earthing checked in an hour.', 'repairs', 60, 100000, '{}'),
  (4, 2, 'bilal-fan-install', 'Fan or light installation', 'Ceiling fans, lights and switches fitted.', 'repairs', 45, 150000, '{}'),
  (5, 1, 'hamza-walled-city-guide', 'Private Walled City guide (4 hours)', 'Gates, havelis and hidden mosques with a local.', 'tours-walks', 240, 600000, '{heritage,history,culture}'),
  (6, 1, 'zara-bridal-makeup', 'Bridal makeup', 'Bridal makeup and dupatta setting in DHA.', 'makeup', 180, 1500000, '{beauty}'),
  (6, 2, 'zara-engagement-makeup', 'Engagement makeup', 'Soft glam for engagements and mehndis.', 'makeup', 120, 900000, '{beauty}'),
  (7, 1, 'ali-fsc-physics', 'FSc Physics, home tuition', 'Concepts and numericals for FSc part 1 and 2.', 'tutoring', 60, 180000, '{}'),
  (8, 1, 'mariam-personal-training', 'Personal training session', 'Strength and mobility, at home or in the park.', 'fitness', 60, 250000, '{wellness,adventure}'),
  (9, 1, 'faisal-o-level-maths', 'O level Maths, online or home', 'Topic by topic with weekly tests.', 'tutoring', 60, 200000, '{}'),
  (10, 1, 'hira-bridal-mehndi', 'Bridal mehndi', 'Full hands and feet, traditional designs.', 'makeup', 180, 1000000, '{beauty,culture}'),
  (10, 2, 'hira-party-mehndi', 'Party mehndi', 'Both hands, one side, Arabic or Pakistani style.', 'makeup', 60, 350000, '{beauty,culture}'),
  (11, 1, 'nida-reformer-pilates', 'Reformer pilates session', 'Private reformer session in DHA.', 'fitness', 60, 300000, '{wellness}'),
  (12, 1, 'asad-plumbing-visit', 'Plumbing visit', 'Leaks, taps and blockages fixed.', 'repairs', 60, 100000, '{}'),
  (12, 2, 'asad-tank-cleaning', 'Water tank cleaning', 'Overhead or underground tank, cleaned and disinfected.', 'repairs', 120, 350000, '{}');

insert into public.businesses (id, slug, name, kind, status, tagline, description, phone, logo_url, cover_url, is_verified, rating_avg, rating_count)
select ('00000000-0000-4000-b000-' || lpad((500 + n)::text, 12, '0'))::uuid, slug, name, 'host', 'active', role,
       role || ' in ' || area || ', ' || city || '. Book directly on Moment.',
       '+92301000' || lpad((500 + n)::text, 4, '0'),
       'storage://seed-media/' || avatar, 'storage://seed-media/' || cover, verified, rating, ratings
from seed_pros;

update public.business_private bp set legal_name = p.name, contact_name = p.name,
  verified_at = case when p.verified then now() - interval '30 days' end
from seed_pros p
where bp.business_id = ('00000000-0000-4000-b000-' || lpad((500 + p.n)::text, 12, '0'))::uuid;

insert into public.business_locations (id, business_id, name, address_line1, area, city, province, postal_code, geo, is_primary)
select ('00000000-0000-4000-c000-' || lpad((500 + n)::text, 12, '0'))::uuid, ('00000000-0000-4000-b000-' || lpad((500 + n)::text, 12, '0'))::uuid,
       name, area || ', ' || city, area, city, province, postal,
       extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography, true
from seed_pros;

insert into public.staff_members (id, business_id, display_name, title, languages, is_host, is_bookable, avatar_url, rating_avg, rating_count)
select ('00000000-0000-4000-d000-' || lpad((500 + n)::text, 12, '0'))::uuid, ('00000000-0000-4000-b000-' || lpad((500 + n)::text, 12, '0'))::uuid,
       name, role, '{ur,en}', false, true, 'storage://seed-media/' || avatar, rating, ratings
from seed_pros;

insert into public.listings (
  id, business_id, type, booking_mode, slug, title, summary, description, category_id, location_id,
  city, duration_minutes, min_guests, max_guests, price_amount, price_unit, instant_book, cancellation_policy,
  languages, status, rating_avg, rating_count, booking_count, popularity_score
)
select ('00000000-0000-4000-e000-' || lpad((5000 + s.n * 10 + s.k)::text, 12, '0'))::uuid,
       ('00000000-0000-4000-b000-' || lpad((500 + s.n)::text, 12, '0'))::uuid, 'service', 'appointment', s.slug, s.title, s.summary, s.summary,
       (select id from public.categories where slug = s.category), ('00000000-0000-4000-c000-' || lpad((500 + s.n)::text, 12, '0'))::uuid,
       p.city, s.minutes, 1, 1, s.price, 'per_booking', true, 'moderate', '{ur,en}', 'published',
       p.rating, case when s.k = 1 then p.ratings * 2 / 3 else p.ratings / 3 end,
       case when s.k = 1 then p.bookings * 7 / 10 else p.bookings - p.bookings * 7 / 10 end,
       round((p.rating * ln(13 + p.ratings))::numeric, 4)
from seed_pro_services s join seed_pros p on p.n = s.n;

-- Single-service pros: their one service carries every booking.
update public.listings l set booking_count = p.bookings
from seed_pros p
where l.business_id = ('00000000-0000-4000-b000-' || lpad((500 + p.n)::text, 12, '0'))::uuid
  and not exists (select 1 from seed_pro_services s where s.n = p.n and s.k = 2);

insert into public.listing_media (business_id, listing_id, url, alt, sort_order)
select l.business_id, l.id, 'storage://seed-media/' || p.cover, l.title, 0
from seed_pro_services s join seed_pros p on p.n = s.n join public.listings l on l.slug = s.slug;

insert into public.listing_tags (business_id, listing_id, tag_id)
select l.business_id, l.id, t.id
from seed_pro_services s
join public.listings l on l.slug = s.slug
cross join lateral unnest(s.tags) as tag(slug)
join public.tags t on t.slug = tag.slug;

insert into public.listing_staff (business_id, listing_id, staff_id)
select l.business_id, l.id, ('00000000-0000-4000-d000-' || lpad((500 + s.n)::text, 12, '0'))::uuid
from seed_pro_services s join public.listings l on l.slug = s.slug;

-- Weekly hours for booking (ISO weekdays, Friday after Jummah) and the
-- business page's opening hours (0 = Sunday).
insert into public.staff_schedules (business_id, staff_id, location_id, weekday, start_time, end_time)
select ('00000000-0000-4000-b000-' || lpad((500 + p.n)::text, 12, '0'))::uuid, ('00000000-0000-4000-d000-' || lpad((500 + p.n)::text, 12, '0'))::uuid,
       ('00000000-0000-4000-c000-' || lpad((500 + p.n)::text, 12, '0'))::uuid, d.weekday, d.start_time, d.end_time
from seed_pros p
cross join (values
  (1, '09:00'::time, '21:00'::time), (2, '09:00', '21:00'), (3, '09:00', '21:00'),
  (4, '09:00', '21:00'), (5, '14:30', '21:00'), (6, '10:00', '21:00')
) as d(weekday, start_time, end_time);

insert into public.business_hours (business_id, weekday, opens_at, closes_at)
select ('00000000-0000-4000-b000-' || lpad((500 + p.n)::text, 12, '0'))::uuid, d.weekday, d.opens, d.closes
from seed_pros p
cross join (values
  (1, '09:00'::time, '21:00'::time), (2, '09:00', '21:00'), (3, '09:00', '21:00'),
  (4, '09:00', '21:00'), (5, '14:30', '21:00'), (6, '10:00', '21:00')
) as d(weekday, opens, closes);

-- ---------------------------------------------------------------------------
-- Tour companies and their Group Trips (kind operator -> tour_company).
-- Until the Group Trips model lands (Phase 9) a trip is an experience with
-- weekly departures; capacity is the seats on each departure. Titles leave out
-- the length: the cards add it from duration_minutes ("Hunza & Khunjerab, 5 days").
-- ---------------------------------------------------------------------------
create temp table seed_companies (n int, slug text, name text, tagline text, area text, city text, province text, postal text, lat float8, lng float8, guide text, rating numeric, ratings int);
insert into seed_companies values
  (1, 'northern-trails',       'Northern Trails',       'Small-group trips to the north',          'Blue Area',      'Islamabad', 'Islamabad Capital Territory', '44000', 33.7100, 73.0600, 'Imtiaz Ali',    4.8, 212),
  (2, 'karakoram-treks',       'Karakoram Treks',       'Treks to the meadows and glaciers',       'F-11 Markaz',    'Islamabad', 'Islamabad Capital Territory', '44000', 33.6840, 72.9880, 'Ali Khan',      4.9, 148),
  (3, 'safarnama-travels',     'Safarnama Travels',     'Weekend escapes from Lahore',             'Gulberg',        'Lahore',    'Punjab',                      '54660', 31.5160, 74.3430, 'Usman Ghani',   4.7, 96),
  (4, 'lahore-food-walks',     'Lahore Food Walks',     'Evening food walks in old Lahore',        'Androon Shehar', 'Lahore',    'Punjab',                      '54000', 31.5810, 74.3170, 'Bilal Sheikh',  4.8, 175),
  (5, 'coastline-expeditions', 'Coastline Expeditions', 'Coast and mountain trips from Karachi',   'Clifton',        'Karachi',   'Sindh',                       '75600', 24.8160, 67.0280, 'Salman Baloch', 4.7, 83);

-- (company n, trip k, slug, title, summary, category, minutes, price, seats, weekdays (ISO), start, photo, popularity, tags)
create temp table seed_trips (n int, k int, slug text, title text, summary text, category text, minutes int, price int, seats int, weekdays smallint[], start_time time, photo text, popularity numeric, tags text[]);
insert into seed_trips values
  (1, 1, 'hunza-khunjerab-5-days', 'Hunza & Khunjerab', 'Karakoram Highway, Attabad Lake and the Khunjerab Pass.', 'outdoor-adventure', 7200, 4500000, 8, '{5}', '06:00', 'trips/hunza.jpg', 30, '{north,adventure,nature,photography}'),
  (1, 2, 'naran-kaghan-4-days', 'Naran & Kaghan', 'Saif-ul-Malook, Babusar Top and riverside camps.', 'outdoor-adventure', 5760, 3200000, 12, '{4}', '06:00', 'listings/plane-window.jpg', 27.5, '{north,nature,adventure}'),
  (2, 1, 'fairy-meadows-trek-3-days', 'Fairy Meadows trek', 'Jeep to Tato, trek to the meadows, Nanga Parbat at sunrise.', 'outdoor-adventure', 4320, 2800000, 6, '{6}', '05:30', 'trips/fairy-meadows.jpg', 29.5, '{north,hiking,nature,adventure}'),
  (2, 2, 'skardu-deosai-6-days', 'Skardu & Deosai', 'Shangrila, Deosai plains and Sheosar Lake.', 'outdoor-adventure', 8640, 6500000, 10, '{5}', '06:00', 'listings/kids-adventure.jpg', 28, '{north,nature,photography,adventure}'),
  (3, 1, 'swat-valley-4-days', 'Swat Valley', 'Malam Jabba, Kalam and the Ushu forest.', 'outdoor-adventure', 5760, 3800000, 14, '{4}', '05:00', 'listings/old-town-walk.jpg', 27, '{north,nature,family-friendly}'),
  (3, 2, 'murree-nathia-gali-weekend', 'Murree & Nathia Gali weekend', 'Pine walks on the Pipeline Track and Mall Road nights.', 'outdoor-adventure', 2880, 1600000, 16, '{6}', '06:00', 'trips/fairy-meadows.jpg', 26, '{north,nature,family-friendly}'),
  (4, 1, 'lahore-food-walk', 'Lahore food walk', 'Six stops from Gawalmandi to Lakshmi Chowk.', 'food-drink', 240, 350000, 12, '{1,2,3,4,5,6,7}', '19:00', 'trips/lahore-food-walk.jpg', 28.5, '{food,street-food,culture,nightlife}'),
  (5, 1, 'gorakh-hill-2-days', 'Gorakh Hill camping', 'Sunset at 5,700 feet and a night under the stars.', 'outdoor-adventure', 2880, 1800000, 12, '{6}', '06:00', 'listings/kids-adventure.jpg', 26.5, '{adventure,nature,hiking}'),
  (5, 2, 'kund-malir-hingol-day', 'Kund Malir & Hingol day trip', 'Coastal Highway, Princess of Hope and an empty beach.', 'day-trips', 900, 900000, 20, '{7}', '05:00', 'listings/plane-window.jpg', 25.5, '{water,nature,adventure}');

insert into public.businesses (id, slug, name, kind, status, tagline, description, phone, logo_url, cover_url, is_verified, rating_avg, rating_count)
select ('00000000-0000-4000-b000-' || lpad((600 + n)::text, 12, '0'))::uuid, slug, name, 'operator', 'active', tagline,
       tagline || '. Licensed operator with local guides.', '+92302000' || lpad((600 + n)::text, 4, '0'),
       null, null, true, rating, ratings
from seed_companies;

update public.business_private bp set legal_name = c.name || ' (Pvt) Ltd', contact_name = c.guide, verified_at = now() - interval '90 days'
from seed_companies c
where bp.business_id = ('00000000-0000-4000-b000-' || lpad((600 + c.n)::text, 12, '0'))::uuid;

insert into public.business_locations (id, business_id, name, address_line1, area, city, province, postal_code, geo, is_primary)
select ('00000000-0000-4000-c000-' || lpad((600 + n)::text, 12, '0'))::uuid, ('00000000-0000-4000-b000-' || lpad((600 + n)::text, 12, '0'))::uuid,
       name || ' office', area || ', ' || city, area, city, province, postal,
       extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography, true
from seed_companies;

insert into public.business_hours (business_id, weekday, opens_at, closes_at)
select ('00000000-0000-4000-b000-' || lpad((600 + c.n)::text, 12, '0'))::uuid, d.weekday, '09:00'::time, '18:00'::time
from seed_companies c cross join generate_series(1, 6) as d(weekday);

insert into public.staff_members (id, business_id, display_name, title, languages, is_host, is_bookable)
select ('00000000-0000-4000-d000-' || lpad((600 + n)::text, 12, '0'))::uuid, ('00000000-0000-4000-b000-' || lpad((600 + n)::text, 12, '0'))::uuid,
       guide, 'Trip leader', '{ur,en}', true, false
from seed_companies;

insert into public.listings (
  id, business_id, type, booking_mode, slug, title, summary, description, category_id, location_id,
  city, duration_minutes, min_guests, max_guests, price_amount, price_unit, instant_book, cancellation_policy,
  languages, includes, excludes, status, rating_avg, rating_count, booking_count, popularity_score
)
select ('00000000-0000-4000-e000-' || lpad((6000 + t.n * 10 + t.k)::text, 12, '0'))::uuid,
       ('00000000-0000-4000-b000-' || lpad((600 + t.n)::text, 12, '0'))::uuid, 'experience', 'slot', t.slug, t.title, t.summary, t.summary,
       (select id from public.categories where slug = t.category), ('00000000-0000-4000-c000-' || lpad((600 + t.n)::text, 12, '0'))::uuid,
       c.city, t.minutes, 1, t.seats, t.price, 'per_person', true, 'moderate', '{ur,en}',
       '{Transport,Trip leader,Stays}', '{Personal expenses}', 'published',
       c.rating, 20 + (t.n * 13 + t.k * 7) % 80, 40 + (t.n * 17 + t.k * 11) % 120, t.popularity
from seed_trips t join seed_companies c on c.n = t.n;

insert into public.listing_media (business_id, listing_id, url, alt, sort_order)
select l.business_id, l.id, 'storage://seed-media/' || t.photo, l.title, 0
from seed_trips t join public.listings l on l.slug = t.slug;

insert into public.listing_tags (business_id, listing_id, tag_id)
select l.business_id, l.id, tg.id
from seed_trips t
join public.listings l on l.slug = t.slug
cross join lateral unnest(t.tags) as tag(slug)
join public.tags tg on tg.slug = tag.slug;

insert into public.listing_staff (business_id, listing_id, staff_id)
select l.business_id, l.id, ('00000000-0000-4000-d000-' || lpad((600 + t.n)::text, 12, '0'))::uuid
from seed_trips t join public.listings l on l.slug = t.slug;

-- Departures for the next 90 days (slots are generated by trigger).
insert into public.availability_rules (business_id, listing_id, staff_id, weekdays, start_time, capacity, valid_from)
select l.business_id, l.id, ('00000000-0000-4000-d000-' || lpad((600 + t.n)::text, 12, '0'))::uuid,
       t.weekdays, t.start_time, t.seats, (now() at time zone 'Asia/Karachi')::date
from seed_trips t join public.listings l on l.slug = t.slug;

drop table seed_pros, seed_pro_services, seed_companies, seed_trips;
