# MessMate Menu

A date-aware hostel mess management website with shared menu data, protected kitchen operations, measured recipe scaling, and Malayalam recipe support.


## Project structure

```text
client/
  src/pages/          Public Today/Week/Dish pages and protected kitchen pages
  src/components/     Reusable UI and shadcn components
  src/lib/            Frontend utilities, recipe data, and tRPC client
  public/             Small public configuration files only
server/
  _core/              Express, Vite, OAuth, tRPC, and server infrastructure
  db.ts               Drizzle database queries and upserts
  routers.ts          Public menu and protected kitchen procedures
  kitchenAuth.ts      Server-side credential and session handling
  date.ts             Asia/Kolkata business-date helpers
  seed.ts             Idempotent menu and recipe seed
drizzle/              Database schema, relations, and generated migration
shared/                Shared types and constants
```

## What this package contains

MessMate is a React, TypeScript, Vite, Express, tRPC, Drizzle ORM, and MySQL/TiDB hostel menu application. The public experience shows the menu for the current date and weekly plan. The protected kitchen experience lets staff edit dated menus, maintain recipes, calculate ingredient quantities by student count, and use Malayalam recipe labels where translations are available.

The source archive intentionally excludes `node_modules/`, `dist/`, runtime logs, `.git/`, and `confidention.txt`. The credential note must not be distributed or deployed publicly. Configure kitchen credentials only through server-side environment variables.

## Requirements

- Node.js 20 or newer
- pnpm 10 or newer
- MySQL or TiDB database
- A server-side `JWT_SECRET`
- Server-side kitchen credentials

## Installation

```bash
unzip MessMate-source-code.zip
cd messmate-menu
pnpm install
```

## Environment variables

Set these in the server environment. Do not place real values in frontend code, `client/`, `shared/`, or a committed `.env` file.

```bash
export DATABASE_URL='mysql://USER:PASSWORD@HOST:3306/DATABASE'
export JWT_SECRET='use-a-long-random-secret-at-least-32-characters'
export KITCHEN_USERNAME='your-kitchen-username'
export KITCHEN_PASSWORD='your-kitchen-password'
```

When running in Manus WebDev, `DATABASE_URL` and `JWT_SECRET` are normally provided by the project environment. `KITCHEN_USERNAME` and `KITCHEN_PASSWORD` should be stored as protected server environment values. The browser never receives either credential.

The Manus OAuth variables are optional for the custom kitchen login flow, but the scaffold can use them when enabled:

```bash
export VITE_APP_ID='...'
export OAUTH_SERVER_URL='...'
export VITE_OAUTH_PORTAL_URL='...'
export OWNER_OPEN_ID='...'
export OWNER_NAME='...'
```

## Database setup

The repository includes the generated migration at `drizzle/0000_majestic_marrow.sql` and the schema at `drizzle/schema.ts`.

For a new database, configure `DATABASE_URL` and run:

```bash
pnpm drizzle-kit migrate
pnpm tsx server/seed.ts
```

The seed is idempotent. Running it again updates or reuses the same dated plans, dishes, and recipes instead of intentionally creating duplicate business records.

The application stores business menu dates as `YYYY-MM-DD` and calculates the current date using `Asia/Kolkata` on the server. The seed currently covers two weekly ranges:

- 2026-10-18 through 2026-10-24
- 2026-11-29 through 2026-12-05

## Run locally

```bash
pnpm dev
```

The development server uses the full-stack entry point and serves the Vite frontend and tRPC API together.

## Validation commands

```bash
pnpm check       # TypeScript, no emit
pnpm test        # Vitest suite
pnpm build       # Vite frontend plus production server bundle
```

Expected verified results for this package:

- TypeScript check: passed with no errors
- Automated tests: 6 passed across 3 test files
- Production build: passed
- Live preview: public Today page, weekly menu, invalid login, valid login, protected recipe flow, Malayalam toggle, settings load, and logout gate were verified

## Main source files

- `client/src/App.tsx` — public and protected routes, including the server-verified kitchen gate
- `client/src/pages/Home.tsx` — current-date public menu
- `client/src/pages/WeekMenu.tsx` — date-aware weekly menu
- `client/src/pages/Login.tsx` — student guest and kitchen login interface
- `client/src/pages/KitchenStaff.tsx` — protected staff menu
- `client/src/pages/StaffSettings.tsx` — shared dated menu and recipe editor
- `client/src/pages/RecipeBook.tsx` — database-backed recipe list
- `client/src/pages/RecipePage.tsx` — scaled ingredient calculator and Malayalam toggle
- `server/routers.ts` — public menu procedures, kitchen login, session gate, and protected mutations
- `server/kitchenAuth.ts` — server-only credential verification and signed HTTP-only session handling
- `server/db.ts` — Drizzle menu, dish, recipe, and upsert helpers
- `server/date.ts` — India-time date and Sunday-to-Saturday week helpers
- `server/seed.ts` — idempotent menu and recipe seed
- `drizzle/schema.ts` — normalized database tables
- `drizzle/0000_majestic_marrow.sql` — generated database migration

## Security behavior

Kitchen credentials are compared on the server with timing-safe comparison. Successful login creates an HTTP-only signed cookie with an eight-hour expiry. Protected kitchen procedures verify that session on every request. Failed attempts are rate-limited in memory. Logout clears the kitchen session cookie.

For production deployments, use HTTPS, a strong random `JWT_SECRET`, a managed database, a secret manager for kitchen credentials, persistent rate limiting if multiple server instances are used, and rotation of credentials if the old demo values were ever exposed.

## Quantitative project results

| Measure | Result |
|---|---:|
| Normalized database tables | 8, including users, menu plans, meals, dishes, meal-dish links, recipes, recipe ingredients, and recipe steps |
| Seeded dated menu plans | 14 |
| Seeded dish recipes | 55 |
| Seeded weekly ranges | 2 |
| Supported meals per dated plan | 4: breakfast, lunch, evening tea, dinner |
| Kitchen session lifetime | 8 hours |
| Automated test files | 3 |
| Automated tests passed | 6 |
| TypeScript errors after final validation | 0 |
| Production build status | Passed |
| Date timezone | Asia/Kolkata |
| Menu date key format | `YYYY-MM-DD` |

## Important credential note

The original project contained `confidention.txt` with demo credentials. It is deliberately not included in the source archive. Replace any previously shared credentials before production use and keep all credentials in protected server configuration only.
