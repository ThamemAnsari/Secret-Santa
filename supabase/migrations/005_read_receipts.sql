-- Migration 005: WhatsApp-style read receipts for Santa-sent tasks
-- Run this in Supabase SQL Editor.

alter table public.tasks
  add column if not exists read_at timestamptz;

-- Update my_tasks to return read_at
drop function if exists public.my_tasks();
create or replace function public.my_tasks()
returns table (
  id uuid,
  mailbox_id text,
  ciphertext text,
  key_for_owner text,
  key_for_santa text,
  created_by_role text,
  read_at timestamptz,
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
  select t.id, t.mailbox_id, t.ciphertext, t.key_for_owner, t.key_for_santa, t.created_by_role, t.read_at, t.created_at, t.updated_at
  from public.tasks t
  where t.owner_id = v_uid
  order by t.created_at asc;
end;
$$;

-- Update tasks_by_mailbox to return read_at
drop function if exists public.tasks_by_mailbox(text);
create or replace function public.tasks_by_mailbox(
  p_mailbox_id text
)
returns table (
  id uuid,
  ciphertext text,
  key_for_santa text,
  created_by_role text,
  read_at timestamptz,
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
  select t.id, t.ciphertext, t.key_for_santa, t.created_by_role, t.read_at, t.created_at, t.updated_at
  from public.tasks t
  where t.mailbox_id = p_mailbox_id
    and t.key_for_santa is not null
  order by t.created_at asc;
end;
$$;

-- Mark a task as read by its owner (the child)
create or replace function public.mark_task_read(
  p_task_id uuid
)
returns void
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

  update public.tasks
  set read_at = coalesce(read_at, now())
  where id = p_task_id
    and owner_id = v_uid;
end;
$$;

grant execute on function public.my_tasks() to authenticated;
grant execute on function public.tasks_by_mailbox(text) to authenticated;
grant execute on function public.mark_task_read(uuid) to authenticated;
