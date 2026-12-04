-- Groups v2, part b: inside a group (App Design 2: For you 1972:3873,
-- Suggestions 1973:3910, Chat 1974:4248, Members 1976:4114, Suggest to a group
-- 1977:4265), plus bucket lists shared with a group and friends invited to edit.

-- ---------------------------------------------------------------------------
-- Suggestions and votes
-- ---------------------------------------------------------------------------
create type public.group_suggestion_status as enum ('open', 'decided', 'dropped');

create table public.group_suggestions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  suggested_by uuid references public.profiles (id) on delete set null default auth.uid(),
  listing_id uuid references public.listings (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete cascade,
  note text check (char_length(note) <= 280),
  status public.group_suggestion_status not null default 'open',
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(listing_id, business_id) = 1)
);
comment on table public.group_suggestions is 'A listing or business a member suggests to their group (Suggestions 1973:3910). Members vote yes or no; an admin or the suggester marks it decided or drops it.';
create index group_suggestions_group_idx on public.group_suggestions (group_id, created_at desc);
create index group_suggestions_listing_idx on public.group_suggestions (listing_id);
create index group_suggestions_business_idx on public.group_suggestions (business_id);
create index group_suggestions_by_idx on public.group_suggestions (suggested_by);
-- One open suggestion per item and group.
create unique index group_suggestions_open_item_key on public.group_suggestions (group_id, coalesce(listing_id, business_id)) where status = 'open';

create table public.group_suggestion_votes (
  suggestion_id uuid not null references public.group_suggestions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  vote text not null check (vote in ('yes', 'no')),
  created_at timestamptz not null default now(),
  primary key (suggestion_id, user_id)
);
comment on table public.group_suggestion_votes is '"I''m in" (yes) or "Not for me" (no) on a group suggestion; one vote per member, changeable while it is open.';
create index group_suggestion_votes_user_idx on public.group_suggestion_votes (user_id);

alter table public.group_suggestions enable row level security;
alter table public.group_suggestion_votes enable row level security;

create function private.suggestion_group(sid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select group_id from public.group_suggestions where id = sid;
$$;

create function private.suggestion_is_open(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.group_suggestions where id = sid and status = 'open');
$$;

create policy "group_suggestions: members read" on public.group_suggestions
  for select to authenticated
  using ((select private.is_group_member(group_id)) or (select private.is_super_admin()));
create policy "group_suggestions: members suggest" on public.group_suggestions
  for insert to authenticated
  with check (suggested_by = (select auth.uid()) and status = 'open' and (select private.is_group_member(group_id)));
create policy "group_suggestions: suggester or admins delete" on public.group_suggestions
  for delete to authenticated
  using (suggested_by = (select auth.uid()) or (select private.is_group_admin(group_id)));

create policy "group_suggestion_votes: members read" on public.group_suggestion_votes
  for select to authenticated
  using ((select private.is_group_member(private.suggestion_group(suggestion_id))) or (select private.is_super_admin()));
create policy "group_suggestion_votes: members vote on open suggestions" on public.group_suggestion_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_group_member(private.suggestion_group(suggestion_id)))
    and (select private.suggestion_is_open(suggestion_id))
  );
create policy "group_suggestion_votes: change own vote" on public.group_suggestion_votes
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.suggestion_is_open(suggestion_id)))
  with check (user_id = (select auth.uid()));
create policy "group_suggestion_votes: take back own vote" on public.group_suggestion_votes
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- Mark a suggestion decided (the group goes with it) or drop it, or reopen it.
-- The suggester or a group admin.
create function public.decide_group_suggestion(p_suggestion_id uuid, p_status public.group_suggestion_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.group_suggestions;
begin
  select * into v_s from public.group_suggestions where id = p_suggestion_id;
  if not found or not private.is_group_member(v_s.group_id) then
    raise exception 'Suggestion not found' using errcode = 'P0002';
  end if;
  if v_s.suggested_by is distinct from (select auth.uid()) and not private.is_group_admin(v_s.group_id) then
    raise exception 'Only the person who suggested it or a group admin can do that' using errcode = '42501';
  end if;
  update public.group_suggestions
  set status = p_status, decided_at = case when p_status = 'open' then null else now() end
  where id = p_suggestion_id;
end;
$$;

-- Suggesting posts a card in the group chat.
create function private.group_suggestions_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conversation uuid;
begin
  select id into v_conversation from public.conversations where group_id = new.group_id and type = 'group' limit 1;
  if v_conversation is not null then
    insert into public.messages (conversation_id, sender_id, body, attachments, created_at)
    values (v_conversation, new.suggested_by, new.note,
      jsonb_build_array(jsonb_build_object('type', 'suggestion', 'suggestion_id', new.id)), new.created_at);
  end if;
  return new;
end;
$$;
create trigger group_suggestions_after_insert after insert on public.group_suggestions
  for each row execute function private.group_suggestions_after_insert();

-- ---------------------------------------------------------------------------
-- Votes in chat ("Hamza started a vote", Chat 1974:4248)
-- ---------------------------------------------------------------------------
create table public.group_polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  question text not null check (char_length(btrim(question)) between 1 and 200),
  options text[] not null check (cardinality(options) between 2 and 4),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.group_polls is 'A quick vote started in the group chat: a question and 2 to 4 options. Shown as a dark vote card.';
create index group_polls_group_idx on public.group_polls (group_id, created_at desc);
create index group_polls_created_by_idx on public.group_polls (created_by);

create table public.group_poll_votes (
  poll_id uuid not null references public.group_polls (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  option_index smallint not null check (option_index between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);
create index group_poll_votes_user_idx on public.group_poll_votes (user_id);

alter table public.group_polls enable row level security;
alter table public.group_poll_votes enable row level security;

create function private.poll_group(pid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select group_id from public.group_polls where id = pid and closed_at is null;
$$;

create policy "group_polls: members read" on public.group_polls
  for select to authenticated
  using ((select private.is_group_member(group_id)) or (select private.is_super_admin()));
create policy "group_poll_votes: members read" on public.group_poll_votes
  for select to authenticated
  using (exists (select 1 from public.group_polls p where p.id = poll_id and private.is_group_member(p.group_id)));
create policy "group_poll_votes: members vote" on public.group_poll_votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_group_member(private.poll_group(poll_id))));
create policy "group_poll_votes: change own vote" on public.group_poll_votes
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_group_member(private.poll_group(poll_id))))
  with check (user_id = (select auth.uid()));
create policy "group_poll_votes: take back own vote" on public.group_poll_votes
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- "Start a vote" from the chat composer: the poll and its chat card together.
create function public.start_group_poll(p_group_id uuid, p_question text, p_options text[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_options text[];
  v_poll uuid;
  v_conversation uuid;
begin
  if not private.is_group_member(p_group_id) then
    raise exception 'You are not a member of this group' using errcode = '42501';
  end if;
  select array_agg(btrim(o)) into v_options from unnest(p_options) o where btrim(o) <> '';
  if cardinality(v_options) is null or cardinality(v_options) < 2 or cardinality(v_options) > 4 then
    raise exception 'Add 2 to 4 options' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_options) o where char_length(o) > 60) then
    raise exception 'Keep each option under 60 characters' using errcode = '22023';
  end if;
  insert into public.group_polls (group_id, created_by, question, options)
  values (p_group_id, v_uid, btrim(p_question), v_options)
  returning id into v_poll;
  select id into v_conversation from public.conversations where group_id = p_group_id and type = 'group' limit 1;
  if v_conversation is not null then
    insert into public.messages (conversation_id, sender_id, attachments)
    values (v_conversation, v_uid, jsonb_build_array(jsonb_build_object('type', 'poll', 'poll_id', v_poll)));
  end if;
  return v_poll;
end;
$$;

-- ---------------------------------------------------------------------------
-- For you: picks from the group's type, interests and members' quiz results
-- ---------------------------------------------------------------------------
-- Which listing tags each group interest stands for (Mountains -> nature,
-- north, adventure ...). Data, so the Moment team can tune it.
create table public.interest_tag_links (
  interest_tag_id uuid not null references public.tags (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (interest_tag_id, tag_id)
);
comment on table public.interest_tag_links is 'Group interest (tags.interest_group) to the listing tags it matches, for the For you picks.';
create index interest_tag_links_tag_idx on public.interest_tag_links (tag_id);

-- Which category groups suit each group type (Trip crew -> Tours, Adventure ...).
create table public.group_type_categories (
  type public.group_type not null,
  category_id uuid not null references public.categories (id) on delete cascade,
  primary key (type, category_id)
);
comment on table public.group_type_categories is 'Group type to the categories (or category groups) its For you picks favour.';
create index group_type_categories_category_idx on public.group_type_categories (category_id);

alter table public.interest_tag_links enable row level security;
alter table public.group_type_categories enable row level security;
create policy "interest_tag_links: everyone reads" on public.interest_tag_links for select to anon, authenticated using (true);
create policy "group_type_categories: everyone reads" on public.group_type_categories for select to anon, authenticated using (true);
create policy "interest_tag_links: super admins manage" on public.interest_tag_links for all to authenticated
  using ((select private.is_super_admin())) with check ((select private.is_super_admin()));
create policy "group_type_categories: super admins manage" on public.group_type_categories for all to authenticated
  using ((select private.is_super_admin())) with check ((select private.is_super_admin()));

-- Listing tags that already exist; missing ones are skipped (they can be added later).
insert into public.interest_tag_links (interest_tag_id, tag_id)
select i.id, t.id
from (values
  ('mountains', 'nature'), ('mountains', 'north'), ('mountains', 'adventure'), ('mountains', 'hiking'),
  ('camping', 'nature'), ('camping', 'adventure'), ('camping', 'north'),
  ('lakes', 'water'), ('lakes', 'nature'),
  ('hiking', 'hiking'), ('hiking', 'nature'), ('hiking', 'adventure'),
  ('road-trips', 'north'), ('road-trips', 'adventure'), ('road-trips', 'local-fun'),
  ('beaches', 'water'),
  ('food-walks', 'food'), ('food-walks', 'street-food'),
  ('bbq', 'food'), ('bbq', 'street-food'),
  ('cafes', 'food'), ('dessert-spots', 'food'),
  ('gaming', 'nightlife'), ('gaming', 'local-fun'),
  ('heritage', 'heritage'), ('heritage', 'history'), ('heritage', 'culture'),
  ('museums', 'history'), ('museums', 'culture'), ('museums', 'art'),
  ('shopping', 'local-fun'), ('shopping', 'must-try'),
  ('photography', 'photography'), ('photography', 'nature')
) as v (interest, tag)
join public.tags i on i.slug = v.interest
join public.tags t on t.slug = v.tag
on conflict do nothing;

insert into public.group_type_categories (type, category_id)
select v.type::public.group_type, c.id
from (values
  ('trip_crew', 'tours'), ('trip_crew', 'adventure'),
  ('family', 'food'), ('family', 'tours'), ('family', 'art-culture'),
  ('friends', 'food'), ('friends', 'adventure'), ('friends', 'art-culture'),
  ('wedding', 'beauty'), ('wedding', 'food'),
  ('fitness', 'health-wellness'), ('fitness', 'adventure'),
  ('study', 'tutoring'), ('study', 'art-culture')
) as v (type, category)
join public.categories c on c.slug = v.category
on conflict do nothing;

-- "Picked for <group>": published listings ranked for the whole group. A
-- member fits a listing when their own interests (else the group's) or their
-- quiz badge share a tag with it. Score: group type fit, members who fit,
-- the group's interests, then popularity. Leaves out what is already suggested.
create function public.group_picks(p_group_id uuid, p_limit integer default 10)
returns table (listing_id uuid, fits integer, members integer, score numeric)
language sql
stable
security definer
set search_path = ''
as $$
  with g as (
    select gr.id, gr.type, gr.interest_tag_ids from public.groups gr
    where gr.id = p_group_id and private.is_group_member(p_group_id)
  ),
  mem as (
    select m.user_id, m.interest_tag_ids, p.personality_badge_id
    from public.group_members m
    join g on g.id = m.group_id
    join public.profiles p on p.id = m.user_id
    where m.status = 'active'
  ),
  member_tags as (
    select mem.user_id, l.tag_id
    from mem
    cross join g
    cross join lateral unnest(case when cardinality(mem.interest_tag_ids) > 0 then mem.interest_tag_ids else g.interest_tag_ids end) it (id)
    join public.interest_tag_links l on l.interest_tag_id = it.id
    union
    select mem.user_id, bt.tag_id
    from mem
    join public.badge_tags bt on bt.badge_id = mem.personality_badge_id
  ),
  group_tags as (
    select distinct l.tag_id from g cross join lateral unnest(g.interest_tag_ids) it (id)
    join public.interest_tag_links l on l.interest_tag_id = it.id
  ),
  type_categories as (
    select c.id from g
    join public.group_type_categories gtc on gtc.type = g.type
    join public.categories c on c.id = gtc.category_id or c.parent_id = gtc.category_id
  ),
  ranked as (
    select l.id,
      (select count(distinct mt.user_id) from member_tags mt
        join public.listing_tags lt on lt.tag_id = mt.tag_id and lt.listing_id = l.id)::integer as fits,
      (case when l.category_id in (select id from type_categories) then 3 else 0 end)
        + (select count(*) from public.listing_tags lt where lt.listing_id = l.id and lt.tag_id in (select tag_id from group_tags))
        + l.popularity_score / 100.0 as base
    from public.listings l
    where exists (select 1 from g)
      and l.status = 'published'
      and private.is_business_active(l.business_id)
      and not exists (
        select 1 from public.group_suggestions s
        where s.group_id = p_group_id and s.listing_id = l.id and s.status <> 'dropped'
      )
  )
  select r.id, r.fits, (select count(*) from mem)::integer, r.base + 2 * r.fits
  from ranked r
  order by 4 desc, r.id
  limit least(greatest(coalesce(p_limit, 10), 1), 30);
$$;

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
-- Phone numbers of the other members, only when the group shows them
-- ("Hide phone numbers" off) and only to active members.
create function public.group_member_phones(p_group_id uuid)
returns table (user_id uuid, phone text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, pp.phone
  from public.group_members m
  join public.groups g on g.id = m.group_id
  join public.profile_private pp on pp.user_id = m.user_id
  where m.group_id = p_group_id and m.status = 'active'
    and not g.hide_phone
    and pp.phone is not null
    and private.is_group_member(p_group_id);
$$;

-- Roles: admins make or remove admins; nobody becomes owner from the app.
create or replace function private.group_members_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_is_admin boolean;
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    if not private.group_has_space(new.group_id) then
      raise exception 'This group is full' using errcode = '23514';
    end if;
    new.joined_at := coalesce(new.joined_at, now());
  end if;

  if not private.is_client_request() then
    return new;
  end if;

  v_is_admin := private.is_group_admin(new.group_id);

  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role and not v_is_admin then
      raise exception 'Only group admins can change roles' using errcode = '42501';
    end if;
    if new.role = 'owner' and old.role <> 'owner' then
      raise exception 'Ownership cannot be handed over here' using errcode = '42501';
    end if;
    if old.role = 'owner' and new.role <> 'owner' then
      raise exception 'Transfer ownership before stepping down' using errcode = '42501';
    end if;
    if not v_is_admin and new.user_id = v_uid and not (
      (old.status = 'invited' and new.status in ('active', 'left'))
      or new.status = 'left'
      or new.status = old.status
    ) then
      raise exception 'You cannot make that change' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Bucket lists: shared with a group, friends invited to edit
-- ---------------------------------------------------------------------------
alter table public.bucket_lists add column group_id uuid references public.groups (id) on delete set null;
comment on column public.bucket_lists.group_id is 'Shared with this group ("Shared with Uni Friends"): its members can see the list.';
create index bucket_lists_group_idx on public.bucket_lists (group_id);

alter table public.bucket_list_items add column added_by uuid references public.profiles (id) on delete set null default auth.uid();
comment on column public.bucket_list_items.added_by is 'Who saved it: the owner, or a friend invited to edit. user_id stays the list owner.';
create index bucket_list_items_added_by_idx on public.bucket_list_items (added_by);

create table public.bucket_list_members (
  bucket_list_id uuid not null references public.bucket_lists (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'editor' check (role = 'editor'),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (bucket_list_id, user_id)
);
comment on table public.bucket_list_members is 'Friends invited to edit a bucket list (List options "Invite to edit"): they add and remove places.';
create index bucket_list_members_user_idx on public.bucket_list_members (user_id);
create index bucket_list_members_invited_by_idx on public.bucket_list_members (invited_by);
alter table public.bucket_list_members enable row level security;

create function private.is_bucket_list_owner(lid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.bucket_lists where id = lid and user_id = (select auth.uid()));
$$;

create function private.can_edit_bucket_list(lid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_bucket_list_owner(lid)
    or exists (select 1 from public.bucket_list_members where bucket_list_id = lid and user_id = (select auth.uid()));
$$;

create function private.can_view_bucket_list(lid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_edit_bucket_list(lid)
    or exists (
      select 1 from public.bucket_lists b
      where b.id = lid and b.group_id is not null and private.is_group_member(b.group_id)
    );
$$;

create policy "bucket_lists: editors and group members read" on public.bucket_lists
  for select to authenticated
  using ((select private.can_view_bucket_list(id)));

create policy "bucket_list_items: editors and group members read" on public.bucket_list_items
  for select to authenticated
  using ((select private.can_view_bucket_list(bucket_list_id)));
create policy "bucket_list_items: editors add" on public.bucket_list_items
  for insert to authenticated
  with check (added_by = (select auth.uid()) and (select private.can_edit_bucket_list(bucket_list_id)));
create policy "bucket_list_items: editors remove" on public.bucket_list_items
  for delete to authenticated
  using ((select private.can_edit_bucket_list(bucket_list_id)));

create policy "bucket_list_members: list people read" on public.bucket_list_members
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.can_view_bucket_list(bucket_list_id)));
create policy "bucket_list_members: owner invites" on public.bucket_list_members
  for insert to authenticated
  with check (invited_by = (select auth.uid()) and (select private.is_bucket_list_owner(bucket_list_id)) and user_id <> (select auth.uid()));
create policy "bucket_list_members: owner removes or editor leaves" on public.bucket_list_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_bucket_list_owner(bucket_list_id)));

-- A list can only be shared with a group its owner is in.
-- Not security definer: is_client_request() must see the caller's role.
create function private.bucket_lists_group_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.group_id is not null and new.group_id is distinct from old.group_id and private.is_client_request()
     and not private.is_group_member(new.group_id) then
    raise exception 'You can only share a list with a group you are in' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger bucket_lists_group_guard before update on public.bucket_lists
  for each row execute function private.bucket_lists_group_guard();

-- Names for the "Invite to edit" picker: people in my groups, minus me.
create function public.my_group_people()
returns table (id uuid, display_name text, avatar_url text, group_names text[])
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.avatar_url, array_agg(distinct g.name order by g.name)
  from public.group_members mine
  join public.group_members other on other.group_id = mine.group_id and other.status = 'active'
  join public.groups g on g.id = mine.group_id
  join public.profiles p on p.id = other.user_id
  where mine.user_id = (select auth.uid()) and mine.status = 'active' and other.user_id <> mine.user_id
  group by p.id, p.display_name, p.avatar_url
  order by p.display_name;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function public.decide_group_suggestion(uuid, public.group_suggestion_status) from public, anon;
revoke all on function public.start_group_poll(uuid, text, text[]) from public, anon;
revoke all on function public.group_picks(uuid, integer) from public, anon;
revoke all on function public.group_member_phones(uuid) from public, anon;
revoke all on function public.my_group_people() from public, anon;
grant execute on function public.decide_group_suggestion(uuid, public.group_suggestion_status) to authenticated;
grant execute on function public.start_group_poll(uuid, text, text[]) to authenticated;
grant execute on function public.group_picks(uuid, integer) to authenticated;
grant execute on function public.group_member_phones(uuid) to authenticated;
grant execute on function public.my_group_people() to authenticated;
