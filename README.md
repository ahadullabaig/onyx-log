# Onyx Log — KTM Duke 250 Gen 3 Companion

A premium, localized, full-stack companion application designed specifically for tracking the maintenance logs, fuel efficiency, and technical specifications of the **KTM Duke 250 Gen 3 (2025+)** motorcycle. 

The interface uses the **"Livery dark"** design: a black page with one orange slab per screen, race-poster type, and one giant number leading each page. Data lives in a SQLite database and receipts are saved as files next to it.

---

## Key Features

### 1. Dashboard
*   **Odometer up front**: The page leads with the current reading; update it from the header (lowering it fixes a mistyped reading).
*   **Overdue jobs**: Every overdue planner job, most overdue first, with a one-tap **Mark done**.
*   **Fuel and money**: Average km/L with the last nine tanks as bars, total spend, cost per km and the fuel/service split.
*   **Coming up**: The next three jobs, plus a prompt for jobs that still need a baseline.

### 2. Fuel
*   **Log a fill-up**: Litres, amount paid, odometer, date, and full tank or top-up. While you type, it shows the km/L this tank will record.
*   **Full-to-full km/L**: Distance between full tanks divided by the litres put in, with top-up litres carried into the next full tank. With only partial fills it falls back to an estimate, shown as such.
*   **Highlights and history**: Best and latest tank, range on a full tank, fuel price trend, bars for the last 12 full tanks against your average, and the full history. Any fill-up can be edited or deleted.

### 3. Service log and receipts
*   **Quick log**: One tap starts a chain lube, oil change or brake pad entry with today's date and your odometer filled in.
*   **Ticks off the planner**: A service can tick off planner jobs (the matching one is pre-ticked). A ticked job takes the service as its last done unless it was done more recently, and editing or deleting the service updates the planner. Entries can be edited or deleted.
*   **Receipts**: Drop or pick a PNG, JPG or PDF bill; it uploads first and attaches when you save. Closing the form without saving deletes the upload, and deleting a job deletes its receipt.
*   **Where the money went**: Spend by category and a count of the jobs you did yourself.

### 4. Maintenance Planner
*   **Three groups**: Overdue (most overdue first), Coming up (with how much of each interval is used), and No baseline yet.
*   **Dual intervals**: A job can be due by km, by months, or by whichever comes first.
*   **Preconfigured Factory Defaults**: Pre-populated with 14 tasks following the KTM Duke 250 (2024+) owner's manual schedule (e.g. Engine Oil at 7,500 km/12 months, Air Filter Replacement and Bearing Play Check at 7,500 km, Spark Plug Replacement and Valve Clearance Check at 15,000 km, Brake Fluid at 24 months, Coolant at 48 months), plus common-practice items like Chain Clean & Lube at 500 km/1 month and Brake Pad Inspection at 5,000 km/6 months. Existing databases are migrated to these defaults on startup without touching user-edited tasks.
*   **Baselines and custom jobs**: Set when a job was last done, mark jobs done, edit intervals, and add or delete your own jobs.

### 5. Specs and torques
*   **Specs sheet**: Engine, fluids (1.2 L 15W-50 JASO MA2, Motorex M3.0 coolant), tyres, pressures and chain slack.
*   **Torques by job**: Tightening torques in Nm grouped by the job you're doing (oil change, wheels and chain, brakes, ignition).

---

## 📁 Project Directory Structure

```
onyx-log/
├── package.json             # Root workspace coordinating client & server scripts
├── server/                  # Backend application
│   ├── server.js            # Express API server, auth, uploads & static routes
│   ├── db.js                # SQLite connection and migration setup
│   ├── fuelEconomy.js       # Shared full-to-full fuel-economy calculation
│   ├── planner.js           # Planner due-date / status engine (pure)
│   ├── odometer.js          # Odometer validation and derivation
│   ├── backup.js            # Daily rotating SQLite backups
│   ├── database.db          # SQLite database storage (generated on start)
│   ├── backups/             # Daily database snapshots (generated)
│   ├── uploads/             # Stores physical receipt scans and PDF attachments
│   ├── package.json         # Backend Node package specifications
│   └── test_*.js            # Unit and integration tests (`npm test`)
└── client/                  # Frontend Single Page App
    ├── vite.config.js       # Vite server configurations with api proxying
    ├── package.json         # React and icon libraries specifications
    ├── index.html           # Main entry document
    └── src/
        ├── main.jsx         # App bootstrapping
        ├── App.jsx          # Auth gate, tab navigation and root state controller
        ├── api.js           # Auth-aware fetch client (token + 401 handling)
        ├── index.css        # "Livery dark" design system (tokens + classes)
        ├── lib/             # Formatting, planner wording/ordering, job icons, fuel highlights, nav
        └── components/
            ├── PageHero.jsx         # Orange slab, nav, two-tone number, race plate
            ├── TabBar.jsx           # Phone bottom navigation
            ├── Sheet.jsx            # Native <dialog> wrapper
            ├── ConfirmDelete.jsx    # Inline two-step delete
            ├── Decal.jsx            # Job or category icon on a slanted tile
            ├── Chip.jsx             # Icon plus a short value
            ├── RevBar.jsx           # 24-segment interval bar
            ├── JobRow.jsx           # One planner job (Planner and Dashboard)
            ├── BikeMap.jsx          # Planner jobs pinned on a drawing of the bike
            ├── EconomyBars.jsx      # km/L bar chart with its key
            ├── FuelForm.jsx         # Fill-up form with live km/L
            ├── TaskSheets.jsx       # Mark done / baseline / add / edit planner jobs
            ├── OdometerSheet.jsx
            ├── Login.jsx            # Access-code gate
            ├── Dashboard.jsx
            ├── FuelLog.jsx
            ├── MaintenanceLog.jsx
            ├── MaintenancePlanner.jsx
            └── SpecsSheet.jsx
```

---

## Setup and Installation

### Prerequisites
Make sure you have [Node.js](https://nodejs.org) installed on your system.
*   *Recommended Node Version:* v20+ or v24+
*   *Recommended NPM Version:* v10+

### Installation
1. Clone or navigate to the project directory:
   ```bash
   cd /home/ahad/onyx-log
   ```
2. Install all root, backend, and frontend dependencies in a single step:
   ```bash
   npm run install-all
   ```

---

## Running the Application

### Option A: Concurrent Development Mode (Recommended for Tweaks)
Runs the backend Express API (port 5000) and the React/Vite development server (port 5173) concurrently. Includes automatic client hot-reloads and backend server restarts on file changes.
```bash
npm run dev
```
Navigate to **`http://localhost:5173`** in your browser.

### Option B: Integrated Single-Port Production Mode
Builds the React client into static HTML/CSS/JS bundles and starts the Express server which hosts both the API and the user interface from a single port (5000).
```bash
# 1. Compile the React client code
npm run build

# 2. Start the local server
npm start
```
Navigate to **`http://localhost:5000`** in your browser.

---

## Authentication

The cockpit is gated by a single shared access code. On login the server issues a
signed, 30-day HMAC token (`expiry.signature`) that the client stores in
`localStorage` and sends as a `Bearer` token on every `/api` request; protected
`/uploads` assets accept the same token via a `?token=` query parameter. All API
routes except `POST /api/auth/login` require a valid token.

Set the access code with the `ACCESS_PASSWORD` environment variable (on Fly:
`fly secrets set ACCESS_PASSWORD=...`). On Fly, or with `NODE_ENV=production`, the
server refuses to start without it. In local development it falls back to the
default `onyx250` and logs a warning.

Wrong codes are rate limited: after 5 in 15 minutes from one address, that
address is locked out for 15 minutes, doubling with each further lockout up to
24 hours. If more than 30 wrong codes arrive in an hour from any mix of
addresses, every login attempt is spaced 30 seconds apart.

### Environment Variables
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Port the Express server listens on. |
| `DATA_DIR` | `server/` | Directory for `database.db`, `backups/` and `uploads/` (set to `/data` in production). |
| `ACCESS_PASSWORD` | `onyx250` locally; required on Fly | Shared access code for the login screen. |

---

## Database Specifications (SQLite)

The SQLite database file (`server/database.db`) is automatically initialized and migrates itself when you start the server for the first time.

### Backups

On startup and then hourly, the server checks whether the newest backup is at least a day old. If it is, it writes a consistent snapshot (`VACUUM INTO`) to `DATA_DIR/backups/database-<UTC time>.db` and keeps the newest 7. On Fly.io a stopped machine takes a backup on its first start each day it is used.

These backups live on the same volume as the database, so they protect against bad writes and migrations, not against losing the volume. Fly.io's daily volume snapshots cover that (5-day retention by default; extend it with `fly volumes update <volume id> --snapshot-retention 30`).

To restore: stop the server, copy the chosen backup over `database.db`, and start it again. On Fly.io, download a backup with `fly ssh sftp get /data/backups/<file>`.

### Tables

#### 1. `bike_status`
Tracks the current state of the motorcycle. Only contains a single row with `id = 1`.
- `id` (INTEGER, Primary Key, enforced constant)
- `current_odometer` (INTEGER, default 0): Current odometer of the bike. Derived, not edited directly: the highest of `manual_odometer` and every fuel / maintenance log odometer, recomputed whenever any of them changes.
- `session_secret` (TEXT): Random per-install HMAC key used to sign session tokens.
- `manual_odometer` (INTEGER, nullable): Last reading entered on the dashboard. Kept separately so deleting a log never discards it.

#### 2. `fuel_logs`
Stores refueling entries.
- `id` (INTEGER, Primary Key AUTOINCREMENT)
- `date` (TEXT, YYYY-MM-DD)
- `odometer` (INTEGER)
- `liters` (REAL)
- `price_per_liter` (REAL)
- `total_cost` (REAL)
- `full_tank` (INTEGER, 0 or 1)

#### 3. `maintenance_logs`
Stores maintenance events and associated files.
- `id` (INTEGER, Primary Key AUTOINCREMENT)
- `date` (TEXT, YYYY-MM-DD)
- `odometer` (INTEGER)
- `category` (TEXT)
- `cost` (REAL, default 0)
- `is_diy` (INTEGER, 0 or 1)
- `description` (TEXT)
- `bill_path` (TEXT, path to uploaded receipt file)

#### 4. `maintenance_planner`
Stores periodic service checklist tasks, intervals, and completion baselines.
- `id` (INTEGER, Primary Key AUTOINCREMENT)
- `task_name` (TEXT)
- `interval_km` (INTEGER, nullable)
- `interval_months` (INTEGER, nullable)
- `last_done_date` (TEXT, nullable)
- `last_done_odometer` (INTEGER, nullable)
- `is_custom` (INTEGER, default 0: 0 for factory defaults, 1 for user-defined tasks)

---

## API Documentation

All API requests are sent to the local server at `http://localhost:5000/api/*`.

### Dashboard
*   **`GET /api/dashboard`**
    *   *Returns:* Dashboard statistics including current odo, total costs, and average mileage.
    *   *Response Format:*
        ```json
        {
          "currentOdometer": 5230,
          "totalFuelCost": 12890.50,
          "totalMaintenanceCost": 3600.00,
          "fuelEntriesCount": 11,
          "maintenanceEntriesCount": 6,
          "averageMileage": 33.45
        }
        ```

### Odometer Status
*   **`POST /api/odometer`**
    *   *Body Parameters:* `{ currentOdometer: number }`
    *   *Action:* Records a manual odometer reading. Every odometer field in the API must be a whole number of km, 0 or more; anything else returns `400`.

### Fuel Logs
*   **`GET /api/fuel`**: Returns all fuel logs sorted descending by odometer reading.
*   **`POST /api/fuel`**
    *   *Body Parameters:* `{ date: string, odometer: number, liters: number, pricePerLiter: number, totalCost: number, fullTank: boolean }`
    *   *Action:* Saves fuel entry and recomputes `current_odometer`. Dates must be real `YYYY-MM-DD` dates; numbers must be numbers.
*   **`PUT /api/fuel/:id`**: Same body as `POST`. Replaces the entry and recomputes `current_odometer`; `404` if it doesn't exist.
*   **`DELETE /api/fuel/:id`**: Deletes fuel entry and recomputes `current_odometer`.

### Maintenance Logs
*   **`GET /api/maintenance`**: Returns all maintenance logs sorted descending by odometer, each with `taskIds`: the planner jobs it ticks off.
*   **`POST /api/maintenance`**
    *   *Body Parameters:* `{ date: string, odometer: number, category: string, cost?: number, isDiy?: boolean, description?: string, billPath?: string, taskIds?: number[] }`
    *   *Action:* Saves maintenance log, links it to the planner jobs in `taskIds`, and recomputes `current_odometer`. An unknown job id returns `400` and saves nothing.
*   **`PUT /api/maintenance/:id`**: Same body as `POST`. `taskIds` replaces the log's links when sent and leaves them alone when omitted. A replaced or removed receipt is deleted after the update. `404` if the log doesn't exist.
*   **`DELETE /api/maintenance/:id`**: Deletes log entry, its receipt file and its planner links, and recomputes `current_odometer`.

### Maintenance Planner
*   **`GET /api/planner`**
    *   *Returns:* Current odometer and all checklist tasks (including calculated remaining mileage/days, urgency statuses, and consumed life percentages).
    *   A job's `last_done_date` / `last_done_odometer` are the later of its own baseline and its latest linked service log. The job's own values come back as `manualLastDoneDate` / `manualLastDoneOdometer`, with `baselineSource` (`'log'`, `'manual'` or `null`) and `baselineLogId`.
*   **`POST /api/planner`**
    *   *Body Parameters:* `{ taskName: string, intervalKm?: number, intervalMonths?: number, lastDoneDate?: string, lastDoneOdometer?: number }`
    *   *Action:* Saves a custom checklist task.
*   **`PUT /api/planner/:id`**
    *   *Body Parameters:* `{ taskName: string, intervalKm?: number, intervalMonths?: number, lastDoneDate?: string, lastDoneOdometer?: number }`
    *   *Action:* Edits task attributes.
*   **`POST /api/planner/:id/complete`**
    *   *Body Parameters:* `{ completionDate: string, completionOdometer: number }`
    *   *Action:* Records a completion baseline for the task. A later linked service log still wins.
*   **`DELETE /api/planner/:id`**: Deletes a custom checklist task.

### File Uploads
*   **`POST /api/upload`**
    *   *Multipart File Field:* `bill`
    *   *Action:* Uploads a receipt file (PNG, JPG, JPEG, or PDF).
    *   *Returns:* `{ filePath: "/uploads/bill-..." }`
*   **`DELETE /api/upload/:filename`**
    *   *Action:* Deletes a physical file from the `uploads` directory. Used to clean up orphaned receipt scans. Returns `409` for a file a saved log still uses.

---

## Design: "Livery dark"

Plain CSS in `client/src/index.css`, as tokens on `:root` plus component classes.

- **Page and slab**: True black page (`#000`). Each screen opens with an orange slab (`#ff5a00`) cut on a diagonal, holding the header and the page's one giant number. The number is drawn twice and clipped, so it is black on the slab and orange where it crosses onto the page.
- **Colour rules**: Orange marks what is overdue, the main action, or the number you came for. Everything else is white (`#fff`), with grey (`#a3a3a3`) for secondary text. Overdue lists are ruled in orange; other rows in dark grey (`#2e2e2e`).
- **Type**: Archivo throughout, using its width axis: expanded black italic for numbers, condensed for headings, normal width for text.
- **Shapes**: Slanted (skewed) buttons and tags, a rotated "race plate" card for each page's key action or summary, and thick rules instead of boxed cards.
- **Phones**: A fixed bottom tab bar replaces the header nav, lists stack instead of scrolling sideways, and dialogs open full-screen.
