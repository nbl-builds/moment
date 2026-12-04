-- Bucket List v2: private or shared lists.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

select has_column('public', 'bucket_lists', 'visibility', 'bucket lists have a visibility');
select is(
  (select count(*)::int from public.bucket_lists where visibility <> 'private' and id::text not like '00000000-0000-4000-b200-%'),
  0, 'existing lists stay private (the Groups seed adds two shared ones)');

select pg_temp.login('00000000-0000-4000-a000-000000000099');

insert into public.bucket_lists (id, user_id, name)
values ('00000000-0000-4000-b100-0000000000f1', '00000000-0000-4000-a000-000000000099', 'Weekend glow up');
select is(
  (select visibility from public.bucket_lists where id = '00000000-0000-4000-b100-0000000000f1'),
  'private', 'a new list is private by default');

insert into public.bucket_lists (user_id, name, visibility)
values ('00000000-0000-4000-a000-000000000099', 'I love nature', 'shared');
select is(
  (select visibility from public.bucket_lists where name = 'I love nature' and user_id = '00000000-0000-4000-a000-000000000099'),
  'shared', 'a list can be made shared');

select lives_ok(
  $$ update public.bucket_lists set visibility = 'shared' where id = '00000000-0000-4000-b100-0000000000f1' $$,
  'the owner can share a list');
select throws_ok(
  $$ update public.bucket_lists set visibility = 'public' where id = '00000000-0000-4000-b100-0000000000f1' $$,
  '23514', null, 'only private or shared');

-- Someone else's list stays out of reach.
select is(
  (select count(*)::int from public.bucket_lists where user_id <> '00000000-0000-4000-a000-000000000099' and id::text not like '00000000-0000-4000-b200-%'),
  0, 'other people''s lists are not visible (unless shared with my group or I can edit them, seeds/v2_social_groups.sql)');

select * from finish();
rollback;
