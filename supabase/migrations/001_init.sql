-- Secret Santa End-to-End Encrypted Schema & RPC Functions
-- Run this migration in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Profiles: stores only nickname, RSA-OAEP public key, and PBKDF2+AES-GCM encrypted private key.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(trim(nickname)) between 1 and 50),
  public_key text not null,
  encrypted_private_key text not null,
  created_at timestamptz not null default now()
);

-- 2. Claims: stores the encrypted { santa_public_key, mailbox_id } for each claimed child.
-- Intentionally has NO santa_id column so the database never stores a readable Santa-child link.
create table if not exists public.claims (
  child_id uuid primary key references public.profiles(id) on delete cascade,
  claim text not null,
  created_at timestamptz not null default now()
);

-- 3. Santa Picks: stores the Santa's own encrypted { child_id, child_nickname, mailbox_id }.
-- Intentionally has NO child_id column so the database never stores a readable Santa-child link.
create table if not exists public.santa_picks (
  santa_id uuid primary key references public.profiles(id) on delete cascade,
  my_blob text not null,
  created_at timestamptz not null default now()
);

-- 4. Tasks (Wishes): stores only AES-GCM ciphertext and RSA-OAEP wrapped AES keys.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  mailbox_id text,
  ciphertext text not null,
  key_for_owner text not null,
  key_for_santa text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_owner_id on public.tasks(owner_id);
create index if not exists idx_tasks_mailbox_id on public.tasks(mailbox_id) where mailbox_id is not null;

-- Enable RLS on all tables and deny direct table access; all access goes through SECURITY DEFINER RPCs.
alter table public.profiles enable row level security;
alter table public.claims enable row level security;
alter table public.santa_picks enable row level security;
alter table public.tasks enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.claims from public, anon, authenticated;
revoke all on table public.santa_picks from public, anon, authenticated;
revoke all on table public.tasks from public, anon, authenticated;

-- RPC: Create profile for the authenticated user during signup
create or replace function public.create_profile(
  p_nickname text,
  p_public_key text,
  p_encrypted_private_key text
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

  if char_length(trim(p_nickname)) < 1 or char_length(trim(p_nickname)) > 50 then
    raise exception 'Nickname must be between 1 and 50 characters';
  end if;

  insert into public.profiles (id, nickname, public_key, encrypted_private_key)
  values (v_uid, trim(p_nickname), p_public_key, p_encrypted_private_key)
  on conflict (id) do nothing;
end;
$$;

-- RPC: Fetch current user's profile
create or replace function public.my_profile()
returns table (
  id uuid,
  nickname text,
  public_key text,
  encrypted_private_key text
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
  select p.id, p.nickname, p.public_key, p.encrypted_private_key
  from public.profiles p
  where p.id = v_uid;
end;
$$;

-- RPC: List available children (not self, not already claimed)
create or replace function public.available_children()
returns table (
  id uuid,
  nickname text,
  public_key text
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
  select p.id, p.nickname, p.public_key
  from public.profiles p
  where p.id <> v_uid
    and not exists (
      select 1 from public.claims c where c.child_id = p.id
    )
  order by p.nickname asc;
end;
$$;

-- RPC: Atomically pick a child (permanent)
create or replace function public.pick_child(
  p_child_id uuid,
  p_claim text,
  p_my_blob text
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

  if p_child_id = v_uid then
    raise exception 'You cannot pick yourself';
  end if;

  if exists (select 1 from public.santa_picks sp where sp.santa_id = v_uid) then
    raise exception 'You have already picked a child';
  end if;

  if not exists (select 1 from public.profiles p where p.id = p_child_id) then
    raise exception 'Child profile not found';
  end if;

  if exists (select 1 from public.claims c where c.child_id = p_child_id) then
    raise exception 'This child has already been picked by another Santa';
  end if;

  insert into public.claims (child_id, claim)
  values (p_child_id, p_claim);

  insert into public.santa_picks (santa_id, my_blob)
  values (v_uid, p_my_blob);
end;
$$;

-- RPC: Fetch the encrypted claim for the current user (if a Santa picked them)
create or replace function public.my_claim()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_claim text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select c.claim into v_claim
  from public.claims c
  where c.child_id = v_uid;

  return v_claim;
end;
$$;

-- RPC: Fetch the encrypted pick blob for the current user (their chosen child)
create or replace function public.my_pick()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_blob text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select sp.my_blob into v_blob
  from public.santa_picks sp
  where sp.santa_id = v_uid;

  return v_blob;
end;
$$;

-- RPC: Fetch current user's own encrypted tasks
create or replace function public.my_tasks()
returns table (
  id uuid,
  mailbox_id text,
  ciphertext text,
  key_for_owner text,
  key_for_santa text,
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
  select t.id, t.mailbox_id, t.ciphertext, t.key_for_owner, t.key_for_santa, t.created_at, t.updated_at
  from public.tasks t
  where t.owner_id = v_uid
  order by t.created_at asc;
end;
$$;

-- RPC: Add an encrypted task
create or replace function public.add_task(
  p_ciphertext text,
  p_key_for_owner text,
  p_mailbox_id text default null,
  p_key_for_santa text default null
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

  insert into public.tasks (owner_id, mailbox_id, ciphertext, key_for_owner, key_for_santa)
  values (v_uid, p_mailbox_id, p_ciphertext, p_key_for_owner, p_key_for_santa)
  returning id into v_id;

  return v_id;
end;
$$;

-- RPC: Update an encrypted task owned by caller
create or replace function public.update_task(
  p_task_id uuid,
  p_ciphertext text,
  p_key_for_owner text,
  p_key_for_santa text default null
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
  set ciphertext = p_ciphertext,
      key_for_owner = p_key_for_owner,
      key_for_santa = coalesce(p_key_for_santa, key_for_santa),
      updated_at = now()
  where id = p_task_id
    and owner_id = v_uid;

  if not found then
    raise exception 'Task not found or access denied';
  end if;
end;
$$;

-- RPC: Delete a task owned by caller
create or replace function public.delete_task(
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

  delete from public.tasks
  where id = p_task_id
    and owner_id = v_uid;

  if not found then
    raise exception 'Task not found or access denied';
  end if;
end;
$$;

-- RPC: Attach Santa mailbox & wrapped key to an existing task owned by caller
create or replace function public.attach_santa(
  p_task_id uuid,
  p_mailbox_id text,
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

  update public.tasks
  set mailbox_id = p_mailbox_id,
      key_for_santa = p_key_for_santa,
      updated_at = now()
  where id = p_task_id
    and owner_id = v_uid;

  if not found then
    raise exception 'Task not found or access denied';
  end if;
end;
$$;

-- RPC: Fetch tasks by secret 32-byte mailbox_id (only Santa can unwrap key_for_santa)
create or replace function public.tasks_by_mailbox(
  p_mailbox_id text
)
returns table (
  id uuid,
  ciphertext text,
  key_for_santa text,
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
  select t.id, t.ciphertext, t.key_for_santa, t.created_at, t.updated_at
  from public.tasks t
  where t.mailbox_id = p_mailbox_id
    and t.key_for_santa is not null
  order by t.created_at asc;
end;
$$;

-- Grant execute permissions on RPC functions to authenticated users only
grant execute on function public.create_profile(text, text, text) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.available_children() to authenticated;
grant execute on function public.pick_child(uuid, text, text) to authenticated;
grant execute on function public.my_claim() to authenticated;
grant execute on function public.my_pick() to authenticated;
grant execute on function public.my_tasks() to authenticated;
grant execute on function public.add_task(text, text, text, text) to authenticated;
grant execute on function public.update_task(uuid, text, text, text) to authenticated;
grant execute on function public.delete_task(uuid) to authenticated;
grant execute on function public.attach_santa(uuid, text, text) to authenticated;
grant execute on function public.tasks_by_mailbox(text) to authenticated;
