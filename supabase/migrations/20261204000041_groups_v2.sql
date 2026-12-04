-- Groups v2, part a (App Design 2: Groups home 1969:3843, Discover public
-- 1977:4443, Create group 1976:4226 / 4321 / 4400, Join from invite 1979:4248,
-- Join requests 1979:4407). Groups get a type, interests grouped for the
-- picker, members' own interests, and safety settings for public groups.
-- Groups stay private by default.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
create type public.group_type as enum ('trip_crew', 'family', 'friends', 'wedding', 'fitness', 'study');

alter table public.groups
  add column type public.group_type,
  add column requires_approval boolean not null default true,
  add column verified_only boolean not null default false,
  add column women_only boolean not null default false,
  add column hide_phone boolean not null default true;

comment on column public.groups.type is 'What the group is for (Create group 1: "What''s it for?"). Drives the For you feed.';
comment on column public.groups.requires_approval is 'Public groups: an admin accepts each join request. Off: anyone can join straight away.';
comment on column public.groups.verified_only is 'Public groups: only identity-verified profiles (profiles.identity_verified_at) can join.';
comment on column public.groups.women_only is 'Public groups: women only. No gender is stored yet, so a women-only group always approves each request (an admin checks); later, gender recorded during CNIC verification.';
-- Women only is enforced by approval for now: every request goes to an admin.
alter table public.groups
  add constraint groups_women_only_needs_approval check (not women_only or requires_approval);

comment on column public.groups.hide_phone is 'Members chat inside Moment; phone numbers are not shown to other members.';

alter table public.group_members
  add column interest_tag_ids uuid[] not null default '{}';
comment on column public.group_members.interest_tag_ids is 'What this member is into (Join from invite "What are you into?"); shapes the group''s picks.';

-- Interest picker sections (Create group 2: Outdoors, Food and fun, Culture).
alter table public.tags
  add column interest_group text check (interest_group in ('outdoors', 'food_fun', 'culture'));
comment on column public.tags.interest_group is 'Section in the group interest picker; null tags are not offered there.';

insert into public.tags (slug, name, interest_group) values
  ('mountains', 'Mountains', 'outdoors'),
  ('camping', 'Camping', 'outdoors'),
  ('lakes', 'Lakes', 'outdoors'),
  ('hiking', 'Hiking', 'outdoors'),
  ('road-trips', 'Road trips', 'outdoors'),
  ('beaches', 'Beaches', 'outdoors'),
  ('food-walks', 'Food walks', 'food_fun'),
  ('bbq', 'BBQ', 'food_fun'),
  ('cafes', 'Cafes', 'food_fun'),
  ('dessert-spots', 'Dessert spots', 'food_fun'),
  ('gaming', 'Gaming', 'food_fun'),
  ('heritage', 'Heritage', 'culture'),
  ('museums', 'Museums', 'culture'),
  ('shopping', 'Shopping', 'culture'),
  ('photography', 'Photography', 'culture')
on conflict (slug) do update set interest_group = excluded.interest_group;

-- ---------------------------------------------------------------------------
-- Short invite codes
-- ---------------------------------------------------------------------------
-- 8 characters people can type ("Join with invite code"), without look-alikes
-- (no 0, O, 1, I or L). The long invite_token keeps working in old links.
create function private.new_group_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, i) % length(v_alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.groups where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

alter table public.groups add column invite_code text;
update public.groups set invite_code = private.new_group_invite_code() where invite_code is null;
alter table public.groups
  alter column invite_code set default private.new_group_invite_code(),
  alter column invite_code set not null,
  add constraint groups_invite_code_key unique (invite_code),
  add constraint groups_invite_code_format check (invite_code ~ '^[A-HJKMNP-Z2-9]{8}$');
comment on column public.groups.invite_code is 'Short code to type on "Join with invite code" (8 characters, no 0/O/1/I/L). Invite links use it too.';

-- Invite links and codes: the short code (any case, spaces and dashes ignored) or the old token.
create function private.group_by_invite(p_code text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select g.id from public.groups g
  where g.invite_code = upper(regexp_replace(coalesce(p_code, ''), '[^a-zA-Z0-9]', '', 'g'))
     or g.invite_token = lower(btrim(coalesce(p_code, '')))
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Discover public groups
-- ---------------------------------------------------------------------------
-- Public groups with their active member count, a few faces and my status.
-- Near a city first; text search over name, description and interests.
-- Security definer so guests can browse too (only public groups, and only
-- what a signed-in user could already read about them).
create function public.discover_groups(
  p_city text default null,
  p_query text default null,
  p_tag text default null,
  p_women_only boolean default false,
  p_limit integer default 30
)
returns table (
  id uuid,
  name text,
  description text,
  cover_url text,
  destination_city text,
  type public.group_type,
  requires_approval boolean,
  verified_only boolean,
  women_only boolean,
  member_count integer,
  faces jsonb,
  my_status public.group_member_status
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.description, g.cover_url, g.destination_city, g.type,
    g.requires_approval, g.verified_only, g.women_only,
    (select count(*)::int from public.group_members m where m.group_id = g.id and m.status = 'active'),
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'display_name', f.display_name, 'avatar_url', f.avatar_url))
      from (
        select p.id, p.display_name, p.avatar_url
        from public.group_members m join public.profiles p on p.id = m.user_id
        where m.group_id = g.id and m.status = 'active'
        order by (m.role = 'owner') desc, m.joined_at
        limit 3
      ) f
    ), '[]'::jsonb),
    (select m.status from public.group_members m where m.group_id = g.id and m.user_id = (select auth.uid()))
  from public.groups g
  where g.visibility = 'public'
    and (not p_women_only or g.women_only)
    and (p_tag is null or exists (select 1 from public.tags t where t.slug = p_tag and t.id = any (g.interest_tag_ids)))
    and (
      p_query is null or btrim(p_query) = ''
      or g.name ilike '%' || btrim(p_query) || '%'
      or g.description ilike '%' || btrim(p_query) || '%'
      or exists (select 1 from public.tags t where t.id = any (g.interest_tag_ids) and t.name ilike '%' || btrim(p_query) || '%')
      or (g.women_only and 'women only' ilike '%' || btrim(p_query) || '%')
    )
  order by (p_city is not null and g.destination_city = p_city) desc,
    (select count(*) from public.group_members m where m.group_id = g.id and m.status = 'active') desc,
    g.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- ---------------------------------------------------------------------------
-- Joining
-- ---------------------------------------------------------------------------
-- "Join" on a public group: joins straight away, or sends a request when the
-- group approves each one. Verified-only groups need a verified identity.
-- Returns the new status ('active' or 'requested').
create function public.join_public_group(p_group_id uuid, p_interest_tag_ids uuid[] default '{}')
returns public.group_member_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_group public.groups;
  v_status public.group_member_status;
  v_existing public.group_member_status;
begin
  if v_uid is null then
    raise exception 'Log in to join' using errcode = '28000';
  end if;
  select * into v_group from public.groups where id = p_group_id and visibility = 'public';
  if not found then
    raise exception 'Group not found' using errcode = 'P0002';
  end if;
  if v_group.verified_only and not exists (
    select 1 from public.profiles where id = v_uid and identity_verified_at is not null
  ) then
    raise exception 'This group is for verified members. Verify your identity first.' using errcode = '42501';
  end if;

  select status into v_existing from public.group_members where group_id = p_group_id and user_id = v_uid;
  if v_existing in ('active', 'requested') then
    return v_existing;
  end if;

  v_status := case when v_group.requires_approval then 'requested' else 'active' end;
  insert into public.group_members (group_id, user_id, role, status, interest_tag_ids)
  values (p_group_id, v_uid, 'member', v_status, coalesce(p_interest_tag_ids, '{}'))
  on conflict (group_id, user_id) do update
    set status = excluded.status, interest_tag_ids = excluded.interest_tag_ids;
  return v_status;
end;
$$;

-- Join from invite (moment://group/join/<invite_code>): what the invitee sees
-- before joining. Readable without being a member, by the code or token only.
create function public.group_invite_preview(p_token text)
returns table (
  id uuid,
  name text,
  cover_url text,
  type public.group_type,
  visibility public.group_visibility,
  member_count integer,
  inviter_name text,
  faces jsonb,
  interest_tag_ids uuid[],
  my_status public.group_member_status
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.cover_url, g.type, g.visibility,
    (select count(*)::int from public.group_members m where m.group_id = g.id and m.status = 'active'),
    coalesce(
      (select p.display_name from public.group_members m join public.profiles p on p.id = m.invited_by
       where m.group_id = g.id and m.user_id = (select auth.uid())),
      (select p.display_name from public.profiles p where p.id = g.owner_id)
    ),
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'display_name', f.display_name, 'avatar_url', f.avatar_url))
      from (
        select p.id, p.display_name, p.avatar_url
        from public.group_members m join public.profiles p on p.id = m.user_id
        where m.group_id = g.id and m.status = 'active'
        order by (m.role = 'owner') desc, m.joined_at
        limit 3
      ) f
    ), '[]'::jsonb),
    g.interest_tag_ids,
    (select m.status from public.group_members m where m.group_id = g.id and m.user_id = (select auth.uid()))
  from public.groups g
  where g.id = private.group_by_invite(p_token);
$$;

-- "Join <group>" on Join from invite: an invite link lets you in without a
-- request (the inviter chose you), but verified-only still applies.
create function public.join_group_by_invite(p_token text, p_interest_tag_ids uuid[] default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_group public.groups;
begin
  if v_uid is null then
    raise exception 'Log in to join' using errcode = '28000';
  end if;
  select * into v_group from public.groups where id = private.group_by_invite(p_token);
  if not found then
    raise exception 'This invite link is not valid any more' using errcode = 'P0002';
  end if;
  if v_group.verified_only and not exists (
    select 1 from public.profiles where id = v_uid and identity_verified_at is not null
  ) then
    raise exception 'This group is for verified members. Verify your identity first.' using errcode = '42501';
  end if;

  insert into public.group_members (group_id, user_id, role, status, interest_tag_ids)
  values (v_group.id, v_uid, 'member', 'active', coalesce(p_interest_tag_ids, '{}'))
  on conflict (group_id, user_id) do update
    set status = 'active', interest_tag_ids = excluded.interest_tag_ids
    where public.group_members.status <> 'active';
  return v_group.id;
end;
$$;

-- Join requests (admins): who asked, verified or not, quiz badge, completed
-- bookings, and how their interests overlap the group's (null when either
-- side has none).
create function public.group_join_requests(p_group_id uuid)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  verified boolean,
  badge_name text,
  completed_bookings integer,
  match_percent integer,
  requested_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, p.display_name, p.avatar_url, p.identity_verified_at is not null, b.name,
    (select count(*)::int from public.bookings bk where bk.consumer_id = m.user_id and bk.status = 'completed'),
    case
      when cardinality(g.interest_tag_ids) = 0 or cardinality(m.interest_tag_ids) = 0 then null
      else round(100.0 * (
        select count(*) from unnest(m.interest_tag_ids) t where t = any (g.interest_tag_ids)
      ) / cardinality(g.interest_tag_ids))::int
    end,
    m.created_at
  from public.group_members m
  join public.groups g on g.id = m.group_id
  join public.profiles p on p.id = m.user_id
  left join public.badges b on b.id = p.personality_badge_id
  where m.group_id = p_group_id and m.status = 'requested'
    and private.is_group_admin(p_group_id)
  order by m.created_at;
$$;

revoke all on function public.discover_groups(text, text, text, boolean, integer) from public;
revoke all on function public.join_public_group(uuid, uuid[]) from public, anon;
revoke all on function public.group_invite_preview(text) from public, anon;
revoke all on function public.join_group_by_invite(text, uuid[]) from public, anon;
revoke all on function public.group_join_requests(uuid) from public, anon;
grant execute on function public.discover_groups(text, text, text, boolean, integer) to anon, authenticated;
grant execute on function public.join_public_group(uuid, uuid[]) to authenticated;
grant execute on function public.group_invite_preview(text) to authenticated;
grant execute on function public.join_group_by_invite(text, uuid[]) to authenticated;
grant execute on function public.group_join_requests(uuid) to authenticated;
