# Point Table Pro (React + Vite + Supabase)

## Setup
1. Create a free project at supabase.com.
2. Supabase → SQL Editor → paste and run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_plans.sql`.
3. Supabase → Project Settings → API: copy the Project URL and the anon public key.
4. `cp .env.example .env` and fill in both values.
5. `npm install`, then `npm run dev`. `npm run build` creates `dist/` for any static host.
6. Sign up in the app, then in the SQL Editor run:
   `update public.profiles set role = 'super_admin' where email = 'you@example.com';`

Supabase → Authentication → URL Configuration: add your site URL (needed for email confirmation and password-reset links).

## How it works
- Everyone can browse the home page and theme previews. Signing in is required to use anything: clicking a theme, the editor, dashboard, save or export opens the sign-in prompt (`src/auth/guestGuard.js`). Each user's tournaments, themes and settings are stored in `user_data` (one row per user, protected by Row Level Security).
- `src/lib/sync.js` mirrors the editor's localStorage keys (`ptm*`) to that row. Local data from before accounts existed is adopted by the first account that signs in; if that account already has data, the local copy is kept in `pt_prelogin_backup`.
- Roles (`user`, `admin`, `super_admin`), suspension, maintenance mode and the activity log are enforced in the database, not just the UI.
- The service worker no longer caches cross-origin (API) requests.

## Free trial, subscriptions and limits
Run `001_init.sql`, `002_plans.sql`, `003_subscriptions.sql`, then `004_site_themes.sql` (in that order).

- **Trial:** every new account gets all features for 7 days (length: Admin panel → Settings). The account menu shows a live countdown.
- **Free plan:** when the trial ends the account becomes Free automatically. Saved work is never deleted: over a limit, users can still open, edit and delete, just not add more. Premium themes are locked.
- **Subscriptions:** plans (monthly, yearly, lifetime, custom) are created and edited in Admin panel → Plans: name, price, currency, length, buy link, and what each plan includes.
- **Limits** (tournaments, teams, players, custom themes, exports/month, uploads/month, premium themes) can be set for the Free plan, for each plan, and for any single user.
- **Admin panel** (account button → Admin panel): Overview (stats, revenue), Users (search, suspend, activate, ban, extend/cancel trial, upgrade/downgrade, individual limits, notes, activity), Plans, Payments, Activity, Settings (trial length, Free limits, maintenance).
- **Security:** every admin action is a database function that checks the caller's role; the Admin panel screen is only a front end. Users cannot edit their own plan, limits, ban status or role. Admin notes live in a table users cannot read.
- **Enforcement:** tournaments, teams, players and custom themes are enforced by a database trigger on saved data; exports and uploads are counted by `consume_feature`; the theme lock and the friendly upgrade prompts live in `src/plan/planGuard.js`.
- **Payments:** the Buy button opens the plan's payment link. Activation is manual for now: after the customer pays, open Users → Subscription → Upgrade to plan (tick “Record payment”). To activate automatically, a payment-provider webhook (a Supabase Edge Function using the service key) can call the same `admin_grant_plan` function.

## Managing the site
See `ADMIN-GUIDE.md` (Supabase dashboard and hosting) and `supabase/admin-snippets.sql` (ready-to-run admin actions).

## Games and new UI (phase 4)
- **Game picker** (top of the editor): Free Fire, PUBG Mobile / BGMI, Call of Duty Mobile, Valorant, Other. "Apply game defaults" sets placement points, kill points, columns and a matching theme. Your teams and texts stay. The starter scoring values are common defaults: edit them to match your organiser's rules (`src/legacy/games.js`, `GAMES`).
- **New posters:** Free Fire Booyah (dark) and Sunset (light), CODM Tactical HUD, Valorant Edge, plus two for any game: Winners podium and Top fragger card. Logos are neutral badges, not official game logos: upload your own logo or event logo in the editor.
- **Add another game:** add an entry to `GAMES` in `src/legacy/games.js`, add its colours to `PRESETS`, and (optionally) a skin in `src/games.css`. The table posters share one renderer, so a new game is mostly a new CSS skin.
- **UI layer:** `src/modern.css` (tokens, cards, editor, nav, gallery, focus rings, reduced motion) and `src/legacy/modern.js` (collapsible editor sections, gallery game filter). The whole interface takes the accent colour of the selected game.

## Home, navigation and new tournaments (phase 5)
- **New tournament = pick a game first.** Every entry point (hero button, header "New tournament", the raised "+" in the mobile bar, the N shortcut, the "Start with your game" tiles, and "Use this theme" in the theme viewer) opens one dialog (`src/legacy/newtour.js`): choose a game (name + icon), then name the tournament. The game's scoring, columns and matching poster theme are applied on create. Tapping a theme that belongs to one game pre-selects that game.
- **Game icons** are the logos stored in `ICONS` in `games.js` (Free Fire, PUBG Mobile, CODM, Valorant); "Other game" uses a generated badge. `GX.logo(id)` returns the icon. To add a game, add it to `GAMES` (with `genre`) and it appears in the dialog and on the home page automatically.
- **Navigation:** desktop header = logo, Home / Dashboard / Poster editor tabs, current tournament (with its game icon), Save, undo/redo/tools, theme toggle and a primary "New tournament" button. Below 820px the tabs become a bottom bar: Home, Dashboard, **New**, Poster, Export. Styles: `src/shell.css`.
- **Home:** hero with New / Continue / demo, game tiles, "Your tournaments" (cards show the game), theme gallery, 3-step guide.
- The plan limit check for new tournaments now runs on the dialog's Create button (`#ntCreate`, `planGuard.js`).
- **Free Fire: Grand Finals (standings)** theme (`ff_gf`): sunburst poster with event emblem, outlined heading, ribbon, and per-team rank (crown + 1ST/2ND…), movement arrow, country flag, logo, Booyah / Elims / Placement / Total. Movement is worked out from match results (needs 2+ matches entered); flags use the flag button on each team row. Colours follow the editor's colour fields (Header = ribbon and Total chip, Total column = Total cells, Rows, Rank box).
- **Free Fire: World Series (purple)** theme (`ff_ws`): purple poster, organiser logo top-left (Logo field, or the Brand text if empty) and event emblem top-right (Second logo field, or the Free Fire icon), white heading + big yellow last word, sub line, white table card with yellow rank tabs (Rank, Teams, Game, Booyah, Placement pts, Elims, Total pts) and a footer note ("Footer note" field). Colours: Header = yellow accent, Background = purple, Rows = table rows, Rank box = table header bar, Total column = Total cells.

## Official themes: add and update without code (phase 9)
- Run `supabase/migrations/004_site_themes.sql` once.
- **Admin panel → Themes:** create a theme (HTML + CSS, same format as the editor's custom HTML theme), or import a `.ptm-theme.json` file. Tick **Live** to publish, **Premium** to lock it for plans without premium themes. Edit it later to ship an update; use Hide for a draft.
- Published themes show for everyone under **Official themes** in the theme list. The editor refetches them on load and when the tab regains focus (after 1+ minute), and keeps a cached copy for offline use (`pt_site_themes`, not synced to accounts).
- Only a super admin can save theme JavaScript (enforced in the database); HTML/CSS-only themes can be saved by any admin.
- Official themes also appear in the **home page theme gallery** and the theme viewer, and the previews refresh when an admin edits a theme.
