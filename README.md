# PressCoPR

A press release distribution platform. Customers buy publication packages, send
us their release, and track it through editorial review to publication. Article
distribution to outlets is a manual process run by the team — the platform
manages everything around it: ordering, payment, submission, review, status
tracking, and reporting.

---

## Quick start (Windows)

Double-click **`start-dev.bat`**.

It checks prerequisites, installs dependencies on first run, starts the dev
server, opens an ngrok tunnel, and prints the public URL. **`stop-dev.bat`**
shuts both down.

You will need `.env.local` first — see [Environment](#environment) below.

## Quick start (any platform)

```bash
npm install
cp .env.local.example .env.local   # then fill in real values
npm run dev
```

Open <http://localhost:3000>.

---

## Environment

Copy `.env.local.example` to `.env.local` and fill it in. The minimum needed to
boot:

| Variable | Needed for |
|---|---|
| `DATABASE_URL` | Neon Postgres. Must be a Neon host — the app uses their HTTP driver |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Sign-in |
| `CLERK_SECRET_KEY` | Sign-in |

Optional, and degrade gracefully when absent:

| Variable | Effect when missing |
|---|---|
| `PAYSTACK_SECRET_KEY` | Card payment disabled; bank transfer still works |
| `RESEND_API_KEY` | Emails render to the console and `.emails/` instead of sending |
| `R2_*` (five vars) | File uploads switch off with a notice. All five are needed together |

Then push the schema and seed the catalogue:

```bash
npm run db:push
npm run db:seed
```

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run dev:tunnel` | Development server with a long HTTP keep-alive, for use behind ngrok |
| `npm run build` | Production build |
| `npm run start:tunnel` | Production server with the same keep-alive setting |
| `npm run lint` | ESLint |
| `npm run db:push` | Apply the Drizzle schema to the database |
| `npm run db:seed` | Seed categories, media outlets, and packages |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:orders` | Inspect orders from the terminal |
| `npm run db:audit` | Read the audit log |
| `npm run db:sync-users` | Set a user's role (dev convenience) |
| `npm run db:seed-orders` | Create sample orders across the workflow |
| `npm run db:mark-paid` | Simulate a confirmed payment (dev only) |

---

## Stack

Next.js 16 (App Router) · TypeScript · Drizzle ORM on Neon Postgres · Clerk ·
Tailwind v4 · Zod · Resend · Paystack

## Architecture notes

- **Server-first.** React Server Components by default; client components only
  where interaction demands it.
- **Typed DAL.** All data access goes through `src/lib/dal/*`, with per-request
  cached actor resolution. Components never query the database directly.
- **Record scoping.** Customers see only their own orders, editors only their
  assignments, admins everything — enforced in the DAL, not the UI.
- **Server-enforced workflow.** Legal status transitions live in
  `src/lib/workflow/transitions.ts`. The UI reads the same table it is checked
  against, so the two cannot drift.
- **Package snapshots.** Orders freeze the package at purchase, so editing or
  archiving a package never rewrites purchase history.
- **Audit logging.** Staff actions write to `audit_logs` atomically with the
  change they describe.

Neon's HTTP driver has no interactive transactions, so atomic writes use
`db.batch()`, which maps to Neon's atomic transaction endpoint.

---

## Roles

| Role | Can |
|---|---|
| `customer` | Order, submit materials, track progress, message the team |
| `editor` | Work orders assigned to them: review, approve, request revisions |
| `super_admin` | Everything — assignment, payments, distribution, packages, staff |

New sign-ins are provisioned as `customer` automatically. Promote from
**Admin → Staff**.

---

## Before it goes live

Everything below is a value the business supplies, not work outstanding in the
code. Each one is entered once and the feature it belongs to starts working.

- **Payment credentials** — Paystack or Flutterwave keys, or bank account
  details for manual transfers. Entered in **Admin → Settings**, never in
  environment variables, so they can be changed without a redeploy.
- **A sending domain** — with `RESEND_API_KEY` set, order emails send. Without
  it they are written to `.emails/` and the server log.
- **A custom domain on the R2 bucket** — Cloudflare rate-limits the `r2.dev`
  URL and does not support it for production traffic. Change `R2_PUBLIC_URL`
  once the domain is attached; existing files keep working, since only the host
  in front of them changes.
- **Verified outlets** — mark them under **Admin → Media Platforms** to show
  the verified badge on package pages.
