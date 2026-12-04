-- Groups v2 part b: chat votes and suggestion votes update live.
-- A vote (insert, change or take back) sends a small "vote" event on the
-- group chat's private `conversation:<id>` Realtime topic, which members are
-- already allowed to receive (realtime.messages policies from migration 014).
-- Clients refetch the poll or suggestion; the event carries no vote details.

create function private.group_chat_topic(p_group_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select 'conversation:' || c.id::text
  from public.conversations c
  where c.group_id = p_group_id and c.type = 'group'
  limit 1;
$$;

create function private.group_poll_votes_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_poll uuid := coalesce(new.poll_id, old.poll_id);
  v_topic text := private.group_chat_topic(private.poll_group(v_poll));
begin
  if v_topic is not null then
    perform realtime.send(jsonb_build_object('kind', 'poll', 'id', v_poll), 'vote', v_topic, true);
  end if;
  return null;
end;
$$;

create trigger group_poll_votes_broadcast after insert or update or delete on public.group_poll_votes
  for each row execute function private.group_poll_votes_broadcast();

create function private.group_suggestion_votes_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_suggestion uuid := coalesce(new.suggestion_id, old.suggestion_id);
  v_topic text := private.group_chat_topic(private.suggestion_group(v_suggestion));
begin
  if v_topic is not null then
    perform realtime.send(jsonb_build_object('kind', 'suggestion', 'id', v_suggestion), 'vote', v_topic, true);
  end if;
  return null;
end;
$$;

create trigger group_suggestion_votes_broadcast after insert or update or delete on public.group_suggestion_votes
  for each row execute function private.group_suggestion_votes_broadcast();

-- Deciding or dropping a suggestion updates it live too.
create function private.group_suggestions_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_topic text := private.group_chat_topic(new.group_id);
begin
  if v_topic is not null and new.status is distinct from old.status then
    perform realtime.send(jsonb_build_object('kind', 'suggestion', 'id', new.id), 'vote', v_topic, true);
  end if;
  return null;
end;
$$;

create trigger group_suggestions_broadcast after update on public.group_suggestions
  for each row execute function private.group_suggestions_broadcast();
