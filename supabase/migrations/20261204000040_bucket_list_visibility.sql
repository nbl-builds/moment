-- Bucket List v2 (App Design 2 1999:3162, new list 2000:3690): a list is
-- private ("Only me") or shared. Shared lists can be sent as a link ("Share a
-- link", anyone with the link can view); reading a list by its share token,
-- and collaborators ("Invite to edit"), come later. Existing lists stay private.

alter table public.bucket_lists
  add column visibility text not null default 'private'
    check (visibility in ('private', 'shared'));

comment on column public.bucket_lists.visibility is
  'private: only the owner sees it. shared: the owner may send its share link (read by token comes later).';
