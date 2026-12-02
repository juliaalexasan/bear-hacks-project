# Bear Hacks

A full-stack student community for finding hackathon teammates, sharing project ideas, showcasing builds, and tracking upcoming hackathons.

## Features

- **User profiles** with skills, bio, and GitHub username lookup
- **Hackathon team finder** with skill search and connect requests
- **Project idea board** with likes, comments, and bookmarks
- **Project showcase** with category filters and search
- **Hackathon calendar**
- **Auth** (sign up / log in) with session cookies

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- PostgreSQL in production via `DATABASE_URL`
- In-memory [PGlite](https://pglite.dev/) locally when `DATABASE_URL` is unset
- SQL migrations in `migrations/`

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

Local demo login (PGlite only): `alex@bearhacks.edu` / `password123`  
(Other local seeded users: `jordan@`, `sam@`, `casey@` + same password.)  
Hosted Postgres does **not** load demo accounts — sign up with a strong password (10+ chars, upper, lower, number, symbol).  
Hackathon calendar: signed-in users submit events with an official URL; admins approve them.
Duplicate official links are blocked. Organizers/admins can publish immediately.

Admin setup (hosted):
- `ADMIN_EMAILS`: reserved admin addresses (comma-separated). These cannot self-register openly.
- `ADMIN_INVITE_CODE`: required invite code (≥16 chars) to sign up as one of those reserved emails (role is stored in the database; email alone never grants admin). Short or empty invite codes fail closed.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Production | Postgres connection string (platform-managed on Cursor Apps) |
| `AUTH_SECRET` | Production (required, ≥32 chars) | JWT session signing secret |
| `ADMIN_EMAILS` | Optional | Reserved emails that need an invite to become admin |
| `ADMIN_INVITE_CODE` | Optional (≥16 chars when set) | Invite secret for reserved admin signup |
| `GITHUB_TOKEN` | Optional | Higher GitHub API rate limits for profile previews |

Do not commit secrets. Never prefix these with `NEXT_PUBLIC_`. Locally (non-production only) the app may run without `DATABASE_URL` using PGlite + `seed/demo.sql`. Production **requires** `DATABASE_URL` and will refuse the demo database fallback. Production also refuses a missing/short `AUTH_SECRET`.

## Deploy on Vercel

1. Push this repo and import it in Vercel.
2. Add a Postgres database (Vercel Postgres / Neon) and set `DATABASE_URL`.
3. Set `AUTH_SECRET` to a long random string.
4. Deploy. The `build` script runs migrations after `next build`.

```bash
npx vercel --prod
```

## Project map

- `src/app` — pages and API routes
- `src/components` — UI matching the Bear Hacks mockups
- `src/lib` — db, auth, data helpers
- `migrations` — schema only (applied on hosted Postgres)
- `seed/demo.sql` — local demo data only (not applied in production)
