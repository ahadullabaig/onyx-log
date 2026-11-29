import assert from 'assert';
import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

// Starts the real server.js on a throwaway DATA_DIR (never server/database.db)
// and drives POST /api/auth/login over HTTP.

const here = path.dirname(fileURLToPath(import.meta.url));

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

// Resolves { listening: true } once the server is up, or { listening: false,
// code } if it exits first. `env` replaces the auth-related variables.
async function startServer(env) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onyx-login-'));
  const port = await freePort();
  const childEnv = { ...process.env };
  for (const key of ['ACCESS_PASSWORD', 'FLY_APP_NAME', 'NODE_ENV']) delete childEnv[key];
  Object.assign(childEnv, env, { DATA_DIR: dataDir, PORT: String(port) });

  const child = spawn(process.execPath, ['server.js'], { cwd: here, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  const result = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not start:\n${output}`)), 15000);
    child.stdout.on('data', (d) => {
      output += d;
      if (output.includes('Server is running')) { clearTimeout(timer); resolve({ listening: true }); }
    });
    child.stderr.on('data', (d) => { output += d; });
    child.on('exit', (code) => { clearTimeout(timer); resolve({ listening: false, code }); });
  });
  const stop = () => {
    child.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  };
  return { ...result, port, stop, output: () => output };
}

async function login(port, password, headers = {}) {
  const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ password })
  });
  return { status: res.status, retryAfter: res.headers.get('retry-after'), body: await res.json() };
}

console.log('--- Login route tests ---');

// 1. On Fly without ACCESS_PASSWORD the server refuses to start.
{
  const server = await startServer({ FLY_APP_NAME: 'onyx-test' });
  assert.strictEqual(server.listening, false, 'server should not start');
  assert.strictEqual(server.code, 1);
  assert.match(server.output(), /ACCESS_PASSWORD is not set/);
  server.stop();
  console.log('1. no code on Fly: refuses to start: OK');
}

// 2. Locally without ACCESS_PASSWORD it starts with the development default.
{
  const server = await startServer({});
  try {
    assert.strictEqual(server.listening, true);
    assert.match(server.output(), /development default/);
    const ok = await login(server.port, 'onyx250');
    assert.strictEqual(ok.status, 200);
    assert.ok(ok.body.token);
  } finally {
    server.stop();
  }
  console.log('2. no code locally: development default works: OK');
}

// 3. On Fly with a code set: wrong codes lock one client, keyed by Fly-Client-IP.
{
  const server = await startServer({ FLY_APP_NAME: 'onyx-test', ACCESS_PASSWORD: 'correct horse battery' });
  try {
    assert.strictEqual(server.listening, true);
    const a = { 'Fly-Client-IP': '203.0.113.5' };

    for (let i = 0; i < 4; i++) {
      const wrong = await login(server.port, 'wrong', a);
      assert.strictEqual(wrong.status, 401);
    }
    const fifth = await login(server.port, 'wrong', a);
    assert.strictEqual(fifth.status, 429);
    assert.strictEqual(fifth.retryAfter, '900');
    assert.strictEqual(fifth.body.error, 'Too many wrong codes. Try again in 15 minutes.');

    // Locked out: even the right code is refused until the lock ends.
    const locked = await login(server.port, 'correct horse battery', a);
    assert.strictEqual(locked.status, 429);
    assert.ok(Number(locked.retryAfter) > 0);

    // A forged X-Forwarded-For doesn't get around it.
    const forged = await login(server.port, 'correct horse battery', { ...a, 'X-Forwarded-For': '198.51.100.9' });
    assert.strictEqual(forged.status, 429);

    // Another client is unaffected.
    const other = await login(server.port, 'correct horse battery', { 'Fly-Client-IP': '203.0.113.77' });
    assert.strictEqual(other.status, 200);
    assert.ok(other.body.token);

    // A missing body is just a wrong code, not a crash.
    const res = await fetch(`http://127.0.0.1:${server.port}/api/auth/login`, { method: 'POST', headers: { 'Fly-Client-IP': '203.0.113.99' } });
    assert.strictEqual(res.status, 401);
  } finally {
    server.stop();
  }
  console.log('3. wrong codes lock a client, others unaffected, headers not spoofable: OK');
}

console.log('--- ALL LOGIN ROUTE TESTS PASSED ---');
