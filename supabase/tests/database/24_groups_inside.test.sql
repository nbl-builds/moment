-- Groups v2 part b: suggestions and votes, chat votes, For you picks, member
-- phones, roles, bucket lists shared with a group and invited editors.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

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

-- Uni Friends (...7100-11): Ali (...99, owner), Hamza (...21), Fatima (...22), Usman (...25).
select has_table('public', 'group_suggestions', 'group_suggestions exists');
select has_table('public', 'group_polls', 'group_polls exists');
select has_table('public', 'bucket_list_members', 'bucket_list_members exists');

select pg_temp.login('00000000-0000-4000-a000-000000000099');
select is((select count(*)::int from public.group_suggestions where group_id = '00000000-0000-4000-7100-000000000011'), 3, 'members see the group''s suggestions');
select lives_ok(
  $$ insert into public.group_suggestion_votes (suggestion_id, user_id, vote)
     values ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-a000-000000000099', 'yes') $$,
  'a member votes');
select is((select count(*)::int from public.group_suggestion_votes where suggestion_id = '00000000-0000-4000-7200-000000000002' and vote = 'yes'), 4, 'four of four are in');
select throws_ok(
  $$ insert into public.group_suggestion_votes (suggestion_id, user_id, vote)
     values ('00000000-0000-4000-7200-000000000002', '00000000-0000-4000-a000-000000000099', 'no') $$,
  '23505', null, 'one vote per member');

-- Suggest: also posts a card in the chat.
select lives_ok(
  $$ insert into public.group_suggestions (group_id, suggested_by, listing_id, note)
     values ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-e000-000000006022', 'Next summer?') $$,
  'a member suggests a listing');
select is(
  (select count(*)::int from public.messages m join public.conversations c on c.id = m.conversation_id
   where c.group_id = '00000000-0000-4000-7100-000000000011' and m.attachments @> '[{"type": "suggestion"}]'),
  4, 'the suggestion shows in the chat');
select throws_ok(
  $$ insert into public.group_suggestions (group_id, suggested_by, listing_id)
     values ('00000000-0000-4000-7100-000000000011', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-e000-000000006022') $$,
  '23505', null, 'the same thing cannot be suggested twice while open');
select throws_ok(
  $$ insert into public.group_suggestions (group_id, suggested_by, listing_id)
     values ('00000000-0000-4000-7100-000000000012', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-e000-000000006022') $$,
  '42501', null, 'not as someone else');

-- Decide: the owner (admin) closes Hamza's food walk.
select lives_ok($$ select public.decide_group_suggestion('00000000-0000-4000-7200-000000000003', 'dropped') $$, 'an admin drops a suggestion');
select throws_ok(
  $$ insert into public.group_suggestion_votes (suggestion_id, user_id, vote)
     values ('00000000-0000-4000-7200-000000000003', '00000000-0000-4000-a000-000000000099', 'yes') $$,
  '42501', null, 'no votes on a closed suggestion');

-- Chat votes.
select ok(public.start_group_poll('00000000-0000-4000-7100-000000000011', 'Leave Friday or Saturday?', array['Friday', 'Saturday']) is not null, 'start a vote');
select throws_ok($$ select public.start_group_poll('00000000-0000-4000-7100-000000000011', 'One option?', array['Only']) $$, '22023', null, 'a vote needs two options');
select lives_ok(
  $$ insert into public.group_poll_votes (poll_id, user_id, option_index) values ('00000000-0000-4000-7300-000000000001', '00000000-0000-4000-a000-000000000099', 1) $$,
  'vote in the chat');

-- Votes go out live on the group chat topic (migration 043).
select pg_temp.logout();
select ok(
  (select count(*) from realtime.messages m
   where m.event = 'vote'
     and m.topic = (select 'conversation:' || c.id from public.conversations c where c.group_id = '00000000-0000-4000-7100-000000000011' and c.type = 'group')) > 0,
  'votes are broadcast to the group chat');
select pg_temp.login('00000000-0000-4000-a000-000000000099');

-- For you picks.
select ok((select count(*) from public.group_picks('00000000-0000-4000-7100-000000000011', 10)) = 10, 'ten picks');
select is_empty(
  $$ select 1 from public.group_picks('00000000-0000-4000-7100-000000000011', 30) p
     join public.group_suggestions s on s.listing_id = p.listing_id and s.group_id = '00000000-0000-4000-7100-000000000011' and s.status <> 'dropped' $$,
  'picks leave out what is already suggested');
select is_empty($$ select 1 from public.group_picks('00000000-0000-4000-7100-000000000013', 10) $$, 'no picks for a group I am only invited to');

-- Phones: hidden by default, shown when the group allows it.
select is((select count(*)::int from public.group_member_phones('00000000-0000-4000-7100-000000000011')), 0, 'phone numbers hidden');
select lives_ok($$ update public.groups set hide_phone = false where id = '00000000-0000-4000-7100-000000000011' $$, 'the owner shows phone numbers');
select pg_temp.logout();
update public.profile_private set phone = '+923001112233' where user_id = '00000000-0000-4000-a000-000000000021';
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select is((select count(*)::int from public.group_member_phones('00000000-0000-4000-7100-000000000011') where user_id = '00000000-0000-4000-a000-000000000021'), 0, 'a member who hides their number stays hidden (privacy default)');
select pg_temp.logout();
update public.profile_private set privacy_prefs = privacy_prefs || '{"hide_phone": false}' where user_id = '00000000-0000-4000-a000-000000000021';
select pg_temp.login('00000000-0000-4000-a000-000000000099');
select is((select phone from public.group_member_phones('00000000-0000-4000-7100-000000000011') where user_id = '00000000-0000-4000-a000-000000000021'), '+923001112233', 'members see phone numbers when shown');

-- Roles.
select lives_ok(
  $$ update public.group_members set role = 'admin' where group_id = '00000000-0000-4000-7100-000000000011' and user_id = '00000000-0000-4000-a000-000000000021' $$,
  'the owner makes Hamza an admin');
select throws_ok(
  $$ update public.group_members set role = 'owner' where group_id = '00000000-0000-4000-7100-000000000011' and user_id = '00000000-0000-4000-a000-000000000022' $$,
  '42501', null, 'nobody becomes owner from the app');

-- Bucket lists: Ali sees Hamza's list shared with Uni Friends, edits Fatima's.
select is((select count(*)::int from public.bucket_list_items where bucket_list_id = '00000000-0000-4000-b200-000000000001'), 3, 'group members see a list shared with the group');
select lives_ok(
  $$ insert into public.bucket_list_items (bucket_list_id, user_id, added_by, listing_id)
     values ('00000000-0000-4000-b200-000000000002', '00000000-0000-4000-a000-000000000022', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-e000-000000000331') $$,
  'an invited editor adds a place');
select throws_ok(
  $$ insert into public.bucket_list_items (bucket_list_id, user_id, added_by, listing_id)
     values ('00000000-0000-4000-b200-000000000001', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-a000-000000000099', '00000000-0000-4000-e000-000000000331') $$,
  '42501', null, 'group members cannot edit a list they only see');
select is((select count(*)::int from public.bucket_lists where id = '00000000-0000-4000-b200-000000000002' and name = 'Lahore eats'), 1, 'editors read the list');
select lives_ok($$ update public.bucket_lists set name = 'Mine now' where id = '00000000-0000-4000-b200-000000000002' $$, 'an editor cannot rename (no rows change)');
select is((select name from public.bucket_lists where id = '00000000-0000-4000-b200-000000000002'), 'Lahore eats', 'the name stays');

-- Sharing a list with a group you are not in fails.
insert into public.bucket_lists (id, user_id, name) values ('00000000-0000-4000-b200-0000000000f1', '00000000-0000-4000-a000-000000000099', 'Test list');
select throws_ok(
  $$ update public.bucket_lists set group_id = '00000000-0000-4000-7100-000000000004' where id = '00000000-0000-4000-b200-0000000000f1' $$,
  '42501', null, 'only groups you are in');
select lives_ok(
  $$ update public.bucket_lists set group_id = '00000000-0000-4000-7100-000000000011' where id = '00000000-0000-4000-b200-0000000000f1' $$,
  'share with your own group');
select lives_ok(
  $$ insert into public.bucket_list_members (bucket_list_id, user_id, invited_by) values ('00000000-0000-4000-b200-0000000000f1', '00000000-0000-4000-a000-000000000021', '00000000-0000-4000-a000-000000000099') $$,
  'invite a friend to edit');

-- Outsiders see nothing.
select pg_temp.login('00000000-0000-4000-a000-000000000033');
select is((select count(*)::int from public.group_suggestions where group_id = '00000000-0000-4000-7100-000000000011'), 0, 'outsiders see no suggestions');
select is((select count(*)::int from public.bucket_lists where id = '00000000-0000-4000-b200-000000000001'), 0, 'outsiders do not see a group''s list');

select * from finish();
rollback;
