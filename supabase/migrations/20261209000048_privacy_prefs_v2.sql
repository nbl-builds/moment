-- Privacy and sharing v2 (Menu 2015:2876): new keys in profile_private.privacy_prefs
-- and enforcement of the two switches that control phone numbers.
--   hide_phone           (default true):  other group members never see your number;
--                                          pros you book still get it on the booking (contact_phone).
--   findable_by_contact  (default false): people can find you by exact phone number in find_people.
--   profile_visible_to_groups (default true): stored only; the app hides this switch until
--                                          group member lists respect it (docs/ROADMAP.md).

alter table public.profile_private
  alter column privacy_prefs set default '{"profile_visible_to_groups": true, "hide_phone": true, "findable_by_contact": false}';

-- Existing rows: drop the v1 keys (never enforced) and fill in the v2 defaults,
-- keeping any v2 value someone already saved.
update public.profile_private
set privacy_prefs = '{"profile_visible_to_groups": true, "hide_phone": true, "findable_by_contact": false}'::jsonb
  || (privacy_prefs - 'profile_public' - 'likes_visible_to_groups' - 'bookings_visible_to_hosts');

comment on column public.profile_private.privacy_prefs is
  'Privacy and sharing switches (v2). hide_phone and findable_by_contact are enforced in group_member_phones and find_people; profile_visible_to_groups is stored only.';

-- Invite others: a phone number only matches people who let friends find them.
create or replace function public.find_people(p_query text, p_limit integer default 20)
returns table (id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (
    select trim(p_query) as text,
      case
        when regexp_replace(p_query, '\D', '', 'g') ~ '^03\d{9}$' then '+92' || substr(regexp_replace(p_query, '\D', '', 'g'), 2)
        when regexp_replace(p_query, '\D', '', 'g') ~ '^923\d{9}$' then '+' || regexp_replace(p_query, '\D', '', 'g')
      end as phone
  ),
  people as (
    select p.id, p.display_name, p.avatar_url,
      (q.phone is not null and pp.phone = q.phone
        and coalesce((pp.privacy_prefs ->> 'findable_by_contact')::boolean, false)) as phone_match,
      q.text
    from public.profiles p
    left join public.profile_private pp on pp.user_id = p.id
    cross join q
  )
  select id, display_name, avatar_url
  from people
  where (select auth.uid()) is not null
    and id <> (select auth.uid())
    and char_length(text) >= 2
    and (display_name ilike '%' || text || '%' or phone_match)
  order by phone_match desc, display_name
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

comment on function public.find_people(text, integer) is
  'Invite others: Moment users by name, or by exact phone number when they allow it (privacy_prefs.findable_by_contact). Never returns the phone.';

-- Group members' numbers: only when the group shows them and the member hasn't hidden theirs.
create or replace function public.group_member_phones(p_group_id uuid)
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
    and not coalesce((pp.privacy_prefs ->> 'hide_phone')::boolean, true)
    and pp.phone is not null
    and private.is_group_member(p_group_id);
$$;
