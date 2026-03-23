'use strict';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Use in-memory DB
process.env.DB_PATH = ':memory:';

const app = require('../server');

// Helpers (same as swipes.test.js)
let server;
let baseUrl;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body ? JSON.stringify(body) : undefined;
    const opts = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Lifecycle
before(() => new Promise((resolve) => {
  server = app.listen(0, () => {
    baseUrl = `http://localhost:${server.address().port}`;
    resolve();
  });
}));

after(() => new Promise((resolve) => {
  server.closeAllConnections();
  server.close(resolve);
}));

const db = require('../db');
beforeEach(() => {
  db.exec('DELETE FROM swipes');
  db.exec('DELETE FROM push_subscriptions');
});

// GET /api/push/vapid-public-key
describe('GET /api/push/vapid-public-key', () => {
  it('returns 200 with publicKey string', async () => {
    const res = await request('GET', '/api/push/vapid-public-key');
    assert.equal(res.status, 200);
    assert.ok(res.body.publicKey);
    assert.equal(typeof res.body.publicKey, 'string');
    assert.ok(res.body.publicKey.length > 20);
  });
});

// POST /api/push/subscribe
describe('POST /api/push/subscribe', () => {
  it('records valid subscription and returns 201', async () => {
    const sub = {
      endpoint: 'https://example.com/sub',
      keys: { p256dh: 'key1', auth: 'key2' }
    };
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'test_user',
      subscription: sub
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.message, 'Subscribed successfully.');

    // Verify DB insert
    const row = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?').get('test_user');
    assert.equal(row.user_id, 'test_user');
    assert.ok(row.subscription);
    assert.ok(JSON.parse(row.subscription).endpoint);
  });

  it('upserts existing user (updates subscription)', async () => {
    const sub1 = { endpoint: 'old' };
    await request('POST', '/api/push/subscribe', {
      userId: 'test_user',
      subscription: sub1
    });
    const sub2 = { endpoint: 'new' };
    await request('POST', '/api/push/subscribe', {
      userId: 'test_user',
      subscription: sub2
    });

    const row = db.prepare('SELECT subscription FROM push_subscriptions WHERE user_id = ?').get('test_user');
    assert.equal(JSON.parse(row.subscription).endpoint, 'new');
  });

  it('returns 400 for missing userId', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      subscription: { endpoint: 'test' }
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 for blank userId', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: '  ',
      subscription: { endpoint: 'test' }
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 for missing endpoint in subscription', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'test_user',
      subscription: {}
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('trims userId whitespace', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: '  test_user  ',
      subscription: { endpoint: 'test' }
    });
    assert.equal(res.status, 201);

    const row = db.prepare('SELECT user_id FROM push_subscriptions WHERE user_id = ?').get('test_user');
    assert.ok(row);
  });
});

// DELETE /api/push/subscribe
describe('DELETE /api/push/subscribe', () => {
  it('removes subscription and returns success', async () => {
    await request('POST', '/api/push/subscribe', {
      userId: 'test_user',
      subscription: { endpoint: 'test' }
    });

    const res = await request('DELETE', '/api/push/subscribe', {
      userId: 'test_user'
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.message, 'Unsubscribed successfully.');

    const row = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?').get('test_user');
    assert.equal(row, undefined);
  });

  it('returns 400 for missing userId', async () => {
    const res = await request('DELETE', '/api/push/subscribe', {});
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });
});
