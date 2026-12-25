-- Quick admin actions. Paste one at a time into Supabase → SQL Editor and change the email.

-- Suspend a user
update public.profiles set status = 'suspended' where email = 'x@y.com';

-- Re-activate a user
update public.profiles set status = 'active' where email = 'x@y.com';

-- Make an admin
update public.profiles set role = 'admin' where email = 'x@y.com';

-- Make a super admin (can change roles)
update public.profiles set role = 'super_admin' where email = 'x@y.com';

-- Back to a normal user
update public.profiles set role = 'user' where email = 'x@y.com';

-- Turn maintenance mode ON (only admins can still use the site)
update public.site_settings
set value = '{"enabled": true, "message": "Back soon."}', updated_at = now()
where key = 'maintenance';

-- Turn maintenance mode OFF
update public.site_settings
set value = '{"enabled": false, "message": ""}', updated_at = now()
where key = 'maintenance';

-- ───────── Plans & subscriptions ─────────
-- Day-to-day, use the in-app Admin panel. These are only for emergencies.
-- Lifetime Pro for one account
update public.profiles set plan_until = '2100-01-01' where email = 'x@y.com';
-- Remove a subscription
update public.profiles set plan_id = null, plan_until = null where email = 'x@y.com';
-- Extend the trial 7 days from today
update public.profiles set trial_ends_at = now() + interval '7 days' where email = 'x@y.com';
-- Ban / unban
update public.profiles set status = 'suspended', banned = true, ban_reason = 'Abuse' where email = 'x@y.com';
update public.profiles set status = 'active', banned = false, ban_reason = null where email = 'x@y.com';
