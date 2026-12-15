-- Migration 002: Support Santa-assigned daily tasks & encrypted completion status
-- Run this in Supabase SQL Editor.

alter table public.tasks
  add column if not exists created_by_role text not null default 'child'
  check (created_by_role in ('child', 'santa'));

-- Update my_tasks to return created_by_role
drop function if exists public.my_tasks();
create or replace function public.my_tasks()
returns table (
  id uuid,
  mailbox_id text,
  ciphertext text,
  key_for_owner text,
  key_for_santa text,
  created_by_role text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  return query
  select t.id, t.mailbox_id, t.ciphertext, t.key_for_owner, t.key_for_santa, t.created_by_role, t.created_at, t.updated_at
  from public.tasks t
  where t.owner_id = v_uid
  order by t.created_at asc;
end;
$$;

-- Update tasks_by_mailbox to return created_by_role
drop function if exists public.tasks_by_mailbox(text);
create or replace function public.tasks_by_mailbox(
  p_mailbox_id text
)
returns table (
  id uuid,
  ciphertext text,
  key_for_santa text,
  created_by_role text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_mailbox_id is null or char_length(p_mailbox_id) < 32 then
    raise exception 'Invalid mailbox';
  end if;

  return query
  select t.id, t.ciphertext, t.key_for_santa, t.created_by_role, t.created_at, t.updated_at
  from public.tasks t
  where t.mailbox_id = p_mailbox_id
    and t.key_for_santa is not null
  order by t.created_at asc;
end;
$$;

-- Allow a Santa to add an encrypted daily task for their picked child
create or replace function public.add_task_for_child(
  p_child_id uuid,
  p_mailbox_id text,
  p_ciphertext text,
  p_key_for_owner text,
  p_key_for_santa text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if not exists (select 1 from public.santa_picks sp where sp.santa_id = v_uid) then
    raise exception 'You have not picked a child yet';
  end if;

  if not exists (select 1 from public.claims c where c.child_id = p_child_id) then
    raise exception 'Target child has not been claimed';
  end if;

  insert into public.tasks (owner_id, mailbox_id, ciphertext, key_for_owner, key_for_santa, created_by_role)
  values (p_child_id, p_mailbox_id, p_ciphertext, p_key_for_owner, p_key_for_santa, 'santa')
  returning id into v_id;

  return v_id;
end;
$$;

-- Fetch public key for a participant (used when encrypting a task for your picked child)
create or replace function public.get_public_key(
  p_user_id uuid
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pub text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select p.public_key into v_pub
  from public.profiles p
  where p.id = p_user_id;

  return v_pub;
end;
$$;

grant execute on function public.my_tasks() to authenticated;
grant execute on function public.tasks_by_mailbox(text) to authenticated;
grant execute on function public.add_task_for_child(uuid, text, text, text, text) to authenticated;
grant execute on function public.get_public_key(uuid) to authenticated;
