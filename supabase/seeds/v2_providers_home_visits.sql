-- Mobile v2 listing pages: home visits and "Recent work" for the solo pros
-- seeded in v2_providers.sql (runs after it: seeds run in name order).
-- Fictional people; areas are real neighbourhoods in their city.

-- Solo pros who come to you: a radius around their base, or named areas.
update public.businesses b set comes_to_you = true, service_radius_km = v.radius, service_areas = v.areas
from (values
  ('ayesha-khan',    null::numeric, array['F-10', 'F-11', 'F-7', 'E-11', 'G-11']),
  ('usman-tariq',    8,             '{}'::text[]),
  ('sana-malik',     6,             '{}'::text[]),
  ('bilal-ahmed',    15,            '{}'::text[]),
  ('zara-butt',      null,          array['DHA Phase 5', 'DHA Phase 6', 'Gulberg III', 'Model Town']),
  ('mariam-iqbal',   10,            '{}'::text[]),
  ('hira-siddiqui',  null,          array['Gulshan-e-Iqbal', 'PECHS', 'Clifton', 'DHA Phase 5']),
  ('asad-khan',      12,            '{}'::text[])
) as v(slug, radius, areas)
where b.slug = v.slug;

-- Per-service overrides: classes held at the pro's own place.
update public.listings set comes_to_you = false
where slug in ('sana-park-yoga', 'usman-o-level-crash');

-- Recent work (Solo pro profile, Portfolio): photos from the seed media bucket.
insert into public.business_photos (business_id, url, alt, sort_order)
select b.id, 'storage://seed-media/' || v.path, v.alt, v.sort_order
from (values
  ('ayesha-khan', 'pros/ayesha.jpg', 'Party look', 0),
  ('ayesha-khan', 'listings/spa-facial.jpg', 'Bridal prep', 1),
  ('ayesha-khan', 'pros/ayesha-cover.jpg', 'Bridal makeup', 2),
  ('ayesha-khan', 'business/spa-2.jpg', 'Evening glam', 3),
  ('sana-malik', 'pros/sana-cover.jpg', 'Morning class', 0),
  ('sana-malik', 'pros/sana.jpg', 'Private session', 1),
  ('usman-tariq', 'pros/usman-cover.jpg', 'Home tuition', 0),
  ('usman-tariq', 'pros/usman.jpg', 'Exam prep', 1),
  ('hira-siddiqui', 'avatars/avatar-1.png', 'Bridal mehndi', 0),
  ('zara-butt', 'hosts/host-2.png', 'Engagement look', 0)
) as v(slug, path, alt, sort_order)
join public.businesses b on b.slug = v.slug;
