-- Adventure Quiz v2 (Phase 10): v2 results for Ali and the Uni Friends group,
-- so the badge, Adventure stats (with a drift note) and Group personality have
-- data. Runs after seed.sql (which gives some consumers a v1 result) and
-- seeds/v2_groups.sql. Fictional people. Scores are 0 to 100 towards Thrill,
-- Nature, Small circle and Planner.

-- Type tags: seed.sql adds most listing tags after the migrations ran.
select private.refresh_quiz_badge_tags();

with v2 (user_id, pace, setting, company, style, adjusted, taken_at) as (values
  -- Ali: a month ago, then again last week (moved 3 towards Planner)
  ('00000000-0000-4000-a000-000000000099'::uuid, 80, 72, 61, 42, false, now() - interval '40 days'),
  ('00000000-0000-4000-a000-000000000099'::uuid, 80, 72, 61, 45, false, now() - interval '8 days'),
  -- Uni Friends
  ('00000000-0000-4000-a000-000000000021'::uuid, 35, 30, 40, 70, false, now() - interval '20 days'), -- Hamza: Foodie Organizer
  ('00000000-0000-4000-a000-000000000022'::uuid, 70, 75, 65, 70, true, now() - interval '15 days'), -- Fatima: Trail Planner (adjusted)
  ('00000000-0000-4000-a000-000000000025'::uuid, 35, 70, 60, 40, false, now() - interval '2 days') -- Usman: Lakeside Dreamer, new
)
insert into public.quiz_results (user_id, quiz_version, trait_scores, pace, setting, company, style, type_code, adjusted, taken_at)
select user_id, 2,
  jsonb_build_object('pace', pace, 'setting', setting, 'company', company, 'style', style),
  pace, setting, company, style, private.quiz_type_code(pace, setting, company, style), adjusted, taken_at
from v2;

-- Badges follow each person's latest type.
select private.set_quiz_badge(r.user_id, r.type_code)
from (
  select distinct on (user_id) user_id, type_code
  from public.quiz_results
  where quiz_version = 2
  order by user_id, taken_at desc
) r;

update public.quiz_results r set badge_id = b.id
from public.badges b
where r.quiz_version = 2 and b.code = r.type_code and r.badge_id is null;
