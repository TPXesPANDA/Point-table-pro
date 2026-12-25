-- Point Table Pro — Phase 2: 7-day free trial, Free/Pro plans, per-account limits.
-- Run once in Supabase → SQL Editor (after 001_init.sql).
--
-- How it works
--   trial  : first N days after sign-up (default 7) → every feature, no limits
--   pro    : admin sets plan_until to a future date after a purchase → Pro limits (default unlimited)
--   free   : trial over and no active Pro → Free limits (editable in site_settings 'plans')
--   admin  : admin / super_admin accounts are never limited
-- Per-account overrides (limit_overrides) let an admin raise or lower any single limit.
-- A limit of -1 means unlimited.

-- ───────── Columns ─────────
alter table public.profiles
  add column if not exists trial_ends_at   timestamptz,
  add column if not exists plan_until      timestamptz,
  add column if not exists limit_overrides jsonb not null default '{}'::jsonb,
  add column if not exists admin_note      text;

-- Existing accounts get a fresh 7-day trial from today so nobody is cut off by this update.
update public.profiles set trial_ends_at = now() + interval '7 days' where trial_ends_at is null;
alter table public.profiles alter column trial_ends_at set default (now() + interval '7 days');
alter table public.profiles alter column trial_ends_at set not null;

-- ───────── Plan settings (editable from the Admin panel) ─────────
insert into public.site_settings (key, value) values ('plans', '{
  "trial_days": 7,
  "free": { "max_tournaments": 2, "max_teams": 10, "exports_per_month": 5, "max_custom_themes": 0, "premium_themes": false },
  "pro":  { "max_tournaments": -1, "max_teams": -1, "exports_per_month": -1, "max_custom_themes": -1, "premium_themes": true },
  "free_themes": ["classic", "clean", "summer", "slot"],
  "upgrade": { "url": "", "price": "", "message": "To upgrade, contact the site owner." }
}'::jsonb) on conflict (key) do nothing;

-- ───────── Monthly usage counters (written only by the consume_feature function) ─────────
create table if not exists public.feature_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null,
  period  text not null,               -- 'YYYY-MM'
  uses    int  not null default 0,
  primary key (user_id, feature, period)
);
alter table public.feature_usage enable row level security;
drop policy if exists usage_select on public.feature_usage;
create policy usage_select on public.feature_usage for select
  using (user_id = auth.uid() or public.is_admin());

-- ───────── Helpers (internal: not callable from the browser) ─────────
create or replace function public._count_keys(txt text) returns int
language plpgsql immutable as $$
begin
  if txt is null or txt = '' then return 0; end if;
  return (select count(*) from jsonb_object_keys(txt::jsonb));
exception when others then
  return 0;
end $$;

create or replace function public._entitlement(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p        public.profiles;
  plans    jsonb;
  def_free jsonb := '{"max_tournaments":2,"max_teams":10,"exports_per_month":5,"max_custom_themes":0,"premium_themes":false}';
  def_pro  jsonb := '{"max_tournaments":-1,"max_teams":-1,"exports_per_month":-1,"max_custom_themes":-1,"premium_themes":true}';
  st       text;
  lim      jsonb;
  used     int;
begin
  select * into p from public.profiles where id = uid;
  if not found then return jsonb_build_object('state', 'none'); end if;

  select value into plans from public.site_settings where key = 'plans';
  plans := coalesce(plans, '{}'::jsonb);

  if p.role in ('admin', 'super_admin') then
    st := 'admin';  lim := def_pro;
  elsif p.plan_until is not null and p.plan_until > now() then
    st := 'pro';    lim := def_pro  || coalesce(plans->'pro',  '{}'::jsonb) || coalesce(p.limit_overrides, '{}'::jsonb);
  elsif p.trial_ends_at > now() then
    st := 'trial';  lim := def_pro  || coalesce(plans->'pro',  '{}'::jsonb) || coalesce(p.limit_overrides, '{}'::jsonb);
  else
    st := 'free';   lim := def_free || coalesce(plans->'free', '{}'::jsonb) || coalesce(p.limit_overrides, '{}'::jsonb);
  end if;

  select coalesce(sum(uses), 0) into used from public.feature_usage
   where user_id = uid and feature = 'export' and period = to_char(now(), 'YYYY-MM');

  return jsonb_build_object(
    'state', st,
    'now', now(),
    'trial_ends_at', p.trial_ends_at,
    'plan_until', p.plan_until,
    'limits', lim,
    'free_themes', coalesce(plans->'free_themes', '["classic","clean","summer","slot"]'::jsonb),
    'upgrade', coalesce(plans->'upgrade', '{}'::jsonb),
    'usage', jsonb_build_object('exports', used)
  );
end $$;

revoke execute on function public._entitlement(uuid) from public, anon, authenticated;
revoke execute on function public._count_keys(text)  from public, anon, authenticated;

-- ───────── Functions the app calls ─────────
create or replace function public.my_entitlement() returns jsonb
language sql stable security definer set search_path = public as $$
  select public._entitlement(auth.uid())
$$;

-- Called before every image export: counts it and refuses once the monthly limit is used up.
create or replace function public.consume_feature(feature_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  e   jsonb;
  lim int;
  used int;
  per text := to_char(now(), 'YYYY-MM');
begin
  if auth.uid() is null or not public.is_active() then
    return jsonb_build_object('ok', false, 'reason', 'inactive');
  end if;
  if feature_name <> 'export' then
    return jsonb_build_object('ok', false, 'reason', 'unknown');
  end if;

  e   := public._entitlement(auth.uid());
  lim := coalesce((e->'limits'->>'exports_per_month')::int, -1);

  insert into public.feature_usage (user_id, feature, period, uses)
  values (auth.uid(), 'export', per, 0) on conflict do nothing;

  select uses into used from public.feature_usage
   where user_id = auth.uid() and feature = 'export' and period = per for update;

  if lim >= 0 and used >= lim then
    return jsonb_build_object('ok', false, 'reason', 'limit', 'used', used, 'limit', lim);
  end if;

  update public.feature_usage set uses = uses + 1
   where user_id = auth.uid() and feature = 'export' and period = per;
  return jsonb_build_object('ok', true, 'used', used + 1, 'limit', lim);
end $$;

-- Admin overview: every account with its plan state and usage.
create or replace function public.admin_users() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
      select p.id, p.email, p.display_name, p.role, p.status, p.created_at, p.last_seen_at,
             p.trial_ends_at, p.plan_until, p.limit_overrides, p.admin_note,
             public._entitlement(p.id)->>'state' as state,
             coalesce((select f.uses from public.feature_usage f
                        where f.user_id = p.id and f.feature = 'export'
                          and f.period = to_char(now(), 'YYYY-MM')), 0) as exports_month,
             public._count_keys(u.data->>'ptm2_t')  as tournaments,
             public._count_keys(u.data->>'ptm2_ct') as custom_themes
        from public.profiles p
        left join public.user_data u on u.user_id = p.id
    ) x
  ), '[]'::jsonb);
end $$;

grant execute on function public.my_entitlement()            to authenticated;
grant execute on function public.consume_feature(text)       to authenticated;
grant execute on function public.admin_users()               to authenticated;

-- ───────── New sign-ups start their trial ─────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare days int;
begin
  select coalesce((value->>'trial_days')::int, 7) into days from public.site_settings where key = 'plans';
  insert into public.profiles (id, email, display_name, trial_ends_at)
  values (new.id, new.email, nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
          now() + make_interval(days => greatest(coalesce(days, 7), 0)));
  return new;
end $$;

-- ───────── Only admins may change plan fields ─────────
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
  if new.trial_ends_at   is distinct from old.trial_ends_at
  or new.plan_until      is distinct from old.plan_until
  or new.limit_overrides is distinct from old.limit_overrides
  or new.admin_note      is distinct from old.admin_note then
    if not public.is_admin() then raise exception 'Only an admin can change plans and limits'; end if;
    if old.id = auth.uid() and not public.is_super_admin() then
      raise exception 'You cannot change your own plan';
    end if;
  end if;
  return new;
end $$;

-- ───────── Server-side limit on saved data ─────────
-- Over the limit you can keep, edit and delete what you have, but not add more.
create or replace function public.enforce_user_data_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  lim   jsonb;
  mx    int;
  n_new int;
  n_old int;
begin
  if auth.uid() is null then return new; end if;   -- SQL editor / service role
  lim := public._entitlement(new.user_id)->'limits';

  mx := coalesce((lim->>'max_tournaments')::int, -1);
  if mx >= 0 then
    n_new := public._count_keys(new.data->>'ptm2_t');
    n_old := case when tg_op = 'UPDATE' then public._count_keys(old.data->>'ptm2_t') else 0 end;
    if n_new > mx and n_new > n_old then
      raise exception 'Plan limit reached: your plan allows % saved tournaments. Upgrade to add more.', mx;
    end if;
  end if;

  mx := coalesce((lim->>'max_custom_themes')::int, -1);
  if mx >= 0 then
    n_new := public._count_keys(new.data->>'ptm2_ct');
    n_old := case when tg_op = 'UPDATE' then public._count_keys(old.data->>'ptm2_ct') else 0 end;
    if n_new > mx and n_new > n_old then
      raise exception 'Plan limit reached: your plan allows % saved custom themes. Upgrade to add more.', mx;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists user_data_limits on public.user_data;
create trigger user_data_limits before insert or update on public.user_data
  for each row execute function public.enforce_user_data_limits();
