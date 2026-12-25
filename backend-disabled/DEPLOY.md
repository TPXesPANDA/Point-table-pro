# Hosting Point Table Pro (Supabase cloud + static site)

The backend is Supabase (database, login, admin rules). The website is static files, so it can be hosted free on Cloudflare Pages, Netlify or Vercel.

## 1. Create the backend (Supabase)
1. Sign up at supabase.com, then **New project**. Save the database password. Pick the region closest to your users.
2. Open **SQL Editor → New query**. Paste and run each file from `supabase/migrations/`, **one at a time, in this order**:
   `001_init.sql` → `002_plans.sql` → `003_subscriptions.sql` → `004_site_themes.sql`
   Each should finish with "Success". If one errors, fix it before running the next.
3. **Project Settings → API**: copy the **Project URL** and the **anon public** key.
   Never put the `service_role` key in the website or `.env`.

## 2. Build the website
```
cp .env.example .env        # fill in both values
npm install
npm run build               # creates the dist/ folder
```
`.env` holds:
```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```
Values are baked in at build time: if you change them, build and upload again.

## 3. Host the dist/ folder (pick one)
**Cloudflare Pages / Netlify (easiest):** create a site, choose "Upload" (drag the `dist` folder), or connect your Git repo with
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

**Vercel:** import the repo; framework "Vite"; add the same two environment variables.

You get a URL like `https://your-site.pages.dev`. Add a custom domain in the host's Domains settings (HTTPS is automatic).

## 4. Tell Supabase your website address
**Authentication → URL Configuration**
- Site URL: your live address (for example `https://pointtable.example.com`)
- Redirect URLs: add the same address, plus `http://localhost:5173` for local testing

Without this, confirmation and password-reset emails point to the wrong place.

## 5. Make yourself admin
1. Open your live site and sign up.
2. In Supabase **SQL Editor** run (use your email):
   `update public.profiles set role = 'super_admin' where email = 'you@example.com';`
3. Reload. Account button → **Admin panel**. Add plans (Plans tab), set trial and free limits (Settings), add themes (Themes).

## 6. Before real customers
- **Email sending:** Supabase's built-in email is rate-limited (a few per hour). Under **Authentication → SMTP Settings** connect a provider (Resend, Brevo, SendGrid, Gmail SMTP) so sign-up emails reach everyone.
- **Email confirmation:** keep **Confirm email** on (Authentication → Providers → Email) so fake sign-ups are limited.
- **Backups:** the free plan has no automatic downloadable backups. Upgrade to Pro for daily backups, or export tables from Table Editor regularly.
- **Free projects pause** after about a week with no activity. Open the dashboard and click Restore if that happens, or upgrade to avoid it.
- **Payments:** the Buy button opens each plan's payment link. After a customer pays, activate them in Admin panel → Users → Upgrade to plan.

## 7. Updating later
- **Themes, plans, limits, users:** Admin panel, no redeploy.
- **Code changes:** run `npm run build` and upload `dist` again (or push to Git if connected).
- **Database changes:** run the new migration file in the SQL Editor, then deploy the code that uses it.

## Quick fixes
- "Backend not configured": the two environment variables are missing in the host. Add them, then redeploy.
- Sign-up email links open the wrong address: fix Site URL (step 4).
- "Admins only" errors: your account isn't `admin` or `super_admin` yet (step 5).
- Admin Themes tab shows an error: `004_site_themes.sql` hasn't been run.
