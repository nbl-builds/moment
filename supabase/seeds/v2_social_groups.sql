-- Mobile v2 inside a group (Phase 8b): members' interests and quiz badges,
-- suggestions with votes, chat with a suggestion card and a vote, a bucket
-- list shared with Uni Friends and one Ali can edit. Runs after
-- seeds/v2_groups.sql and v2_providers.sql (file order: the trips come from v2_providers). Fictional people and groups.

-- Quiz badges for the members who had none (Members shows them).
update public.profiles p set personality_badge_id = b.id
from (values
  ('00000000-0000-4000-a000-000000000031', 'culture-seeker'),
  ('00000000-0000-4000-a000-000000000032', 'foodie-explorer'),
  ('00000000-0000-4000-a000-000000000033', 'zen-wanderer')
) as v (user_id, code)
join public.badges b on b.code::text = v.code
where p.id = v.user_id::uuid and p.personality_badge_id is null;

-- What each Uni Friends member is into.
update public.group_members m set interest_tag_ids = array(select id from public.tags where slug = any (v.slugs))
from (values
  ('00000000-0000-4000-a000-000000000099', array['mountains', 'lakes', 'photography']),
  ('00000000-0000-4000-a000-000000000021', array['mountains', 'camping', 'road-trips']),
  ('00000000-0000-4000-a000-000000000022', array['food-walks', 'bbq', 'cafes']),
  ('00000000-0000-4000-a000-000000000025', array['hiking', 'road-trips', 'bbq'])
) as v (user_id, slugs)
where m.group_id = '00000000-0000-4000-7100-000000000011' and m.user_id = v.user_id::uuid;

-- Suggestions. Each one also posts a card in the group chat (trigger).
insert into public.group_suggestions (id, group_id, suggested_by, listing_id, note, status, decided_at, created_at) values
  -- Uni Friends
  ('00000000-0000-4000-7200-000000000001', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000021',
   '00000000-0000-4000-e000-000000006012', 'Closer than Hunza, good for a long weekend', 'decided', now() - interval '2 days', now() - interval '3 days'),
  ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000022',
   '00000000-0000-4000-e000-000000006021', 'Should we do this in July?', 'open', null, now() - interval '5 hours'),
  ('00000000-0000-4000-7200-000000000003', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000021',
   '00000000-0000-4000-e000-000000000331', null, 'open', null, now() - interval '3 hours'),
  -- Ahmed family
  ('00000000-0000-4000-7200-000000000004', '00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000032',
   '00000000-0000-4000-e000-000000005021', 'For Ayesha''s mehndi, she does home visits', 'open', null, now() - interval '1 day'),
  -- Islamabad Hikers
  ('00000000-0000-4000-7200-000000000005', '00000000-0000-4000-7100-000000000001', '00000000-0000-4000-a000-000000000099',
   '00000000-0000-4000-e000-000000000003', 'Sunrise paddle before the heat', 'open', null, now() - interval '2 days');

insert into public.group_suggestion_votes (suggestion_id, user_id, vote) values
  ('00000000-0000-4000-7200-000000000001', '00000000-0000-4000-a000-000000000099', 'yes'),
  ('00000000-0000-4000-7200-000000000001', '00000000-0000-4000-a000-000000000021', 'yes'),
  ('00000000-0000-4000-7200-000000000001', '00000000-0000-4000-a000-000000000022', 'yes'),
  ('00000000-0000-4000-7200-000000000001', '00000000-0000-4000-a000-000000000025', 'yes'),
  -- Fairy Meadows: 3 of 4 in, Ali hasn't voted yet
  ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-a000-000000000022', 'yes'),
  ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-a000-000000000021', 'yes'),
  ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-a000-000000000025', 'yes'),
  -- Food walk: 1 yes, 2 no, 1 waiting
  ('00000000-0000-4000-7200-000000000003', '00000000-0000-4000-a000-000000000021', 'yes'),
  ('00000000-0000-4000-7200-000000000003', '00000000-0000-4000-a000-000000000022', 'no'),
  ('00000000-0000-4000-7200-000000000003', '00000000-0000-4000-a000-000000000025', 'no'),
  ('00000000-0000-4000-7200-000000000004', '00000000-0000-4000-a000-000000000032', 'yes'),
  ('00000000-0000-4000-7200-000000000004', '00000000-0000-4000-a000-000000000024', 'yes'),
  ('00000000-0000-4000-7200-000000000005', '00000000-0000-4000-a000-000000000099', 'yes'),
  ('00000000-0000-4000-7200-000000000005', '00000000-0000-4000-a000-000000000021', 'yes');

-- A vote in the Uni Friends chat.
insert into public.group_polls (id, group_id, created_by, question, options, created_at) values
  ('00000000-0000-4000-7300-000000000001', '00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000021',
   'Dinner on Saturday: Monal or BBQ night?', array['Monal', 'BBQ night'], now() - interval '40 minutes');
insert into public.group_poll_votes (poll_id, user_id, option_index) values
  ('00000000-0000-4000-7300-000000000001', '00000000-0000-4000-a000-000000000021', 0),
  ('00000000-0000-4000-7300-000000000001', '00000000-0000-4000-a000-000000000022', 0),
  ('00000000-0000-4000-7300-000000000001', '00000000-0000-4000-a000-000000000025', 1);

-- Uni Friends chat, around the suggestion cards and the vote.
insert into public.messages (conversation_id, sender_id, body, attachments, created_at)
select c.id, v.sender::uuid, v.body, v.attachments::jsonb, now() - v.ago::interval
from public.conversations c
cross join (values
  ('00000000-0000-4000-a000-000000000021', 'Exams end on the 12th. North trip after?', '[]', '1 day 2 hours'),
  ('00000000-0000-4000-a000-000000000025', 'Yes! I can take my car, fits four', '[]', '1 day 1 hour'),
  ('00000000-0000-4000-a000-000000000099', 'Fairy Meadows looks unreal. Let me check dates at home', '[]', '4 hours 30 minutes'),
  ('00000000-0000-4000-a000-000000000022', 'Who''s bringing the BBQ masala?', '[]', '2 hours'),
  ('00000000-0000-4000-a000-000000000099', 'Me. Also bringing my power bank', '[]', '1 hour 50 minutes'),
  ('00000000-0000-4000-a000-000000000021', null, '[{"type": "poll", "poll_id": "00000000-0000-4000-7300-000000000001"}]', '40 minutes'),
  ('00000000-0000-4000-a000-000000000025', 'BBQ night for me, Monal is always packed', '[]', '20 minutes')
) as v (sender, body, attachments, ago)
where c.group_id = '00000000-0000-4000-7100-000000000011' and c.type = 'group';

-- Bucket lists: Hamza shares "North trip ideas" with Uni Friends; Fatima
-- invites Ali to edit "Lahore eats".
insert into public.bucket_lists (id, user_id, name, visibility, group_id) values
  ('00000000-0000-4000-b200-000000000001', '00000000-0000-4000-a000-000000000021', 'North trip ideas', 'shared', '00000000-0000-4000-7100-000000000011'),
  ('00000000-0000-4000-b200-000000000002', '00000000-0000-4000-a000-000000000022', 'Lahore eats', 'shared', null);
insert into public.bucket_list_items (bucket_list_id, user_id, added_by, listing_id) values
  ('00000000-0000-4000-b200-000000000001', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-e000-000000006011'),
  ('00000000-0000-4000-b200-000000000001', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-e000-000000006022'),
  ('00000000-0000-4000-b200-000000000001', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-e000-000000000035'),
  ('00000000-0000-4000-b200-000000000002', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-e000-000000006041'),
  ('00000000-0000-4000-b200-000000000002', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-e000-000000000004');
insert into public.bucket_list_members (bucket_list_id, user_id, invited_by) values
  ('00000000-0000-4000-b200-000000000002', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-a000-000000000022');
