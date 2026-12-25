# Managing the website

Day-to-day account control (trials, Pro, limits, suspend) is in the app: account button → **Admin panel**. Everything else is managed from two places.

## 1. Supabase dashboard (your database)

- **Authentication → Users:** see everyone who signed up, delete accounts, send password resets.
- **Table Editor:** view and edit `profiles` (users), `user_data` (saved work), `site_settings` and `activity_logs`.
- **SQL Editor:** run quick admin actions. Ready-to-run versions are in `supabase/admin-snippets.sql`.
  - Suspend a user: `update profiles set status='suspended' where email='x@y.com';`
  - Make an admin: `update profiles set role='admin' where email='x@y.com';`
  - Turn on maintenance mode: `update site_settings set value='{"enabled":true,"message":"Back soon."}' where key='maintenance';`

## In the app: Admin panel

Account button → **Admin panel**. Nothing here needs code changes.

- **Users:** open a user to upgrade/renew/cancel a subscription, downgrade to Free, extend or cancel the trial, set individual limits (blank = plan default, -1 = unlimited, 0 = none), suspend, ban, change role (super admin only), add a private note, and see their activity.
- **Plans:** create monthly, yearly, lifetime or custom plans, set the price, buy link and what each includes. Switch a plan off to stop it being given, or hide it for custom deals.
- **Themes:** add, edit, hide or delete official poster themes for all users, no redeploy. Mark one Premium to lock it on plans without premium themes.
- **Payments:** history of recorded payments; mark one refunded or failed.
- **Settings:** trial length, Free plan limits, which themes are free, maintenance mode.

## 2. Your hosting (Netlify, Vercel or Cloudflare Pages)

Run `npm run build` and upload the `dist/` folder, or connect your code repository so the site redeploys on every change.

## Notes

- Roles, suspension and maintenance mode are enforced in the database, so these changes take effect for users on their next page load.
- Deleting a user in Authentication also deletes their profile and saved work.
- Check your Supabase plan for automatic backups. Free plans may not include them.
