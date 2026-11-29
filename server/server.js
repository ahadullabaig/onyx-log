import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { dbRun, dbGet, dbAll, dbReady } from './db.js';
import { computeFuelEconomy } from './fuelEconomy.js';
import { computePlannerTasks, applyLinkedBaselines } from './planner.js';
import { isValidOdometer, refreshOdometer } from './odometer.js';
import { scheduleBackups } from './backup.js';
import { INVALID_ODOMETER, parseFuelEntry, parseServiceEntry } from './entries.js';
import { unknownTaskIds, setLogTasks, removeLogLinks, removeTaskLinks, plannerLinks, taskIdsByLog } from './serviceLinks.js';
import { createLoginGuard, retryText } from './loginGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// The shared access code. On Fly (or with NODE_ENV=production) it must be set:
// falling back to the well-known development default there would leave the
// app open to anyone, so the server refuses to start instead.
const IS_PRODUCTION = Boolean(process.env.FLY_APP_NAME) || process.env.NODE_ENV === 'production';
const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || (IS_PRODUCTION ? null : 'onyx250');
if (!ACCESS_PASSWORD) {
  console.error('ACCESS_PASSWORD is not set. Set it (on Fly: fly secrets set ACCESS_PASSWORD=...) and start again.');
  process.exit(1);
}
if (!process.env.ACCESS_PASSWORD) {
  console.warn('WARNING: ACCESS_PASSWORD is not set. Using the development default: onyx250');
}

// Limits guessing at the access code (see loginGuard.js).
const loginGuard = createLoginGuard();

// The client's address, for the login guard. Fly's proxy puts the real client
// address in Fly-Client-IP; locally the socket address is the client.
// X-Forwarded-For is written by the client, so it is never trusted.
function clientKey(req) {
  const flyIp = process.env.FLY_APP_NAME ? req.get('fly-client-ip') : null;
  return flyIp || req.socket.remoteAddress || 'unknown';
}

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Setup uploads directory
const DATA_DIR = process.env.DATA_DIR || __dirname;
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded bills statically, but only to authenticated clients. The token
// arrives as a query param (?token=) because <img>/<iframe> cannot set headers.
// requireAuthStatic / verifyToken are hoisted function declarations (defined below).
app.use('/uploads', requireAuthStatic, express.static(UPLOADS_DIR));

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const fileExt = path.extname(file.originalname);
    const uniqueName = `${file.fieldname}-${Date.now()}-${Math.round(Math.random() * 1E9)}${fileExt}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.png', '.jpg', '.jpeg', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, JPEG, and PDF files are allowed'));
    }
  }
});

// --- Auth Helpers & Middleware ---
let sessionSecret;

// Constant-time string comparison (hash both to a fixed length first so inputs
// of differing length don't leak via timingSafeEqual's length requirement).
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Verify a session token. Returns { ok: true } or { ok: false, status, error }.
// Shared by the API middleware and the /uploads static guard.
function verifyToken(token) {
  if (!token) {
    return { ok: false, status: 401, error: 'Authentication token required' };
  }
  const [expiryStr, signature] = token.split('.');
  if (!expiryStr || !signature) {
    return { ok: false, status: 401, error: 'Invalid token format' };
  }
  const expiry = parseInt(expiryStr, 10);
  if (isNaN(expiry) || expiry < Date.now()) {
    return { ok: false, status: 401, error: 'Session expired' };
  }
  if (!sessionSecret) {
    return { ok: false, status: 500, error: 'Auth system uninitialized' };
  }
  const expectedSig = crypto
    .createHmac('sha256', sessionSecret)
    .update(expiryStr)
    .digest('hex');
  if (!safeEqual(signature, expectedSig)) {
    return { ok: false, status: 401, error: 'Invalid token signature' };
  }
  return { ok: true };
}

function requireAuth(req, res, next) {
  const token = req.headers['authorization']?.split(' ')[1];
  const result = verifyToken(token);
  if (!result.ok) {
    return res.status(result.status).json({ error: result.error });
  }
  next();
}

// Static-asset guard: accepts the token from the Authorization header or a
// ?token= query param (used by <img>/<iframe> loads of /uploads).
function requireAuthStatic(req, res, next) {
  const token = req.query.token || req.headers['authorization']?.split(' ')[1];
  const result = verifyToken(token);
  if (!result.ok) {
    return res.status(result.status).send(result.error);
  }
  next();
}

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body || {};
  const client = clientKey(req);

  const verdict = loginGuard.check(client);
  if (!verdict.allowed) {
    res.set('Retry-After', String(Math.ceil(verdict.retryAfterMs / 1000)));
    return res.status(429).json({ error: `Too many wrong codes. ${retryText(verdict.retryAfterMs)}` });
  }

  if (safeEqual(password, ACCESS_PASSWORD)) {
    const expiry = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
    if (!sessionSecret) {
      return res.status(500).json({ error: 'Server auth secret not ready' });
    }
    const signature = crypto
      .createHmac('sha256', sessionSecret)
      .update(expiry.toString())
      .digest('hex');
    const token = `${expiry}.${signature}`;
    loginGuard.succeed(client);
    return res.json({ token });
  }

  const result = loginGuard.fail(client);
  if (result.lockedForMs) {
    res.set('Retry-After', String(Math.ceil(result.lockedForMs / 1000)));
    return res.status(429).json({ error: `Too many wrong codes. ${retryText(result.lockedForMs)}` });
  }
  return res.status(401).json({ error: 'Incorrect password' });
});

// File upload endpoint
app.post('/api/upload', requireAuth, upload.single('bill'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const relativePath = `/uploads/${req.file.filename}`;
  res.json({ filePath: relativePath });
});

// Delete a receipt file by its /uploads path. basename() keeps the target
// strictly inside UPLOADS_DIR, so a crafted path (e.g. "/uploads/../../etc/x")
// can never point unlink outside the uploads folder.
function deleteUploadFile(relativePath) {
  const fullPath = path.join(UPLOADS_DIR, path.basename(relativePath));
  if (fullPath.startsWith(UPLOADS_DIR) && fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

// Remove an uploaded receipt that was never attached to a saved log (avoids
// orphaned files). A receipt a saved log still uses is refused.
app.delete('/api/upload/:filename', requireAuth, async (req, res) => {
  try {
    const relativePath = `/uploads/${path.basename(req.params.filename)}`;
    const inUse = await dbGet('SELECT 1 FROM maintenance_logs WHERE bill_path = ?', [relativePath]);
    if (inUse) {
      return res.status(409).json({ error: 'That receipt belongs to a saved service log' });
    }
    deleteUploadFile(relativePath);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Route ids are positive integers; anything else is treated as not found.
const idParam = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// ---------------- API ENDPOINTS ----------------

// Get status and cost analytics
app.get('/api/dashboard', requireAuth, async (req, res) => {
  try {
    const status = await dbGet('SELECT * FROM bike_status WHERE id = 1');
    const fuelStats = await dbGet('SELECT SUM(total_cost) as total_fuel, COUNT(*) as count FROM fuel_logs');
    const maintStats = await dbGet('SELECT SUM(cost) as total_maint, COUNT(*) as count FROM maintenance_logs');

    // Average fuel economy (km/L) via the shared helper, supporting exact
    // full-to-full segments or span distance fallback when only partials exist.
    const fuelLogs = await dbAll('SELECT id, odometer, liters, full_tank FROM fuel_logs');
    const { average: avgMileage, isEstimated: isEstimatedMileage } = computeFuelEconomy(fuelLogs);

    res.json({
      currentOdometer: status?.current_odometer || 0,
      totalFuelCost: fuelStats?.total_fuel || 0,
      totalMaintenanceCost: maintStats?.total_maint || 0,
      fuelEntriesCount: fuelStats?.count || 0,
      maintenanceEntriesCount: maintStats?.count || 0,
      averageMileage: avgMileage,
      isEstimatedMileage: isEstimatedMileage || false
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update odometer manually
app.post('/api/odometer', requireAuth, async (req, res) => {
  const { currentOdometer } = req.body;
  if (!isValidOdometer(currentOdometer)) {
    return res.status(400).json({ error: INVALID_ODOMETER });
  }
  try {
    await dbRun('UPDATE bike_status SET manual_odometer = ? WHERE id = 1', [currentOdometer]);
    await refreshOdometer();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Fuel Logs endpoints
app.get('/api/fuel', requireAuth, async (req, res) => {
  try {
    const logs = await dbAll('SELECT * FROM fuel_logs ORDER BY odometer DESC, date DESC');
    // Attach per-entry mileage and partial accumulation metadata (single source of truth)
    const { mileageById, metaById } = computeFuelEconomy(logs);
    const withMileage = logs.map(log => {
      const meta = metaById?.get(log.id) || {};
      return {
        ...log,
        mileage: mileageById.get(log.id) ?? null,
        isEstimated: meta.isEstimated ?? false,
        carriedLiters: meta.carriedLiters ?? null
      };
    });
    res.json(withMileage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/fuel', requireAuth, async (req, res) => {
  const { value, error } = parseFuelEntry(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  try {
    const result = await dbRun(
      'INSERT INTO fuel_logs (date, odometer, liters, price_per_liter, total_cost, full_tank) VALUES (?, ?, ?, ?, ?, ?)',
      [value.date, value.odometer, value.liters, value.pricePerLiter, value.totalCost, value.fullTank]
    );
    await refreshOdometer();
    res.json({ id: result.id, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/fuel/:id', requireAuth, async (req, res) => {
  const id = idParam(req);
  const { value, error } = parseFuelEntry(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  try {
    const result = id && await dbRun(
      'UPDATE fuel_logs SET date = ?, odometer = ?, liters = ?, price_per_liter = ?, total_cost = ?, full_tank = ? WHERE id = ?',
      [value.date, value.odometer, value.liters, value.pricePerLiter, value.totalCost, value.fullTank, id]
    );
    if (!result || result.changes === 0) {
      return res.status(404).json({ error: 'Fill-up not found' });
    }
    await refreshOdometer();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/fuel/:id', requireAuth, async (req, res) => {
  try {
    await dbRun('DELETE FROM fuel_logs WHERE id = ?', [req.params.id]);
    await refreshOdometer();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Maintenance Logs endpoints
// Each log carries taskIds: the planner jobs it ticks off.
app.get('/api/maintenance', requireAuth, async (req, res) => {
  try {
    const logs = await dbAll('SELECT * FROM maintenance_logs ORDER BY odometer DESC, date DESC');
    const links = await taskIdsByLog();
    res.json(logs.map(log => ({ ...log, taskIds: links.get(log.id) || [] })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/maintenance', requireAuth, async (req, res) => {
  const { value, error } = parseServiceEntry(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  try {
    // Check the jobs exist before writing anything, so a bad id leaves no log behind.
    if (value.taskIds && (await unknownTaskIds(value.taskIds)).length) {
      return res.status(400).json({ error: 'Some of those planner jobs no longer exist' });
    }
    const result = await dbRun(
      'INSERT INTO maintenance_logs (date, odometer, category, cost, is_diy, description, bill_path) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [value.date, value.odometer, value.category, value.cost, value.isDiy, value.description, value.billPath]
    );
    if (value.taskIds) {
      await setLogTasks(result.id, value.taskIds);
    }
    await refreshOdometer();
    res.json({ id: result.id, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit a log. taskIds, when sent, replaces the jobs it ticks off. A receipt
// that is replaced or removed is deleted once the row is updated.
app.put('/api/maintenance/:id', requireAuth, async (req, res) => {
  const id = idParam(req);
  const { value, error } = parseServiceEntry(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  try {
    const existing = id && await dbGet('SELECT id, bill_path FROM maintenance_logs WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Service log not found' });
    }
    if (value.taskIds && (await unknownTaskIds(value.taskIds)).length) {
      return res.status(400).json({ error: 'Some of those planner jobs no longer exist' });
    }
    await dbRun(
      'UPDATE maintenance_logs SET date = ?, odometer = ?, category = ?, cost = ?, is_diy = ?, description = ?, bill_path = ? WHERE id = ?',
      [value.date, value.odometer, value.category, value.cost, value.isDiy, value.description, value.billPath, id]
    );
    if (value.taskIds) {
      await setLogTasks(id, value.taskIds);
    }
    await refreshOdometer();
    if (existing.bill_path && existing.bill_path !== value.billPath) {
      deleteUploadFile(existing.bill_path);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/maintenance/:id', requireAuth, async (req, res) => {
  try {
    const log = await dbGet('SELECT bill_path FROM maintenance_logs WHERE id = ?', [req.params.id]);
    if (log && log.bill_path) {
      deleteUploadFile(log.bill_path);
    }
    await dbRun('DELETE FROM maintenance_logs WHERE id = ?', [req.params.id]);
    await removeLogLinks(req.params.id);
    await refreshOdometer();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Maintenance Planner endpoints ---

app.get('/api/planner', requireAuth, async (req, res) => {
  try {
    const status = await dbGet('SELECT current_odometer FROM bike_status WHERE id = 1');
    const currentOdo = status?.current_odometer || 0;
    const tasks = await dbAll('SELECT * FROM maintenance_planner');
    // Effective baselines (stored or from a linked service log), then due
    // dates, statuses and consumed-life percentages (single source of truth).
    const withBaselines = applyLinkedBaselines(tasks, await plannerLinks());
    res.json({
      currentOdometer: currentOdo,
      tasks: computePlannerTasks(withBaselines, currentOdo)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/planner', requireAuth, async (req, res) => {
  const { taskName, intervalKm, intervalMonths, lastDoneDate, lastDoneOdometer } = req.body;
  if (!taskName) {
    return res.status(400).json({ error: 'Task name is required' });
  }
  if (intervalKm == null && intervalMonths == null) {
    return res.status(400).json({ error: 'At least one interval (km or months) must be specified' });
  }
  if (lastDoneOdometer != null && !isValidOdometer(lastDoneOdometer)) {
    return res.status(400).json({ error: INVALID_ODOMETER });
  }
  try {
    const result = await dbRun(
      'INSERT INTO maintenance_planner (task_name, interval_km, interval_months, last_done_date, last_done_odometer, is_custom) VALUES (?, ?, ?, ?, ?, 1)',
      [
        taskName,
        intervalKm ? parseInt(intervalKm, 10) : null,
        intervalMonths ? parseInt(intervalMonths, 10) : null,
        lastDoneDate || null,
        lastDoneOdometer ?? null
      ]
    );
    res.json({ id: result.id, success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/planner/:id', requireAuth, async (req, res) => {
  const { taskName, intervalKm, intervalMonths, lastDoneDate, lastDoneOdometer } = req.body;
  if (!taskName) {
    return res.status(400).json({ error: 'Task name is required' });
  }
  if (lastDoneOdometer != null && !isValidOdometer(lastDoneOdometer)) {
    return res.status(400).json({ error: INVALID_ODOMETER });
  }
  try {
    await dbRun(
      'UPDATE maintenance_planner SET task_name = ?, interval_km = ?, interval_months = ?, last_done_date = ?, last_done_odometer = ? WHERE id = ?',
      [
        taskName,
        intervalKm ? parseInt(intervalKm, 10) : null,
        intervalMonths ? parseInt(intervalMonths, 10) : null,
        lastDoneDate || null,
        lastDoneOdometer ?? null,
        req.params.id
      ]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/planner/:id/complete', requireAuth, async (req, res) => {
  const { completionDate, completionOdometer } = req.body;
  if (!completionDate || completionOdometer == null) {
    return res.status(400).json({ error: 'Completion date and odometer are required' });
  }
  if (!isValidOdometer(completionOdometer)) {
    return res.status(400).json({ error: INVALID_ODOMETER });
  }
  try {
    await dbRun(
      'UPDATE maintenance_planner SET last_done_date = ?, last_done_odometer = ? WHERE id = ?',
      [completionDate, completionOdometer, req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/planner/:id', requireAuth, async (req, res) => {
  try {
    // Only user-defined tasks are deletable; factory defaults are protected
    // (mirrors the UI, which hides delete for them).
    const result = await dbRun('DELETE FROM maintenance_planner WHERE id = ? AND is_custom = 1', [req.params.id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Task not found or is a protected factory default' });
    }
    await removeTaskLinks(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Unmatched API routes return JSON 404 (not the SPA's index.html), so clients
// always get a parseable error for a bad endpoint.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve frontend build in production
const frontendBuildPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(frontendBuildPath)) {
  app.use(express.static(frontendBuildPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('Server is running. Frontend build not detected.');
  });
}

// Global error handler
app.use((err, req, res, next) => {
  res.status(500).json({ error: err.message || 'Something went wrong on the server' });
});

// Start Server only after the database schema is ready (avoids startup race)
dbReady.then(async () => {
  try {
    const status = await dbGet('SELECT session_secret FROM bike_status WHERE id = 1');
    sessionSecret = status?.session_secret;
    if (!sessionSecret) {
      console.error('CRITICAL: No session secret found in database.');
    }
  } catch (err) {
    console.error('Failed to load session secret from database:', err);
  }

  scheduleBackups();

  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
});
