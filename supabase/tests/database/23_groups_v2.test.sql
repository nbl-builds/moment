-- Groups v2 part a: type, safety settings, discover, join, invite links, join requests.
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

select has_column('public', 'groups', 'type', 'groups have a type');
select has_column('public', 'groups', 'women_only', 'groups have women only');
select has_column('public', 'group_members', 'interest_tag_ids', 'members keep their interests');
select is((select count(*)::int from public.groups where invite_code !~ '^[A-HJKMNP-Z2-9]{8}$'), 0, 'every group has an 8-character code without look-alikes');
select throws_ok(
  $$ insert into public.groups (owner_id, name, visibility, women_only, requires_approval)
     values ('00000000-0000-4000-a000-000000000021', 'Women no approval', 'public', true, false) $$,
  '23514', null, 'women only always approves each request');
select is((select count(*)::int from public.tags where interest_group is not null), 15, 'fifteen interests in three sections');

-- Test groups, owned by Hamza (...21).
insert into public.groups (id, owner_id, name, visibility, type, requires_approval, verified_only) values
  ('00000000-0000-4000-7900-000000000001', '00000000-0000-4000-a000-000000000021', 'Open test group', 'public', 'friends', false, false),
  ('00000000-0000-4000-7900-000000000002', '00000000-0000-4000-a000-000000000021', 'Approval test group', 'public', 'trip_crew', true, false),
  ('00000000-0000-4000-7900-000000000003', '00000000-0000-4000-a000-000000000021', 'Verified test group', 'public', 'trip_crew', false, true),
  ('00000000-0000-4000-7900-000000000004', '00000000-0000-4000-a000-000000000021', 'Private test group', 'private', 'family', true, false);

select is((select visibility::text from public.groups where id = '00000000-0000-4000-7900-000000000004'), 'private', 'private stays private');
select is((select hide_phone from public.groups where id = '00000000-0000-4000-7900-000000000001'), true, 'phone numbers hidden by default');

-- A new user (...33, not verified) joins.
update public.profiles set identity_verified_at = null where id = '00000000-0000-4000-a000-000000000033';
select pg_temp.login('00000000-0000-4000-a000-000000000033');

select ok(
  exists (select 1 from public.discover_groups(null, 'Open test', null, false, 50) where id = '00000000-0000-4000-7900-000000000001'),
  'discover finds a public group by name');
select ok(
  not exists (select 1 from public.discover_groups(null, 'Private test', null, false, 50)),
  'discover never shows private groups');

select is(public.join_public_group('00000000-0000-4000-7900-000000000001')::text, 'active', 'joins an open group straight away');
select is(public.join_public_group('00000000-0000-4000-7900-000000000002')::text, 'requested', 'asks to join a group that approves');
select throws_ok(
  $$ select public.join_public_group('00000000-0000-4000-7900-000000000003') $$,
  '42501', null, 'verified only needs a verified identity');
select throws_ok(
  $$ select public.join_public_group('00000000-0000-4000-7900-000000000004') $$,
  'P0002', null, 'cannot join a private group without an invite');

-- Invite link to the private group.
select pg_temp.logout();
create temp table t_token as select invite_token, invite_code from public.groups where id = '00000000-0000-4000-7900-000000000004';
grant select on t_token to authenticated;
select pg_temp.login('00000000-0000-4000-a000-000000000033');

select is((select name from public.group_invite_preview((select invite_token from t_token))), 'Private test group', 'invite preview shows the group');
select is((select inviter_name from public.group_invite_preview((select invite_token from t_token))), 'Hamza Khan', 'invite preview names the owner');
select is((select name from public.group_invite_preview((select lower(substr(invite_code, 1, 4)) || '-' || lower(substr(invite_code, 5)) from t_token))), 'Private test group', 'the short code works in any case, with a dash');
select is(
  public.join_group_by_invite((select invite_code from t_token), array(select id from public.tags where slug = 'bbq')),
  '00000000-0000-4000-7900-000000000004'::uuid, 'joins with the short code');
select is(
  (select status::text from public.group_members where group_id = '00000000-0000-4000-7900-000000000004' and user_id = '00000000-0000-4000-a000-000000000033'),
  'active', 'invite link makes an active member');
select throws_ok($$ select public.join_group_by_invite('not-a-token') $$, 'P0002', null, 'a wrong token fails');

-- Join requests are for admins only.
select is((select count(*)::int from public.group_join_requests('00000000-0000-4000-7900-000000000002')), 0, 'non-admins see no requests');
select pg_temp.login('00000000-0000-4000-a000-000000000021');
select is((select count(*)::int from public.group_join_requests('00000000-0000-4000-7900-000000000002')), 1, 'the owner sees the request');
select lives_ok(
  $$ update public.group_members set status = 'active' where group_id = '00000000-0000-4000-7900-000000000002' and user_id = '00000000-0000-4000-a000-000000000033' $$,
  'the owner approves');
select is((select count(*)::int from public.group_join_requests('00000000-0000-4000-7900-000000000002')), 0, 'no requests left');

select * from finish();
rollback;
