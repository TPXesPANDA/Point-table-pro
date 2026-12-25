# Point Table Pro (React + Vite)

Runs entirely in the browser: no accounts, server or `.env`. Work is saved in this browser's localStorage, so use **Save backup** to keep a copy.

`npm install`, then `npm run dev`. `npm run build` creates `dist/` for any static host.

## Backend (turned off for now)
Login, cloud sync, plans, limits, admin panel and official site themes are parked in `backend-disabled/`.
To restore: move `backend-disabled/src/{auth,plan,admin,lib}` into `src/`, copy back `App.jsx`, `Editor.jsx`, `package.json` and `package-lock.json` (redo any later edits to them), move `supabase/` and `.env.example` to the project root, then run `npm install`.
