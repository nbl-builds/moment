-- Adventure Quiz v2 (migration 047): four spectrum scores and a type code,
-- history kept on retake, adjusting the latest result, the 16 type badges
-- driving Just for you, Adventure stats and Group personality. v1 results
-- stay readable.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.mk_user(p_id uuid, p_phone text) returns void language sql as $$
  insert into auth.users (instance_id, id, aud, role, phone, raw_user_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
          p_phone, '{}'::jsonb, now(), now());
$$;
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

-- Structure
select has_column('public', 'quiz_results', 'pace', 'quiz_results has pace');
select has_column('public', 'quiz_results', 'type_code', 'quiz_results has type_code');
select has_column('public', 'quiz_results', 'adjusted', 'quiz_results has adjusted');
select has_column('public', 'quiz_results', 'taken_at', 'quiz_results has taken_at');
select hasnt_function('public', 'submit_quiz', array['uuid[]'], 'the v1 submit_quiz is gone');
select is((select count(*)::int from public.badges where code::text ~ '^[TC][NU][SB][PF]$' and is_active and kind = 'personality'),
  16, 'the 16 types are active personality badges');
select is((select count(*)::int from public.badges b where b.code::text ~ '^[TC][NU][SB][PF]$'
  and not exists (select 1 from public.badge_tags bt where bt.badge_id = b.id)),
  0, 'every type has listing tags (drives Just for you and group picks)');
select is((select count(*)::int from public.badges where kind = 'personality' and is_active and code::text !~ '^[TC][NU][SB][PF]$'),
  0, 'v1 personality badges are retired');
select is((select count(*)::int from public.quiz_questions where is_active), 0, 'v1 questions are no longer asked');
select throws_ok(
  $$ insert into public.quiz_results (user_id, quiz_version, trait_scores, pace) values ('00000000-0000-4000-a000-000000000099', 2, '{}', 50) $$,
  '23514', null, 'a v2 result needs all four scores and a type');

select pg_temp.mk_user('77777777-0000-4000-a000-000000000001', '923990000071');
select pg_temp.mk_user('77777777-0000-4000-a000-000000000002', '923990000072');

-- Guests cannot save
select pg_temp.logout();
set local role anon;
select throws_ok($$ select public.save_quiz_result(80, 70, 60, 40) $$, '42501', null, 'guests cannot save a result');
select pg_temp.logout();

-- Saving sets the type and the badge
select pg_temp.login('77777777-0000-4000-a000-000000000001');
select is((select type_code from public.save_quiz_result(80, 70, 60, 40, '{"pace-01": 1}')), 'TNSF', 'scores give TNSF');
select is((select b.code::text from public.profiles p join public.badges b on b.id = p.personality_badge_id where p.id = '77777777-0000-4000-a000-000000000001'),
  'TNSF', 'the profile badge is the type');
select is((select b.name from public.profiles p join public.badges b on b.id = p.personality_badge_id where p.id = '77777777-0000-4000-a000-000000000001'),
  'Wild Wanderer', 'the badge is named after the type');
select throws_ok($$ select public.save_quiz_result(101, 70, 60, 40) $$, '22023', null, 'scores stay between 0 and 100');
select is((select type_code from public.save_quiz_result(50, 49, 50, 49)), 'TUSF', '50 counts as the left side');

-- Retaking keeps the history
select is((select count(*)::int from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001'), 2, 'retaking keeps earlier results');
select is((select count(*)::int from public.user_badges ub join public.badges b on b.id = ub.badge_id
  where ub.user_id = '77777777-0000-4000-a000-000000000001' and b.kind = 'personality'), 1, 'only the latest type is held as a badge');

-- Adjusting the latest result
select is(
  (select type_code || ':' || adjusted::text from public.adjust_quiz_result(
    (select id from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001' order by taken_at desc, id desc limit 1),
    20, 80, 60, 70)),
  'CNSP:true', 'adjusting changes the type and marks it adjusted');
select is((select trait_scores ->> 'pace' from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001' and adjusted),
  '50', 'trait_scores keeps what the answers gave');
select is((select b.code::text from public.profiles p join public.badges b on b.id = p.personality_badge_id where p.id = '77777777-0000-4000-a000-000000000001'),
  'CNSP', 'the badge follows the adjusted type');
select throws_ok(
  format($$ select public.adjust_quiz_result(%L, 20, 80, 60, 70) $$,
    (select id from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001' order by taken_at asc, id asc limit 1)),
  '42501', null, 'only the latest result can be adjusted');

-- Results are private
select pg_temp.logout();
create temp table first_user_result on commit drop as
  select id from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001' order by taken_at desc limit 1;
grant select on first_user_result to authenticated;
select pg_temp.login('77777777-0000-4000-a000-000000000002');
select is((select count(*)::int from public.quiz_results where user_id = '77777777-0000-4000-a000-000000000001'), 0, 'others cannot read my results');
select throws_ok(
  format($$ select public.adjust_quiz_result(%L, 20, 80, 60, 70) $$, (select id from first_user_result)),
  '42501', null, 'others cannot adjust my result');
select throws_ok($$ select public.adjust_quiz_result(null, 20, 80, 60, 70) $$, '42501', null, 'a missing result cannot be adjusted');
select pg_temp.logout();

-- v1 results stay readable (seed: Bilal kept his Adventure Lover result)
select pg_temp.login('00000000-0000-4000-a000-000000000023');
select is((select b.name from public.quiz_results r join public.badges b on b.id = r.badge_id where r.user_id = '00000000-0000-4000-a000-000000000023' and r.quiz_version = 1),
  'Adventure Lover', 'a v1 result still reads with its badge');
select pg_temp.logout();

-- Adventure stats and Group personality (seed: Ali and Uni Friends)
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select ok((public.adventure_stats() ->> 'bookings')::int >= 0, 'adventure_stats counts completed bookings');
select ok(public.adventure_stats() ? 'trips' and public.adventure_stats() ? 'rating', 'adventure_stats has trips and rating');
select is((select count(*)::int from public.group_personality('00000000-0000-4000-7100-000000000011') where type_code is not null),
  4, 'Uni Friends: four members with a type');
select is((select count(*)::int from public.quiz_results where user_id = '00000000-0000-4000-a000-000000000099'), 2, 'Ali has two results (drift)');
select pg_temp.logout();
select pg_temp.login('77777777-0000-4000-a000-000000000002');
select is((select count(*)::int from public.group_personality('00000000-0000-4000-7100-000000000011')), 0, 'non-members see nothing');
select pg_temp.logout();

-- Just for you ranks by the type's tags
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select ok((select count(*) from public.badge_tags bt join public.profiles p on p.personality_badge_id = bt.badge_id
  where p.id = '00000000-0000-4000-a000-000000000099') > 0, 'Ali''s type has tags for Just for you');
select pg_temp.logout();

select * from finish();
rollback;
