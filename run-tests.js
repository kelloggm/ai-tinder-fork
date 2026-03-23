const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

let failures = 0;
function ok(name) { console.log(`PASS: ${name}`); }
function fail(name, msg) { failures++; console.error(`FAIL: ${name} — ${msg}`); }

function runAssert(name, fn) {
  try {
    fn();
    ok(name);
  const fs = require('fs');
  const vm = require('vm');
  const assert = require('assert');
  const { spawn } = require('child_process');
  const http = require('http');

  let failures = 0;
  function ok(name) { console.log(`PASS: ${name}`); }
  function fail(name, msg) { failures++; console.error(`FAIL: ${name} — ${msg}`); }

  async function runAssertAsync(name, fn) {
    try {
      await fn();
      ok(name);
    } catch (err) {
      fail(name, err && err.message ? err.message : String(err));
    }
  }

  function runAssert(name, fn) { return runAssertAsync(name, () => Promise.resolve().then(fn)); }

  // --- Static / unit-like checks ---
  runAssert('package.json has start script', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert(pkg.scripts && pkg.scripts.start, 'missing `scripts.start`');
  });

  runAssert('data.js: generateProfiles returns array of default length', () => {
    const src = fs.readFileSync('data.js', 'utf8');
    const transformed = src.replace(/^export\s+/gm, '');
    const ctx = { console, Date, Math, Array, JSON, String, Number, Object, setTimeout, clearTimeout };
    vm.createContext(ctx);
    vm.runInContext(transformed, ctx, { filename: 'data.js' });
    if (typeof ctx.generateProfiles !== 'function') throw new Error('generateProfiles not defined after eval');
    const profiles = ctx.generateProfiles();
    assert(Array.isArray(profiles), 'generateProfiles did not return an array');
    assert(profiles.length === 12, `expected 12 profiles by default, got ${profiles.length}`);
  });

  runAssert('data.js: generated profile shape', () => {
    const src = fs.readFileSync('data.js', 'utf8');
    const transformed = src.replace(/^export\s+/gm, '');
    const ctx = { console, Date, Math, Array, JSON, String, Number, Object };
    vm.createContext(ctx);
    vm.runInContext(transformed, ctx, { filename: 'data.js' });
    const profiles = ctx.generateProfiles(6);
    profiles.forEach((p, i) => {
      assert(p.id && typeof p.id === 'string', `profile[${i}].id missing`);
      assert(p.name && typeof p.name === 'string', `profile[${i}].name missing`);
      assert(typeof p.age === 'number', `profile[${i}].age not a number`);
      assert(Array.isArray(p.tags) && p.tags.length > 0, `profile[${i}].tags invalid`);
    });
  });

  runAssert('app.js contains generateProfiles and postDecision', () => {
    const appSrc = fs.readFileSync('app.js', 'utf8');
    if (!/function\s+generateProfiles\s*\(/.test(appSrc)) throw new Error('generateProfiles not found in app.js');
    if (!/async\s+function\s+postDecision\s*\(/.test(appSrc)) throw new Error('postDecision not found in app.js');
  });

  runAssert('server.js exports expected API routes', () => {
    const s = fs.readFileSync('server.js', 'utf8');
    const routes = ['/api/health', '/api/decision', '/api/matches/poll', '/api/matches', '/api/decisions', '/api/decisions/stats'];
    routes.forEach(r => { if (!s.includes(r)) throw new Error(`route ${r} not found`); });
  });

  // --- Integration tests against a running server ---
  async function httpRequest(port, path, opts = {}) {
    return new Promise((resolve, reject) => {
      const body = opts.body ? JSON.stringify(opts.body) : null;
      const requestOptions = {
        hostname: '127.0.0.1',
        port,
        path,
        method: opts.method || (body ? 'POST' : 'GET'),
        headers: Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {}),
        timeout: 5000,
      };
      const req = http.request(requestOptions, (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => data += c);
        res.on('end', () => {
          let json = null;
          try { json = data ? JSON.parse(data) : null; } catch (e) { /* ignore */ }
          resolve({ statusCode: res.statusCode, body: data, json });
        });
      });
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  }

  async function runIntegrationTests() {
    const PORT = 4001;
    const server = spawn(process.execPath, ['server.js'], { env: Object.assign({}, process.env, { PORT: String(PORT) }) });

    // wait for server to be ready
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('server start timeout')), 8000);
      server.stdout.on('data', (d) => {
        const s = String(d);
        process.stdout.write(s);
        if (/AI Tinder backend running/.test(s)) {
          clearTimeout(timeout);
          resolve();
        }
      });
      server.stderr.on('data', (d) => process.stderr.write(String(d)));
      server.on('error', reject);
    });

    try {
      await runAssertAsync('GET /api/health returns ok', async () => {
        const r = await httpRequest(PORT, '/api/health');
        assert(r.statusCode === 200, `status ${r.statusCode}`);
        assert(r.json && r.json.status === 'ok', 'status !== ok');
      });

      await runAssertAsync('POST /api/decision happy path (superlike)', async () => {
        const payload = { profileId: 'test_super_1', decision: 'superlike', profile: { name: 'Tester' } };
        const r = await httpRequest(PORT, '/api/decision', { body: payload });
        assert(r.statusCode === 200, `status ${r.statusCode}`);
        assert(r.json && r.json.success === true, 'success !== true');
        assert(typeof r.json.matched === 'boolean', 'matched not boolean');
      });

      await runAssertAsync('POST /api/decision missing profileId returns 400', async () => {
        const payload = { decision: 'like' };
        const r = await httpRequest(PORT, '/api/decision', { body: payload });
        assert(r.statusCode === 400, `expected 400 got ${r.statusCode}`);
        assert(r.json && r.json.error && /profileId/.test(r.json.error), 'missing profileId error');
      });

      await runAssertAsync('POST /api/decision invalid decision returns 400', async () => {
        const payload = { profileId: 'x', decision: 'notavalid' };
        const r = await httpRequest(PORT, '/api/decision', { body: payload });
        assert(r.statusCode === 400, `expected 400 got ${r.statusCode}`);
      });

      await runAssertAsync('POST /api/decision non-string profileId returns 400', async () => {
        const payload = { profileId: 12345, decision: 'like' };
        const r = await httpRequest(PORT, '/api/decision', { body: payload });
        assert(r.statusCode === 400, `expected 400 got ${r.statusCode}`);
      });

      await runAssertAsync('POST /api/decision malformed JSON returns 400', async () => {
        // send invalid JSON by bypassing helper
        const res = await new Promise((resolve) => {
          const req = http.request({ hostname: '127.0.0.1', port: PORT, path: '/api/decision', method: 'POST', headers: { 'Content-Type': 'application/json' } }, (res) => {
            let d = '';
            res.on('data', (c) => d += c);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: d }));
          });
          req.on('error', (e) => resolve({ error: e }));
          req.write('}{ invalid json');
          req.end();
        });
        assert(res.statusCode === 400, `expected 400 got ${res.statusCode}`);
      });

      await runAssertAsync('Duplicate superlike creates multiple records', async () => {
        const payload = { profileId: 'dup_1', decision: 'superlike', profile: { name: 'Dup' } };
        const r1 = await httpRequest(PORT, '/api/decision', { body: payload });
        const r2 = await httpRequest(PORT, '/api/decision', { body: payload });
        assert(r1.statusCode === 200 && r2.statusCode === 200, 'both should be 200');
      });

      await runAssertAsync('GET /api/decisions returns array', async () => {
        const r = await httpRequest(PORT, '/api/decisions');
        assert(r.statusCode === 200, `status ${r.statusCode}`);
        assert(Array.isArray(r.json), 'decisions not an array');
      });

      await runAssertAsync('DELETE /api/decisions clears DB', async () => {
        const r = await httpRequest(PORT, '/api/decisions', { method: 'DELETE' });
        assert(r.statusCode === 200, `status ${r.statusCode}`);
        assert(r.json && r.json.success === true, 'delete did not return success');
        const after = await httpRequest(PORT, '/api/decisions');
        assert(after.statusCode === 200 && Array.isArray(after.json) && after.json.length === 0, 'decisions not cleared');
      });

      await runAssertAsync('GET /api/matches returns array', async () => {
        const r = await httpRequest(PORT, '/api/matches');
        assert(r.statusCode === 200, `status ${r.statusCode}`);
        assert(Array.isArray(r.json), 'matches not array');
      });

    } finally {
      server.kill();
    }
  }

  // run integration tests and exit
  runIntegrationTests().then(() => {
    if (failures === 0) {
      console.log('\nAll tests passed.');
      process.exit(0);
    } else {
      console.error(`\n${failures} test(s) failed.`);
      process.exit(1);
    }
  }).catch((err) => {
    console.error('Integration test runner error:', err && err.stack ? err.stack : err);
    process.exit(2);
  });
