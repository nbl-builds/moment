-- Adventure Quiz v2 (mobile Phase 10, Figma App Design 2 1981:3551).
--
-- About 40 questions over four spectrums (Pace, Setting, Company, Style) give
-- one of 16 types. The questions and the type copy live in the app's data file
-- (packages/shared/src/quiz/adventure-quiz.json); the app scores the answers and
-- saves the four scores here. The server works out the type code from them.
--
-- 1. quiz_results: four scores (0 to 100, the share towards the left side:
--    Thrill, Nature, Small circle, Planner), type_code, adjusted, taken_at.
--    v1 results (6 questions, 6 badges) stay as they are, readable, with
--    quiz_version 1. Retaking no longer deletes earlier results: they are the
--    history behind Adventure stats ("you moved 3% towards Planner").
-- 2. The 16 types are personality badges (code = type code), with tag weights,
--    so "Just for you" (just_for_you) and group picks (group_picks) use them
--    through badge_tags as before. The six v1 badges are retired, not deleted:
--    profiles that still show one keep it until they take the new quiz.
-- 3. RPCs: save_quiz_result, adjust_quiz_result ("Does this feel like you?"),
--    adventure_stats (Menu) and group_personality (a group's members' scores).
--    The v1 submit_quiz and its "retake replaces" rule are dropped.

-- ---------------------------------------------------------------------------
-- 1. quiz_results
-- ---------------------------------------------------------------------------
alter table public.quiz_results rename column completed_at to taken_at;
alter index public.quiz_results_user_idx rename to quiz_results_user_taken_idx;

alter table public.quiz_results
  add column quiz_version smallint not null default 1 check (quiz_version in (1, 2)),
  add column pace smallint check (pace between 0 and 100),
  add column setting smallint check (setting between 0 and 100),
  add column company smallint check (company between 0 and 100),
  add column style smallint check (style between 0 and 100),
  add column type_code text check (type_code ~ '^[TC][NU][SB][PF]$'),
  add column adjusted boolean not null default false,
  add column answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  add constraint quiz_results_v2_complete check (
    quiz_version = 1
    or (pace is not null and setting is not null and company is not null and style is not null and type_code is not null)
  );
alter table public.quiz_results alter column answer_ids set default '{}';

comment on column public.quiz_results.quiz_version is '1: the six-question quiz (trait_scores, badge_id); 2: Adventure Quiz v2 (four spectrum scores and type_code).';
comment on column public.quiz_results.pace is 'v2: 0 to 100 towards Thrill (else Chill). After "Does this feel like you?" this is the adjusted value.';
comment on column public.quiz_results.setting is 'v2: 0 to 100 towards Nature (else City).';
comment on column public.quiz_results.company is 'v2: 0 to 100 towards Small circle (else Big crowd).';
comment on column public.quiz_results.style is 'v2: 0 to 100 towards Planner (else Spontaneous).';
comment on column public.quiz_results.type_code is 'v2: one letter per spectrum, T/C N/U S/B P/F (e.g. TNSF). Matches badges.code.';
comment on column public.quiz_results.adjusted is 'v2: the user moved a bar or picked another type. trait_scores keeps the scores the answers gave.';
comment on column public.quiz_results.answers is 'v2: question id to answer (statement 1 to 7, picture choice index), from the data file version the user took.';
comment on column public.quiz_results.taken_at is 'When the quiz was finished.';

-- Type code from the four scores: 50 or more is the left side.
create function private.quiz_type_code(p_pace integer, p_setting integer, p_company integer, p_style integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select (case when p_pace >= 50 then 'T' else 'C' end)
      || (case when p_setting >= 50 then 'N' else 'U' end)
      || (case when p_company >= 50 then 'S' else 'B' end)
      || (case when p_style >= 50 then 'P' else 'F' end);
$$;

-- ---------------------------------------------------------------------------
-- 2. The 16 types as personality badges (names are placeholders, not approved)
-- ---------------------------------------------------------------------------
insert into public.badges (code, name, description, kind, sort_order) values
  ('TNSF', 'Wild Wanderer', 'You chase views and a bit of adrenaline, with a few close friends and no fixed plan.', 'personality', 101),
  ('TNSP', 'Trail Planner', 'You love wild places and big days out, with a small crew and a solid plan.', 'personality', 102),
  ('TNBF', 'Campfire Crew', 'You head for the hills with a big crowd and work it out as you go.', 'personality', 103),
  ('TNBP', 'Summit Squad', 'Big outdoor goals, a big team and a plan that gets everyone to the top.', 'personality', 104),
  ('TUSF', 'Street Explorer', 'You find a city''s hidden corners on foot, with a friend or two and no map.', 'personality', 105),
  ('TUSP', 'City Strategist', 'You see a city at full speed, with a short list of people and a tight plan.', 'personality', 106),
  ('TUBF', 'Festival Chaser', 'Loud, late and full of people: you go wherever the energy is.', 'personality', 107),
  ('TUBP', 'Tour Leader', 'You rally the crowd, book the tickets and lead the way across town.', 'personality', 108),
  ('CNSF', 'Lakeside Dreamer', 'Slow mornings by the water with your favourite people and no alarm.', 'personality', 109),
  ('CNSP', 'Cabin Curator', 'A quiet cabin, a good book and a plan for every cosy detail.', 'personality', 110),
  ('CNBF', 'Picnic Host', 'You gather everyone outdoors for long, easy days with plenty of food.', 'personality', 111),
  ('CNBP', 'Retreat Planner', 'You plan calm getaways for the whole crew, down to the last snack.', 'personality', 112),
  ('CUSF', 'Café Hopper', 'Good coffee, good company and wherever the afternoon takes you.', 'personality', 113),
  ('CUSP', 'Culture Collector', 'Museums, galleries and a well-planned day with someone who gets it.', 'personality', 114),
  ('CUBF', 'Social Butterfly', 'You turn any dinner into a party and know someone everywhere.', 'personality', 115),
  ('CUBP', 'Foodie Organizer', 'You book the big table, pick the menu and make sure everyone comes.', 'personality', 116)
on conflict (code) do update set name = excluded.name, description = excluded.description, kind = 'personality', is_active = true;

-- v1 badges stay for old results and profiles, but nobody earns them any more.
update public.badges set is_active = false
where kind = 'personality' and code::text !~ '^[TC][NU][SB][PF]$';

-- Listing tags per spectrum side; a type gets the tags of its four sides.
-- Data, so the Moment team can tune it. Missing tags are skipped.
create table private.quiz_side_tags (
  letter text not null check (letter ~ '^[TCNUSBPF]$'),
  tag_slug text not null,
  weight numeric(4, 2) not null check (weight > 0),
  primary key (letter, tag_slug)
);
insert into private.quiz_side_tags (letter, tag_slug, weight) values
  ('T', 'adventure', 3), ('T', 'hiking', 1), ('T', 'water', 1),
  ('C', 'wellness', 3), ('C', 'beauty', 1), ('C', 'food', 1),
  ('N', 'nature', 3), ('N', 'hiking', 2), ('N', 'water', 1), ('N', 'photography', 1),
  ('U', 'culture', 2), ('U', 'heritage', 1), ('U', 'history', 1), ('U', 'food', 1), ('U', 'street-food', 1), ('U', 'art', 1), ('U', 'nightlife', 1),
  ('S', 'cooking', 1), ('S', 'art', 1), ('S', 'photography', 1),
  ('B', 'nightlife', 2), ('B', 'family-friendly', 1), ('B', 'street-food', 1), ('B', 'local-fun', 1),
  ('P', 'heritage', 1), ('P', 'history', 1), ('P', 'must-try', 1),
  ('F', 'local-fun', 1), ('F', 'street-food', 1);

-- Rebuilds the 16 types' badge_tags from quiz_side_tags. Run again after
-- changing quiz_side_tags or adding tags (the local seed calls it too).
create function private.refresh_quiz_badge_tags()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.badge_tags bt using public.badges b
  where bt.badge_id = b.id and b.code::text ~ '^[TC][NU][SB][PF]$';
  insert into public.badge_tags (badge_id, tag_id, weight)
  select b.id, t.id, sum(s.weight)
  from public.badges b
  join private.quiz_side_tags s on strpos(b.code::text, s.letter) > 0
  join public.tags t on t.slug = s.tag_slug
  where b.code::text ~ '^[TC][NU][SB][PF]$'
  group by b.id, t.id;
$$;
revoke all on function private.refresh_quiz_badge_tags() from public;
select private.refresh_quiz_badge_tags();

-- The v1 questions are no longer asked.
update public.quiz_questions set is_active = false;
drop function public.submit_quiz(uuid[]);

-- ---------------------------------------------------------------------------
-- 3. RPCs
-- ---------------------------------------------------------------------------
-- The user's personality badge follows their latest type.
create function private.set_quiz_badge(p_user_id uuid, p_type_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_badge_id uuid;
begin
  select id into v_badge_id from public.badges where code = p_type_code and kind = 'personality';
  delete from public.user_badges ub
  using public.badges b
  where ub.badge_id = b.id and ub.user_id = p_user_id and ub.source = 'quiz' and b.kind = 'personality'
    and b.id is distinct from v_badge_id;
  if v_badge_id is not null then
    insert into public.user_badges (user_id, badge_id, source) values (p_user_id, v_badge_id, 'quiz')
    on conflict do nothing;
  end if;
  update public.profiles set personality_badge_id = v_badge_id where id = p_user_id;
  return v_badge_id;
end;
$$;

create function private.check_quiz_scores(p_pace integer, p_setting integer, p_company integer, p_style integer)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_pace is null or p_setting is null or p_company is null or p_style is null
     or least(p_pace, p_setting, p_company, p_style) < 0 or greatest(p_pace, p_setting, p_company, p_style) > 100 then
    raise exception 'Scores must be between 0 and 100' using errcode = '22023';
  end if;
end;
$$;

-- Finished quiz: saves the scores the answers gave, sets the badge. Earlier
-- results are kept (Adventure stats compares them).
create function public.save_quiz_result(
  p_pace integer, p_setting integer, p_company integer, p_style integer, p_answers jsonb default '{}'
)
returns public.quiz_results
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_result public.quiz_results;
begin
  if v_uid is null then
    raise exception 'Sign in to save your type' using errcode = '42501';
  end if;
  perform private.check_quiz_scores(p_pace, p_setting, p_company, p_style);
  if jsonb_typeof(coalesce(p_answers, '{}')) <> 'object' then
    raise exception 'Answers must be an object' using errcode = '22023';
  end if;
  v_code := private.quiz_type_code(p_pace, p_setting, p_company, p_style);

  insert into public.quiz_results (
    user_id, quiz_version, trait_scores, answers, pace, setting, company, style, type_code, badge_id, taken_at
  ) values (
    v_uid, 2,
    jsonb_build_object('pace', p_pace, 'setting', p_setting, 'company', p_company, 'style', p_style),
    coalesce(p_answers, '{}'), p_pace, p_setting, p_company, p_style, v_code,
    private.set_quiz_badge(v_uid, v_code),
    clock_timestamp() -- the moment it was saved, so two saves never tie
  )
  returning * into v_result;
  return v_result;
end;
$$;

-- "Does this feel like you?": moves the bars (or picks another type) on the
-- user's latest v2 result. trait_scores keeps what the answers gave.
create function public.adjust_quiz_result(
  p_result_id uuid, p_pace integer, p_setting integer, p_company integer, p_style integer
)
returns public.quiz_results
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_result public.quiz_results;
  v_latest uuid;
begin
  if v_uid is null then
    raise exception 'Sign in to save your type' using errcode = '42501';
  end if;
  perform private.check_quiz_scores(p_pace, p_setting, p_company, p_style);
  select r.id into v_latest from public.quiz_results r
  where r.user_id = v_uid and r.quiz_version = 2
  order by r.taken_at desc, r.id desc limit 1;
  if v_latest is null or p_result_id is distinct from v_latest then
    raise exception 'Only your latest result can be adjusted' using errcode = '42501';
  end if;
  v_code := private.quiz_type_code(p_pace, p_setting, p_company, p_style);

  update public.quiz_results
  set pace = p_pace, setting = p_setting, company = p_company, style = p_style, type_code = v_code,
      adjusted = true, badge_id = private.set_quiz_badge(v_uid, v_code)
  where id = p_result_id
  returning * into v_result;
  return v_result;
end;
$$;

-- Adventure stats (Menu 1983:3762): what the user has done on Moment, for the
-- counters and the level. Trips are completed Group Trip bookings; rating is
-- the average of the reviews they wrote.
create function public.adventure_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'bookings', (select count(*) from public.bookings b where b.consumer_id = (select auth.uid()) and b.status = 'completed'),
    'trips', (
      select count(*) from public.bookings b
      where b.consumer_id = (select auth.uid()) and b.status = 'completed' and b.listing_id is not null
        and private.is_group_trip(b.listing_id)
    ),
    'reviews', (select count(*) from public.reviews r where r.author_id = (select auth.uid())),
    'rating', (select round(avg(r.rating)::numeric, 1) from public.reviews r where r.author_id = (select auth.uid()))
  )
  where (select auth.uid()) is not null;
$$;

-- Group personality (1983:3881): each active member's latest v2 scores, for
-- members of the group only. Members without a v2 result come back with nulls.
create function public.group_personality(p_group_id uuid)
returns table (user_id uuid, pace smallint, setting smallint, company smallint, style smallint, type_code text, taken_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, r.pace, r.setting, r.company, r.style, r.type_code, r.taken_at
  from public.group_members m
  left join lateral (
    select q.pace, q.setting, q.company, q.style, q.type_code, q.taken_at
    from public.quiz_results q
    where q.user_id = m.user_id and q.quiz_version = 2
    order by q.taken_at desc, q.id desc
    limit 1
  ) r on true
  where m.group_id = p_group_id and m.status = 'active'
    and private.is_group_member(p_group_id);
$$;

comment on function public.save_quiz_result is 'Adventure Quiz v2: saves a finished quiz (four 0 to 100 scores and the answers), sets the type badge, keeps earlier results.';
comment on function public.adjust_quiz_result is 'Adventure Quiz v2 "Does this feel like you?": moves the latest result''s bars or type; marks it adjusted.';
comment on function public.adventure_stats is 'Adventure stats: completed bookings, completed Group Trips, reviews written and their average rating.';
comment on function public.group_personality is 'Group personality: active members'' latest v2 quiz scores (members only).';

revoke all on function public.save_quiz_result(integer, integer, integer, integer, jsonb) from public, anon;
grant execute on function public.save_quiz_result(integer, integer, integer, integer, jsonb) to authenticated;
revoke all on function public.adjust_quiz_result(uuid, integer, integer, integer, integer) from public, anon;
grant execute on function public.adjust_quiz_result(uuid, integer, integer, integer, integer) to authenticated;
revoke all on function public.adventure_stats() from public, anon;
grant execute on function public.adventure_stats() to authenticated;
revoke all on function public.group_personality(uuid) from public, anon;
grant execute on function public.group_personality(uuid) to authenticated;
revoke all on function private.set_quiz_badge(uuid, text) from public;
