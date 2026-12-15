-- Migration 004: Allow a Santa to edit a task they sent to their picked child
-- Run this in Supabase SQL Editor.

create or replace function public.update_task_for_child(
  p_task_id uuid,
  p_child_id uuid,
  p_ciphertext text,
  p_key_for_owner text,
  p_key_for_santa text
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

  if not exists (select 1 from public.santa_picks sp where sp.santa_id = v_uid) then
    raise exception 'You have not picked a child yet';
  end if;

  update public.tasks
  set ciphertext = p_ciphertext,
      key_for_owner = p_key_for_owner,
      key_for_santa = p_key_for_santa,
      updated_at = now()
  where id = p_task_id
    and owner_id = p_child_id
    and created_by_role = 'santa';

  if not found then
    raise exception 'Task not found or access denied';
  end if;
end;
$$;

grant execute on function public.update_task_for_child(uuid, uuid, text, text, text) to authenticated;
