-- Official themes: added and updated by admins from the Admin panel, delivered to every visitor.
-- Run after 001, 002 and 003.

create table if not exists public.site_themes (
  id         text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  name       text not null check (char_length(name) between 1 and 60),
  width      int  not null default 800 check (width between 300 and 2400),
  html       text not null default '',
  css        text not null default '',
  js         text not null default '',
  premium    boolean not null default false,   -- locked on plans without "Premium themes"
  published  boolean not null default true,    -- off = draft, visitors do not see it
  sort       int  not null default 0,
  version    int  not null default 1,          -- goes up on every edit so open editors refresh
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_themes enable row level security;

-- Everyone (visitors included) can read published themes; admins also see drafts.
drop policy if exists site_themes_select on public.site_themes;
create policy site_themes_select on public.site_themes for select
  using (published or public.is_admin());

drop policy if exists site_themes_write on public.site_themes;
create policy site_themes_write on public.site_themes for all
  using (public.is_admin()) with check (public.is_admin());

-- Bump the version, and only let a super admin save theme JavaScript (it runs in every visitor's browser).
create or replace function public.site_themes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform public._log('theme_deleted', jsonb_build_object('id', old.id));
    return old;
  end if;
  if length(btrim(coalesce(new.js, ''))) > 0
     and (tg_op = 'INSERT' or new.js is distinct from old.js)
     and not public.is_super_admin() then
    raise exception 'Only a super admin can save theme JavaScript';
  end if;
  if tg_op = 'UPDATE' then
    new.version := old.version + 1;
  end if;
  new.updated_at := now();
  perform public._log(case when tg_op = 'INSERT' then 'theme_created' else 'theme_updated' end,
                      jsonb_build_object('id', new.id, 'published', new.published));
  return new;
end $$;

drop trigger if exists site_themes_guard on public.site_themes;
create trigger site_themes_guard
  before insert or update or delete on public.site_themes
  for each row execute function public.site_themes_guard();
