-- Point Table Pro — Phase 3: subscription plans, payments, ban, usage limits, secure admin functions.
-- Run once in Supabase → SQL Editor, AFTER 001_init.sql and 002_plans.sql.
-- Every admin action below is an RPC function that checks the caller's role inside the database.

-- ───────── Subscription plans (edited from the Admin panel) ─────────
create table if not exists public.plans (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  description   text,
  billing       text not null check (billing in ('month','year','custom','lifetime')),
  duration_days int check (duration_days is null or duration_days > 0),
  price         numeric(10,2) not null default 0 check (price >= 0),
  currency      text not null default 'USD',
  limits        jsonb not null default '{}'::jsonb,   -- {} = unlimited everything; set keys to restrict
  payment_url   text,                                  -- where the "Buy" button sends the user
  active        boolean not null default true,         -- inactive plans cannot be granted
  visible       boolean not null default true,         -- hidden plans (custom deals) are not shown to users
  sort          int not null default 0,
  created_at    timestamptz not null default now()
);

insert into public.plans (name, slug, description, billing, duration_days, price, currency, sort) values
  ('Pro Monthly', 'pro-monthly', 'Every feature, billed monthly.', 'month', 30,  5.00,  'USD', 1),
  ('Pro Yearly',  'pro-yearly',  'Every feature, 2 months free.',   'year',  365, 50.00, 'USD', 2)
on conflict (slug) do nothing;

-- ───────── Payment history ─────────
create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles(id) on delete set null,
  user_email   text not null,                -- kept even if the account is deleted
  plan_id      uuid references public.plans(id) on delete set null,
  plan_name    text not null,
  amount       numeric(10,2) not null default 0,
  currency     text not null default 'USD',
  method       text,                         -- e.g. UPI, card, cash, PayPal
  reference    text,                         -- transaction id
  status       text not null default 'paid' check (status in ('paid','pending','refunded','failed')),
  note         text,
  period_start timestamptz,
  period_end   timestamptz,
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists payments_user_idx on public.payments (user_id);
create index if not exists payments_created_idx on public.payments (created_at desc);

-- ───────── Private admin notes (admin-only; never readable by the user) ─────────
create table if not exists public.admin_notes (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  note       text not null,
  updated_at timestamptz not null default now()
);
alter table public.admin_notes enable row level security;
drop policy if exists admin_notes_all on public.admin_notes;
create policy admin_notes_all on public.admin_notes for all using (public.is_admin()) with check (public.is_admin());

-- ───────── Profile columns ─────────
alter table public.profiles
  add column if not exists plan_id    uuid references public.plans(id) on delete set null,
  add column if not exists banned     boolean not null default false,
  add column if not exists ban_reason text;

-- Banned accounts count as inactive everywhere (cannot save, cannot admin).
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin','super_admin') and status = 'active' and not banned
                   from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' and status = 'active' and not banned
                   from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'active' and not banned from public.profiles where id = auth.uid()), false)
$$;

-- Move any note written in Phase 2 out of the user-readable profile row.
insert into public.admin_notes (user_id, note)
  select id, admin_note from public.profiles where admin_note is not null and trim(admin_note) <> ''
  on conflict (user_id) do nothing;
update public.profiles set admin_note = null where admin_note is not null;

-- ───────── Row Level Security ─────────
alter table public.plans    enable row level security;
alter table public.payments enable row level security;

drop policy if exists plans_select on public.plans;
create policy plans_select on public.plans for select
  using (public.is_admin() or (active and visible));
drop policy if exists plans_write on public.plans;
create policy plans_write on public.plans for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists payments_write on public.payments;
create policy payments_write on public.payments for all
  using (public.is_admin()) with check (public.is_admin());

-- ───────── Default limits for the Free plan (kept in site_settings → 'plans') ─────────
update public.site_settings
   set value = jsonb_set(value, '{free}',
         '{"max_players":30,"uploads_per_month":10}'::jsonb || coalesce(value->'free','{}'::jsonb))
 where key = 'plans';

-- ───────── Internal helpers ─────────
-- Reads the numbers we need out of a user's saved data (the synced editor storage).
create or replace function public._data_stats(d jsonb) returns jsonb
language plpgsql stable as $$
declare
  m jsonb; cur jsonb; ct jsonb; docs jsonb := '[]'::jsonb; t jsonb;
  tour int := 0; cthemes int := 0; mt int := 0; mp int := 0; n int; p int;
begin
  begin m := (d->>'ptm2_t')::jsonb; exception when others then m := null; end;
  if m is not null and jsonb_typeof(m) = 'object' then
    tour := (select count(*) from jsonb_object_keys(m));
    docs := coalesce((select jsonb_agg(value) from jsonb_each(m)), '[]'::jsonb);
  end if;
  begin cur := (d->>'ptm2')::jsonb; exception when others then cur := null; end;
  if cur is not null and jsonb_typeof(cur) = 'object' then docs := docs || jsonb_build_array(cur); end if;
  begin ct := (d->>'ptm2_ct')::jsonb; exception when others then ct := null; end;
  if ct is not null and jsonb_typeof(ct) = 'object' then cthemes := (select count(*) from jsonb_object_keys(ct)); end if;

  for t in select * from jsonb_array_elements(docs) loop
    if jsonb_typeof(t) = 'object' and jsonb_typeof(t->'teams') = 'array' then
      n := jsonb_array_length(t->'teams');
      p := coalesce((select sum(least(6, case when (tm->>'pc') ~ '^[0-9]+$' then (tm->>'pc')::int else 0 end))
                       from jsonb_array_elements(t->'teams') tm), 0);
      mt := greatest(mt, n); mp := greatest(mp, p);
    end if;
  end loop;
  return jsonb_build_object('tournaments', tour, 'custom_themes', cthemes, 'max_teams', mt, 'max_players', mp);
exception when others then
  return jsonb_build_object('tournaments', 0, 'custom_themes', 0, 'max_teams', 0, 'max_players', 0);
end $$;

create or replace function public._entitlement(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p          public.profiles;
  s          jsonb;
  def_free   jsonb := '{"max_tournaments":2,"max_teams":10,"max_players":30,"exports_per_month":5,"uploads_per_month":10,"max_custom_themes":0,"premium_themes":false}';
  def_all    jsonb := '{"max_tournaments":-1,"max_teams":-1,"max_players":-1,"exports_per_month":-1,"uploads_per_month":-1,"max_custom_themes":-1,"premium_themes":true}';
  pl_limits  jsonb;
  pl_name    text;
  st         text;
  lim        jsonb;
  usage      jsonb;
  ov         jsonb;
begin
  select * into p from public.profiles where id = uid;
  if not found then return jsonb_build_object('state', 'none'); end if;
  select value into s from public.site_settings where key = 'plans';
  s := coalesce(s, '{}'::jsonb);
  ov := coalesce(p.limit_overrides, '{}'::jsonb);
  if p.plan_id is not null then
    select limits, name into pl_limits, pl_name from public.plans where id = p.plan_id;
  end if;

  if p.role in ('admin', 'super_admin') then
    st := 'admin'; lim := def_all;
  elsif p.plan_until is not null and p.plan_until > now() then
    st := 'pro';   lim := def_all || coalesce(pl_limits, '{}'::jsonb) || ov;
  elsif p.trial_ends_at > now() then
    st := 'trial'; lim := def_all || ov;
  else
    st := 'free';  lim := def_free || coalesce(s->'free', '{}'::jsonb) || ov;
  end if;

  select coalesce(jsonb_object_agg(feature, uses), '{}'::jsonb) into usage
    from public.feature_usage where user_id = uid and period = to_char(now(), 'YYYY-MM');

  return jsonb_build_object(
    'state', st, 'now', now(), 'banned', p.banned,
    'trial_ends_at', p.trial_ends_at, 'plan_until', p.plan_until,
    'plan', jsonb_build_object('id', p.plan_id, 'name', pl_name),
    'limits', lim,
    'free_themes', coalesce(s->'free_themes', '["classic","clean","summer","slot"]'::jsonb),
    'upgrade', coalesce(s->'upgrade', '{}'::jsonb),
    'usage', usage
  );
end $$;

create or replace function public._log(act text, det jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.activity_logs (user_id, action, details) values (auth.uid(), act, coalesce(det, '{}'::jsonb))
$$;

-- Who may act on whom. Service-role calls (payment webhooks) are trusted.
create or replace function public._assert_admin_over(target uuid, allow_self boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare t public.profiles;
begin
  if coalesce(auth.role(), '') = 'service_role' then return; end if;
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into t from public.profiles where id = target;
  if not found then raise exception 'User not found'; end if;
  if t.role = 'super_admin' and not public.is_super_admin() then
    raise exception 'Only a super admin can change a super admin';
  end if;
  if t.id = auth.uid() and not allow_self then raise exception 'You cannot do this to your own account'; end if;
end $$;

revoke execute on function public._data_stats(jsonb)                from public, anon, authenticated;
revoke execute on function public._entitlement(uuid)                from public, anon, authenticated;
revoke execute on function public._log(text, jsonb)                 from public, anon, authenticated;
revoke execute on function public._assert_admin_over(uuid, boolean) from public, anon, authenticated;

-- ───────── Functions the signed-in user calls ─────────
create or replace function public.my_entitlement() returns jsonb
language sql stable security definer set search_path = public as $$
  select public._entitlement(auth.uid())
$$;

-- Counts one export or one image upload against this month's limit; refuses once it is used up.
create or replace function public.consume_feature(feature_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  e jsonb; lim int; used int; k text;
  per text := to_char(now(), 'YYYY-MM');
begin
  if auth.uid() is null or not public.is_active() then
    return jsonb_build_object('ok', false, 'reason', 'inactive');
  end if;
  k := case feature_name when 'export' then 'exports_per_month' when 'upload' then 'uploads_per_month' else null end;
  if k is null then return jsonb_build_object('ok', false, 'reason', 'unknown'); end if;

  e   := public._entitlement(auth.uid());
  lim := coalesce((e->'limits'->>k)::int, -1);

  insert into public.feature_usage (user_id, feature, period, uses)
  values (auth.uid(), feature_name, per, 0) on conflict do nothing;
  select uses into used from public.feature_usage
   where user_id = auth.uid() and feature = feature_name and period = per for update;

  if lim >= 0 and used >= lim then
    return jsonb_build_object('ok', false, 'reason', 'limit', 'used', used, 'limit', lim);
  end if;
  update public.feature_usage set uses = uses + 1
   where user_id = auth.uid() and feature = feature_name and period = per;
  perform public._log(feature_name, '{}'::jsonb);
  return jsonb_build_object('ok', true, 'used', used + 1, 'limit', lim);
end $$;

-- ───────── Limits on saved data, enforced by the database ─────────
-- Over a limit you can keep, edit and delete what you have, but not add more.
create or replace function public.enforce_user_data_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  lim jsonb; ns jsonb; os jsonb; mx int; pair text[];
  pairs text[][] := array[['max_tournaments','tournaments'], ['max_custom_themes','custom_themes'],
                          ['max_teams','max_teams'], ['max_players','max_players']];
begin
  if auth.uid() is null then return new; end if;
  lim := public._entitlement(new.user_id)->'limits';
  ns  := public._data_stats(new.data);
  os  := case when tg_op = 'UPDATE' then public._data_stats(old.data) else '{}'::jsonb end;
  for i in 1 .. array_length(pairs, 1) loop
    mx := coalesce((lim->>pairs[i][1])::int, -1);
    if mx >= 0 and (ns->>pairs[i][2])::int > mx and (ns->>pairs[i][2])::int > coalesce((os->>pairs[i][2])::int, 0) then
      raise exception 'Plan limit reached (% allowed for %). Upgrade to add more.', mx, replace(pairs[i][2], '_', ' ');
    end if;
  end loop;
  return new;
end $$;

-- ───────── Profile protection: plan, ban and limit fields are admin-only ─────────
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
  if new.status <> old.status or new.banned <> old.banned or new.ban_reason is distinct from old.ban_reason then
    if not public.is_admin() then raise exception 'Only an admin can change account status'; end if;
    if old.id = auth.uid() then raise exception 'You cannot change your own status'; end if;
    if old.role = 'super_admin' and not public.is_super_admin() then
      raise exception 'Only a super admin can change a super admin';
    end if;
  end if;
  if new.trial_ends_at   is distinct from old.trial_ends_at
  or new.plan_until      is distinct from old.plan_until
  or new.plan_id         is distinct from old.plan_id
  or new.limit_overrides is distinct from old.limit_overrides
  or new.admin_note      is distinct from old.admin_note then
    if not public.is_admin() then raise exception 'Only an admin can change plans and limits'; end if;
    if old.id = auth.uid() and not public.is_super_admin() then
      raise exception 'You cannot change your own plan';
    end if;
  end if;
  return new;
end $$;

-- ───────── Admin actions (all checked in the database) ─────────
-- Give a subscription (after a payment, or as a gift). Extends from the current end date if still active.
create or replace function public.admin_grant_plan(
  target uuid, p_plan uuid, p_days int default null,
  p_amount numeric default null, p_currency text default null,
  p_method text default null, p_reference text default null, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  pl public.plans; pr public.profiles; start_at timestamptz; new_until timestamptz;
begin
  perform public._assert_admin_over(target, true);
  select * into pl from public.plans where id = p_plan;
  if not found then raise exception 'Plan not found'; end if;
  if not pl.active then raise exception 'This plan is switched off'; end if;
  select * into pr from public.profiles where id = target;

  start_at := greatest(coalesce(pr.plan_until, now()), now());
  if pl.billing = 'lifetime' and p_days is null then
    new_until := '2100-01-01'::timestamptz;
  else
    if coalesce(p_days, pl.duration_days) is null then raise exception 'This plan needs a number of days'; end if;
    new_until := start_at + make_interval(days => coalesce(p_days, pl.duration_days));
  end if;

  update public.profiles set plan_id = pl.id, plan_until = new_until where id = target;

  if p_amount is not null then
    insert into public.payments (user_id, user_email, plan_id, plan_name, amount, currency, method, reference, note, period_start, period_end, created_by)
    values (target, pr.email, pl.id, pl.name, p_amount, coalesce(p_currency, pl.currency), p_method, p_reference, p_note, start_at, new_until, auth.uid());
  end if;
  perform public._log('admin_grant_plan', jsonb_build_object('target', pr.email, 'plan', pl.name, 'until', new_until, 'amount', p_amount));
  return jsonb_build_object('ok', true, 'plan_until', new_until);
end $$;

-- Downgrade to Free now: removes the subscription and ends any remaining trial.
create or replace function public.admin_set_free(target uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  perform public._assert_admin_over(target, true);
  update public.profiles set plan_id = null, plan_until = null, trial_ends_at = now() - interval '1 second'
   where id = target returning email into em;
  perform public._log('admin_set_free', jsonb_build_object('target', em));
  return jsonb_build_object('ok', true);
end $$;

-- Cancel the subscription only (trial untouched).
create or replace function public.admin_cancel_plan(target uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  perform public._assert_admin_over(target, true);
  update public.profiles set plan_id = null, plan_until = null where id = target returning email into em;
  perform public._log('admin_cancel_plan', jsonb_build_object('target', em));
  return jsonb_build_object('ok', true);
end $$;

-- Extend (positive) or shorten (negative) the free trial.
create or replace function public.admin_extend_trial(target uuid, p_days int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cur timestamptz; nxt timestamptz; em text;
begin
  perform public._assert_admin_over(target, true);
  select trial_ends_at, email into cur, em from public.profiles where id = target;
  nxt := case when p_days >= 0 then greatest(cur, now()) + make_interval(days => p_days)
              else cur + make_interval(days => p_days) end;
  update public.profiles set trial_ends_at = nxt where id = target;
  perform public._log('admin_extend_trial', jsonb_build_object('target', em, 'days', p_days, 'ends', nxt));
  return jsonb_build_object('ok', true, 'trial_ends_at', nxt);
end $$;

create or replace function public.admin_cancel_trial(target uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  perform public._assert_admin_over(target, true);
  update public.profiles set trial_ends_at = now() - interval '1 second' where id = target returning email into em;
  perform public._log('admin_cancel_trial', jsonb_build_object('target', em));
  return jsonb_build_object('ok', true);
end $$;

-- Individual limits for one account. {} clears them. -1 = unlimited.
create or replace function public.admin_set_limits(target uuid, p_limits jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; clean jsonb := '{}'::jsonb; em text;
begin
  perform public._assert_admin_over(target, true);
  for k in select jsonb_object_keys(coalesce(p_limits, '{}'::jsonb)) loop
    if k = 'premium_themes' then
      if jsonb_typeof(p_limits->k) <> 'boolean' then raise exception 'premium_themes must be true or false'; end if;
      clean := clean || jsonb_build_object(k, p_limits->k);
    elsif k in ('max_tournaments','max_teams','max_players','max_custom_themes','exports_per_month','uploads_per_month') then
      if jsonb_typeof(p_limits->k) <> 'number' then raise exception '% must be a number', k; end if;
      clean := clean || jsonb_build_object(k, greatest(-1, floor((p_limits->>k)::numeric)::int));
    else
      raise exception 'Unknown limit: %', k;
    end if;
  end loop;
  update public.profiles set limit_overrides = clean where id = target returning email into em;
  perform public._log('admin_set_limits', jsonb_build_object('target', em, 'limits', clean));
  return jsonb_build_object('ok', true, 'limits', clean);
end $$;

-- action: suspend | activate | ban | unban
create or replace function public.admin_set_status(target uuid, p_action text, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  perform public._assert_admin_over(target, false);
  if p_action = 'suspend' then
    update public.profiles set status = 'suspended' where id = target returning email into em;
  elsif p_action = 'activate' then
    update public.profiles set status = 'active' where id = target returning email into em;
  elsif p_action = 'ban' then
    update public.profiles set status = 'suspended', banned = true, ban_reason = nullif(trim(p_reason), '') where id = target returning email into em;
  elsif p_action = 'unban' then
    update public.profiles set status = 'active', banned = false, ban_reason = null where id = target returning email into em;
  else
    raise exception 'Unknown action';
  end if;
  perform public._log('admin_' || p_action, jsonb_build_object('target', em, 'reason', p_reason));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_set_role(target uuid, p_role public.app_role) returns jsonb
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.is_super_admin() then
    raise exception 'Only a super admin can change roles';
  end if;
  perform public._assert_admin_over(target, false);
  update public.profiles set role = p_role where id = target returning email into em;
  perform public._log('admin_set_role', jsonb_build_object('target', em, 'role', p_role));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_set_note(target uuid, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin_over(target, true);
  if nullif(trim(p_note), '') is null then
    delete from public.admin_notes where user_id = target;
  else
    insert into public.admin_notes (user_id, note) values (target, trim(p_note))
    on conflict (user_id) do update set note = excluded.note, updated_at = now();
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ───────── Admin reports ─────────
create or replace function public.admin_users() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
      select p.id, p.email, p.display_name, p.role, p.status, p.banned, p.ban_reason, p.created_at, p.last_seen_at,
             p.trial_ends_at, p.plan_until, p.plan_id, pl.name as plan_name, p.limit_overrides,
             (select n.note from public.admin_notes n where n.user_id = p.id) as admin_note,
             public._entitlement(p.id)->>'state' as state,
             public._entitlement(p.id)->'limits'  as limits,
             coalesce((select f.uses from public.feature_usage f where f.user_id = p.id and f.feature = 'export' and f.period = to_char(now(), 'YYYY-MM')), 0) as exports_month,
             coalesce((select f.uses from public.feature_usage f where f.user_id = p.id and f.feature = 'upload' and f.period = to_char(now(), 'YYYY-MM')), 0) as uploads_month,
             public._data_stats(u.data) as stats,
             (select coalesce(sum(amount), 0) from public.payments y where y.user_id = p.id and y.status = 'paid') as paid_total
        from public.profiles p
        left join public.plans pl on pl.id = p.plan_id
        left join public.user_data u on u.user_id = p.id
    ) x
  ), '[]'::jsonb);
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select jsonb_build_object(
    'users',         count(*),
    'new_7d',        count(*) filter (where created_at > now() - interval '7 days'),
    'new_30d',       count(*) filter (where created_at > now() - interval '30 days'),
    'active_7d',     count(*) filter (where last_seen_at > now() - interval '7 days'),
    'trial',         count(*) filter (where role = 'user' and not coalesce(plan_until > now(), false) and trial_ends_at > now()),
    'trial_ending',  count(*) filter (where role = 'user' and not coalesce(plan_until > now(), false) and trial_ends_at > now() and trial_ends_at < now() + interval '3 days'),
    'pro',           count(*) filter (where role = 'user' and plan_until > now()),
    'free',          count(*) filter (where role = 'user' and not coalesce(plan_until > now(), false) and trial_ends_at <= now()),
    'suspended',     count(*) filter (where status = 'suspended' and not banned),
    'banned',        count(*) filter (where banned)
  ) into r from public.profiles;
  return r || jsonb_build_object(
    'exports_month', coalesce((select sum(uses) from public.feature_usage where feature = 'export' and period = to_char(now(), 'YYYY-MM')), 0),
    'uploads_month', coalesce((select sum(uses) from public.feature_usage where feature = 'upload' and period = to_char(now(), 'YYYY-MM')), 0),
    'revenue', coalesce((select jsonb_agg(jsonb_build_object('currency', currency, 'total', total, 'last_30d', last30))
                           from (select currency, sum(amount) as total,
                                        sum(amount) filter (where created_at > now() - interval '30 days') as last30
                                   from public.payments where status = 'paid' group by currency) q), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_activity(p_user uuid default null, p_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x)) from (
      select l.id, l.action, l.details, l.created_at, l.user_id, p.email
        from public.activity_logs l left join public.profiles p on p.id = l.user_id
       where p_user is null or l.user_id = p_user
       order by l.created_at desc limit least(greatest(coalesce(p_limit, 100), 1), 500)
    ) x), '[]'::jsonb);
end $$;

grant execute on function public.my_entitlement()                                   to authenticated;
grant execute on function public.consume_feature(text)                              to authenticated;
grant execute on function public.admin_grant_plan(uuid, uuid, int, numeric, text, text, text, text) to authenticated;
grant execute on function public.admin_set_free(uuid)                               to authenticated;
grant execute on function public.admin_cancel_plan(uuid)                            to authenticated;
grant execute on function public.admin_extend_trial(uuid, int)                      to authenticated;
grant execute on function public.admin_cancel_trial(uuid)                           to authenticated;
grant execute on function public.admin_set_limits(uuid, jsonb)                      to authenticated;
grant execute on function public.admin_set_status(uuid, text, text)                 to authenticated;
grant execute on function public.admin_set_role(uuid, public.app_role)              to authenticated;
grant execute on function public.admin_set_note(uuid, text)                         to authenticated;
grant execute on function public.admin_users()                                      to authenticated;
grant execute on function public.admin_stats()                                      to authenticated;
grant execute on function public.admin_activity(uuid, int)                          to authenticated;
