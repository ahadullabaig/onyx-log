# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Onyx Log is a single-user tracker for one KTM Duke 250 Gen 3: fuel economy, a maintenance log with receipt uploads, an interval-based maintenance planner, and a static specs sheet. Units are km and currency is INR. Plain JavaScript (ESM) throughout, no TypeScript.

## Commands

```bash
npm run install-all            # root + server + client deps
npm run dev                    # nodemon API on :5000 + Vite on :5173 (proxies /api and /uploads to :5000)
npm run build && npm start     # production mode: Express serves the API and client/dist on :5000

cd server && npm test          # runs every test script in sequence
cd server && node test_planner.js   # run a single test file (each is a standalone node script using assert)
cd client && npm run lint      # oxlint
```

Deploy is `fly deploy` (two-stage Dockerfile, Fly volume mounted at `/data`). Env vars: `PORT` (5000), `DATA_DIR` (database.db, backups/, uploads/; defaults to `server/`, `/data` on Fly), `ACCESS_PASSWORD` (required on Fly or with `NODE_ENV=production`, where the server refuses to start without it; local development falls back to `onyx250` with a warning).

During `npm run dev` use :5173. If a stale `client/dist` exists, :5000 serves that old build. `server/database.db` is real personal data.

## Architecture

React SPA → JSON REST (`server/server.js`, every route in one file) → SQLite via `server/db.js` (promise wrappers `dbRun`/`dbGet`/`dbAll` over the native `sqlite3` driver) plus receipt files in `DATA_DIR/uploads`.

**Startup order matters.** `db.js` opens the database when it is imported, runs `initializeDatabase()` (schema plus migrations), and resolves the exported `dbReady`. `server.js` registers routes, then waits for `dbReady`, loads `session_secret` into memory, starts `scheduleBackups()`, and only then calls `listen`.

**Migrations** have no framework. They are idempotent steps inside `initializeDatabase()` that run on every boot, including against the live Fly database: `PRAGMA table_info` checks before `ALTER TABLE`. Factory planner tasks are reconciled **by task name** through `FACTORY_TASKS`, `FACTORY_TASK_UPGRADES` and `ADDED_FACTORY_TASKS`. Factory rows have `is_custom = 0` and cannot be deleted through the API.

**Derived data is computed on read by pure modules, never stored:**
- `fuelEconomy.js` produces per-entry km/L and the overall average. Tier 1 uses full-to-full segments, with partial-fill litres carried into the next full fill. Tier 2 falls back to a span estimate flagged `isEstimated`. Used by both `/api/fuel` and `/api/dashboard`.
- `planner.js` (`computePlannerTasks(tasks, currentOdo, now)`) produces due km/days, the Overdue / Due Soon / Unconfigured / Upcoming status, `consumedPercent` and sort order. `now` is injected so tests can pin the date.
- `planner.js` (`applyLinkedBaselines(tasks, links)`) runs first and derives each job's "last done", like the odometer: the later (by date, then odometer) of its stored baseline and its most recent linked service log. Deleting or editing a linked log therefore moves the baseline back on its own, and a job can't be set earlier than a linked service without changing that service.
- `entries.js` validates fuel and service request bodies for both POST and PUT.

Keep new business logic in modules like these, with tests, rather than inline in route handlers.

**Service log ↔ planner links** (`serviceLinks.js`): `maintenance_log_tasks(log_id, task_id)` records which planner jobs a service log ticks off. `POST`/`PUT /api/maintenance` take `taskIds` (omitted leaves links alone, an array replaces them, an unknown id is a 400), and `GET /api/maintenance` returns `taskIds` on each log. `GET /api/planner` returns the effective `last_done_*` plus the stored `manualLastDoneDate`/`manualLastDoneOdometer`, `baselineSource` ('log' | 'manual' | null) and `baselineLogId`. The planner edit form must round-trip the stored values, never the effective ones. Foreign keys aren't enforced, so deleting a log or a custom job deletes its links explicitly, and reads inner-join both tables.

**Odometer invariant** (`odometer.js`): `bike_status.current_odometer` is a cache of MAX(`manual_odometer`, max fuel-log odometer, max maintenance-log odometer). Never write `current_odometer` directly. Change a source, then call `refreshOdometer()`. Validate every odometer input with `isValidOdometer` (whole km, ≥ 0). `bike_status` is a single row (`CHECK (id = 1)`) that also holds the auth `session_secret`.

**Auth**: one shared password. `loginGuard.js` limits guessing, in memory (the app runs on one Fly machine): after 5 wrong codes in 15 minutes a client is locked out for 15 minutes, doubling per further lockout up to 24 hours, and the 429 carries `Retry-After`. Past 30 wrong codes in an hour from any mix of clients, attempts are spaced 30 seconds apart. Clients are keyed by `Fly-Client-IP` on Fly and the socket address locally; never by `X-Forwarded-For`, which the client controls. Login returns a stateless token `<expiry>.<HMAC-SHA256(session_secret, expiry)>` valid for 30 days. Every `/api` route except `POST /api/auth/login` uses `requireAuth` (Bearer header). `/uploads` also accepts `?token=` because `<img>`/`<iframe>` can't send headers; the client builds those URLs with `uploadUrl()`.

**Backups** (`backup.js`): a daily `VACUUM INTO` snapshot to `DATA_DIR/backups/database-<UTC>.db`, keeping the newest 7. It is checked at startup and then hourly, because Fly auto-stops idle machines.

**Client**: `App.jsx` owns all state and fetches `/api/dashboard`, `/api/fuel`, `/api/maintenance` and `/api/planner` in parallel. Components receive data as props and call `refresh` after any write, which re-fetches all four. Tabs are local state; there is no router.
- Always call the API through `apiFetch` (`api.js`). It attaches the token and, on a 401, clears it and fires `UNAUTHORIZED_EVENT`, which sends `App` back to the login screen. The only exception is `Login.jsx`, which uses raw `fetch`.
- Receipt flow: `POST /api/upload` first, then save the log with `billPath`. Closing the form without saving deletes only a file uploaded in that sitting; a receipt already saved on the log is never deleted from the client. `DELETE /api/upload/:filename` refuses (409) a file a saved log references, and `PUT /api/maintenance/:id` deletes a replaced or removed receipt after the row is updated.
- Styling: the "Livery dark" design system (black page, one orange slab per screen) lives in `client/src/index.css` as tokens and classes. Components use classes; inline styles are only for data-driven values such as bar heights and widths, because inline styles can't be overridden by media queries. Phone rules are in the `max-width: 768px` block; a `max-width: 1100px` block moves the hero plate below the slab.
- Shared pieces: every page opens with `PageHero` (slab, section nav, page actions, the giant number drawn twice and clipped so it turns orange below the diagonal, optional race plate). Dialogs use `Sheet` (native `<dialog>`; its contents unmount on close, so forms reset and can clean up). Deletes use `ConfirmDelete`, an inline second step; don't use `window.confirm` or `alert`. Phones get `TabBar` instead of the header nav.
- Icons over sentences: `Decal` is a job or category icon on a slanted tile (orange when overdue or due soon, dashed when there is no baseline), `Chip` is an icon plus a short value (its `label` is read out for screen readers, so "Every" or "Last done" stays in the text), and `RevBar` is the 24-segment interval bar, coloured by the job's status rather than its percentage so it can't disagree with the server's Due Soon rule. `JobRow` puts them together for the Planner and Dashboard. Icons always sit beside a name, never instead of it. `lib/icons.js` (`partIcon`) maps the factory job names and service categories exactly, then falls back by keyword, then to a wrench.
- `BikeMap` (desktop Planner only) pins each factory job on a drawing of the bike, by its exact factory name; custom jobs aren't pinned. A pin opens the same Mark done / Set baseline sheet as the list.
- `client/src/lib/` holds presentation helpers only (formatting, local dates, wording and ordering planner tasks, icons for jobs and categories, fuel highlights). Due dates, statuses and km/L still come from the server.

API responses return snake_case database columns mixed with camelCase computed fields (`dueInKm`, `isEstimated`). Request bodies are camelCase.

## Tests

Server only; there are no client tests and no CI. Tests that touch the database set `process.env.DATA_DIR` to a temp directory *before* dynamically importing `db.js` (it reads `DATA_DIR` on import). Follow that pattern so tests never touch `server/database.db`. Add new test files to the `test` script in `server/package.json`.
