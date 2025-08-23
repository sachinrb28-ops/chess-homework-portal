# Chess Homework Portal — Starter (Option C)

A minimal, production-ready starter for a **Lichess-linked homework portal** built with:
- **Next.js (App Router, TypeScript)**
- **Prisma + SQLite** (swap to Postgres for production)
- **TailwindCSS**
- **API routes** for Assignments and Lichess activity
- **Role scaffolding:** STUDENT, PARENT, COACH (simple, no auth provider yet — add NextAuth/Supabase later)
- **Cron-friendly endpoint** for nightly pulls (use Vercel Cron)

> This is a scaffold so you can iterate fast. Auth is intentionally simple (demo-only). See **Auth notes** below to plug in real auth when ready.

---

## Quick Start

```bash
# 1) Extract the zip
unzip chess-homework-portal.zip
cd chess-homework-portal

# 2) Install deps
npm install

# 3) Copy env
cp .env.example .env

# 4) Generate prisma client & migrate
npx prisma generate
npx prisma migrate dev --name init

# 5) Seed (optional)
npm run seed

# 6) Run
npm run dev
```

Open http://localhost:3000

---

## Environment

Copy `.env.example` to `.env` and edit as needed.

- `DATABASE_URL` — defaults to SQLite file in `prisma/dev.db`
- `LICHESS_TOKEN` — optional for higher API rate limits (create from lichess account)
- `NEXT_PUBLIC_PORTAL_NAME` — used in UI
- `ADMIN_SECRET` — simple admin key to access demo coach utilities

---

## Features in this starter

- **Dashboard pages** for Student, Parent, Coach (role chosen at login for now)
- **Create Assignments** (coach) and **Assign to Students**
- **Mark Done / Verify** flow with scoring
- **Badges** & **Leaderboard** (basic scaffolding)
- **Lichess activity pull** endpoint hitting `https://lichess.org/api/games/user/:username` (NDJSON)
- **Cron-ready route** `GET /api/lichess/sync?secret=...` that loops students and saves activity summaries

> Note: For puzzle ratings you typically need the user's puzzle profile; we keep activity to **recent games** as a reliable public signal.

---

## Deploy

- **Vercel**: push repo and set env vars
- **Vercel Cron**: schedule `GET https://yourapp.vercel.app/api/lichess/sync?secret=ADMIN_SECRET` nightly

---

## Auth notes (plug-in later)

- Add **NextAuth** with Email OTP or **Supabase Auth** for robust roles and parental accounts.
- Replace the demo `/login` with production auth; map users to the `User` table.

---

## Tech decisions

- **SQLite** by default for local; switch `DATABASE_URL` to Postgres for prod.
- **Tailwind + shadcn/ui** ready (minimal usage in starter to keep it light).
- Uses **server actions** and **route handlers** in `app/api/*` for clean API.

---

## File Map

```
app/
  layout.tsx
  page.tsx (role selector)
  dashboard/
    page.tsx (role-aware dashboard)
  assignments/
    page.tsx (coach create & list)
  api/
    assignments/route.ts
    assigned/route.ts
    lichess/games/route.ts
    lichess/sync/route.ts
components/
  Nav.tsx
  StatCard.tsx
lib/
  prisma.ts
  lichess.ts
prisma/
  schema.prisma
  seed.ts
tailwind.config.ts
postcss.config.mjs
next.config.mjs
package.json
tsconfig.json
```

---

## Safety & Privacy

- Only fetch **public Lichess game data** by username.
- Do not store tokens unless you use OAuth — keep `LICHESS_TOKEN` server-side.
- Get parental consent before tracking.

---

Happy coaching!
