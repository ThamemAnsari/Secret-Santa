-- Migration 003: Force first-time password change for bulk-created users
-- Run this in Supabase SQL Editor.

alter table public.profiles
  add column if not exists must_change_password boolean not null default false;

-- Update create_profile to accept p_must_change_password
drop function if exists public.create_profile(text, text, text);
create or replace function public.create_profile(
  p_nickname text,
  p_public_key text,
  p_encrypted_private_key text,
  p_must_change_password boolean default false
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

  insert into public.profiles (id, nickname, public_key, encrypted_private_key, must_change_password)
  values (v_uid, trim(p_nickname), p_public_key, p_encrypted_private_key, coalesce(p_must_change_password, false))
  on conflict (id) do nothing;
end;
$$;

-- Update my_profile to return must_change_password
drop function if exists public.my_profile();
create or replace function public.my_profile()
returns table (
  id uuid,
  nickname text,
  public_key text,
  encrypted_private_key text,
  must_change_password boolean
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
  select p.id, p.nickname, p.public_key, p.encrypted_private_key, p.must_change_password
  from public.profiles p
  where p.id = v_uid;
end;
$$;

-- Complete first-time password change by saving re-encrypted private key & clearing flag
create or replace function public.complete_password_change(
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

  update public.profiles
  set encrypted_private_key = p_encrypted_private_key,
      must_change_password = false
  where id = v_uid;
end;
$$;

grant execute on function public.create_profile(text, text, text, boolean) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.complete_password_change(text) to authenticated;
