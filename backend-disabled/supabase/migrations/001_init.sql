-- Point Table Pro — Phase 1: accounts, per-user data, roles, settings, activity log.
-- Run once in Supabase → SQL Editor. Safe to keep in version control.

create type public.app_role as enum ('user', 'admin', 'super_admin');
create type public.account_status as enum ('active', 'suspended');

-- ───────── Tables ─────────
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  display_name text,
  role         public.app_role not null default 'user',
  status       public.account_status not null default 'active',
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz
);

-- One JSON document per user: all of their tournaments, themes, templates and settings.
create table public.user_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_data_size check (pg_column_size(data) < 8000000)
);

create table public.site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table public.activity_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete set null,
  action     text not null,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_user_idx on public.activity_logs (user_id);

insert into public.site_settings (key, value) values
  ('maintenance', '{"enabled": false, "message": "We are making improvements. Please check back soon."}');

-- ───────── Helper functions (security definer so RLS policies can use them) ─────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin','super_admin') and status = 'active'
                   from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' and status = 'active'
                   from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'active' from public.profiles where id = auth.uid()), false)
$$;

-- ───────── Triggers ─────────
-- Create a profile automatically for every new sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, nullif(trim(new.raw_user_meta_data->>'display_name'), ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users can edit their own display name, but never their role, status or email.
-- (auth.uid() is null for SQL-editor / service-role sessions, which may change anything.)
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.id <> old.id or new.email <> old.email or new.created_at <> old.created_at then
    raise exception 'This field cannot be changed';
  end if;
  if new.role <> old.role then
    if not public.is_super_admin() then raise exception 'Only a super admin can change roles'; end if;
    if old.id = auth.uid() then raise exception 'You cannot change your own role'; end if;
  end if;
  if new.status <> old.status then
    if not public.is_admin() then raise exception 'Only an admin can change account status'; end if;
    if old.id = auth.uid() then raise exception 'You cannot change your own status'; end if;
    if old.role = 'super_admin' and not public.is_super_admin() then
      raise exception 'Only a super admin can change a super admin';
    end if;
  end if;
  return new;
end $$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create trigger user_data_touch before update on public.user_data
  for each row execute function public.touch_updated_at();

-- ───────── Row Level Security ─────────
alter table public.profiles      enable row level security;
alter table public.user_data     enable row level security;
alter table public.site_settings enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

-- user_data: each user sees and writes only their own row; suspended users cannot write.
create policy user_data_select on public.user_data for select
  using (user_id = auth.uid() or public.is_admin());
create policy user_data_insert on public.user_data for insert
  with check (user_id = auth.uid() and public.is_active());
create policy user_data_update on public.user_data for update
  using (user_id = auth.uid() and public.is_active())
  with check (user_id = auth.uid() and public.is_active());

-- site_settings: readable by everyone (needed for maintenance mode / public homepage), written by admins.
create policy settings_select on public.site_settings for select using (true);
create policy settings_write on public.site_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- activity_logs: users can only add entries about themselves; admins can read everything.
create policy logs_insert on public.activity_logs for insert
  with check (user_id = auth.uid());
create policy logs_select on public.activity_logs for select
  using (public.is_admin());

-- ───────── After you sign up with your own email, make yourself the super admin: ─────────
-- update public.profiles set role = 'super_admin' where email = 'you@example.com';
