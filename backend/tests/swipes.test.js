'use strict';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Use an in-memory database for tests
process.env.DB_PATH = ':memory:';

const app = require('../server');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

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

// Clear tables before each test for isolation
const db = require('../db');
beforeEach(() => {
  db.exec('DELETE FROM swipes');
  db.exec('DELETE FROM push_subscriptions');
});

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const res = await request('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });
});

// ---------------------------------------------------------------------------
// POST /api/swipes
// ---------------------------------------------------------------------------

describe('POST /api/swipes', () => {
  it('records a like and returns 201', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_0_abc',
      profileName: 'Alex',
      action: 'like',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.action, 'like');
    assert.equal(res.body.profileId, 'p_0_abc');
    assert.equal(res.body.profileName, 'Alex');
    assert.ok(res.body.id);
    assert.ok(res.body.swipedAt);
  });

  it('records a nope and returns 201', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1_def',
      profileName: 'Jordan',
      action: 'nope',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.action, 'nope');
  });

  it('records a superlike and returns 201', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_2_ghi',
      profileName: 'Sam',
      action: 'superlike',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.action, 'superlike');
  });

  it('returns 400 when profileId is missing', async () => {
    const res = await request('POST', '/api/swipes', {
      profileName: 'Alex',
      action: 'like',
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 when profileName is missing', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_0_abc',
      action: 'like',
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 for an invalid action', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_0_abc',
      profileName: 'Alex',
      action: 'wink',
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 when profileId is blank whitespace', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: '   ',
      profileName: 'Alex',
      action: 'like',
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('trims whitespace from profileId and profileName', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: '  p_0_abc  ',
      profileName: '  Alex  ',
      action: 'like',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.profileId, 'p_0_abc');
    assert.equal(res.body.profileName, 'Alex');
  });
});

// ---------------------------------------------------------------------------
// GET /api/swipes
// ---------------------------------------------------------------------------

describe('GET /api/swipes', () => {
  it('returns an empty array when no swipes exist', async () => {
    const res = await request('GET', '/api/swipes');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.swipes, []);
  });

  it('returns all recorded swipes in descending order', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'like' });
    await request('POST', '/api/swipes', { profileId: 'p_2', profileName: 'B', action: 'nope' });

    const res = await request('GET', '/api/swipes');
    assert.equal(res.status, 200);
    assert.equal(res.body.swipes.length, 2);
    // Most recent first
    assert.equal(res.body.swipes[0].profileId, 'p_2');
  });

  it('each swipe entry has the expected shape', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'superlike' });
    const res = await request('GET', '/api/swipes');
    const swipe = res.body.swipes[0];
    assert.ok(swipe.id);
    assert.ok(swipe.profileId);
    assert.ok(swipe.profileName);
    assert.ok(swipe.action);
    assert.ok(swipe.swipedAt);
  });
});

// ---------------------------------------------------------------------------
// GET /api/swipes/stats
// ---------------------------------------------------------------------------

describe('GET /api/swipes/stats', () => {
  it('returns zero counts when no swipes exist', async () => {
    const res = await request('GET', '/api/swipes/stats');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { like: 0, nope: 0, superlike: 0, total: 0 });
  });

  it('returns correct counts after mixed swipes', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'like' });
    await request('POST', '/api/swipes', { profileId: 'p_2', profileName: 'B', action: 'like' });
    await request('POST', '/api/swipes', { profileId: 'p_3', profileName: 'C', action: 'nope' });
    await request('POST', '/api/swipes', { profileId: 'p_4', profileName: 'D', action: 'superlike' });

    const res = await request('GET', '/api/swipes/stats');
    assert.equal(res.status, 200);
    assert.equal(res.body.like, 2);
    assert.equal(res.body.nope, 1);
    assert.equal(res.body.superlike, 1);
    assert.equal(res.body.total, 4);
  });
});

// ---------------------------------------------------------------------------
// 404
// ---------------------------------------------------------------------------

describe('Unknown routes', () => {
  it('returns 404 for an unknown path', async () => {
    const res = await request('GET', '/api/does-not-exist');
    assert.equal(res.status, 404);
  });
});

// ---------------------------------------------------------------------------
// Security: SQL injection
// ---------------------------------------------------------------------------

describe('Security — SQL injection', () => {
  it('stores SQL injection payload as literal text, does not execute it', async () => {
    const maliciousId = "1; DROP TABLE swipes;--";
    const res = await request('POST', '/api/swipes', {
      profileId: maliciousId,
      profileName: 'hacker',
      action: 'like',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.profileId, maliciousId);

    // Table still exists and is queryable
    const list = await request('GET', '/api/swipes');
    assert.equal(list.status, 200);
    assert.equal(list.body.swipes.length, 1);
  });

  it('handles SQL injection in profileName safely', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_safe',
      profileName: "Robert'); DROP TABLE swipes;--",
      action: 'nope',
    });
    assert.equal(res.status, 201);

    const stats = await request('GET', '/api/swipes/stats');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.total, 1);
  });
});

// ---------------------------------------------------------------------------
// Security: XSS payloads
// ---------------------------------------------------------------------------

describe('Security — XSS payloads', () => {
  it('accepts and returns XSS in profileName without execution context', async () => {
    const xss = '<script>alert(1)</script>';
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_xss',
      profileName: xss,
      action: 'like',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.profileName, xss);

    const list = await request('GET', '/api/swipes');
    assert.equal(list.body.swipes[0].profileName, xss);
  });

  it('accepts HTML entities in profileId', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: '<img src=x onerror=alert(1)>',
      profileName: 'Test',
      action: 'nope',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.profileId, '<img src=x onerror=alert(1)>');
  });
});

// ---------------------------------------------------------------------------
// Security: Type coercion and unexpected input types
// ---------------------------------------------------------------------------

describe('Security — type coercion', () => {
  it('rejects numeric profileId', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 12345,
      profileName: 'Test',
      action: 'like',
    });
    assert.equal(res.status, 400);
  });

  it('rejects array profileId', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: ['a', 'b'],
      profileName: 'Test',
      action: 'like',
    });
    assert.equal(res.status, 400);
  });

  it('rejects object profileName', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: { name: 'evil' },
      action: 'like',
    });
    assert.equal(res.status, 400);
  });

  it('rejects null action', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: 'Test',
      action: null,
    });
    assert.equal(res.status, 400);
  });

  it('rejects boolean profileId', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: true,
      profileName: 'Test',
      action: 'like',
    });
    assert.equal(res.status, 400);
  });
});

// ---------------------------------------------------------------------------
// Edge cases: empty/missing body
// ---------------------------------------------------------------------------

describe('Edge cases — request body', () => {
  it('returns 400 when body is completely empty object', async () => {
    const res = await request('POST', '/api/swipes', {});
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 when action is empty string', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: 'Test',
      action: '',
    });
    assert.equal(res.status, 400);
  });

  it('returns 400 when profileName is only whitespace', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: '   ',
      action: 'like',
    });
    assert.equal(res.status, 400);
  });

  it('accepts swipe without userId (userId is optional)', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: 'Alex',
      action: 'like',
    });
    assert.equal(res.status, 201);
  });

  it('matched field is always a boolean', async () => {
    const res = await request('POST', '/api/swipes', {
      profileId: 'p_1',
      profileName: 'Alex',
      action: 'like',
    });
    assert.equal(res.status, 201);
    assert.equal(typeof res.body.matched, 'boolean');
  });

  it('nope action never matches', async () => {
    // Run 20 nope swipes — none should match
    for (let i = 0; i < 20; i++) {
      const res = await request('POST', '/api/swipes', {
        profileId: `p_${i}`,
        profileName: 'Test',
        action: 'nope',
      });
      assert.equal(res.body.matched, false);
    }
  });
});

// ---------------------------------------------------------------------------
// GET /api/swipes — ordering and shape
// ---------------------------------------------------------------------------

describe('GET /api/swipes — extended', () => {
  it('swipedAt is a valid ISO 8601 timestamp', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'like' });
    const res = await request('GET', '/api/swipes');
    const ts = res.body.swipes[0].swipedAt;
    const parsed = new Date(ts);
    assert.ok(!isNaN(parsed.getTime()), `swipedAt "${ts}" is not a valid date`);
  });

  it('id is a positive integer', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'like' });
    const res = await request('GET', '/api/swipes');
    const id = res.body.swipes[0].id;
    assert.equal(typeof id, 'number');
    assert.ok(id > 0);
    assert.ok(Number.isInteger(id));
  });

  it('preserves insertion order across many swipes', async () => {
    for (let i = 1; i <= 5; i++) {
      await request('POST', '/api/swipes', {
        profileId: `p_${i}`,
        profileName: `User${i}`,
        action: 'like',
      });
    }
    const res = await request('GET', '/api/swipes');
    assert.equal(res.body.swipes.length, 5);
    // Newest first
    assert.equal(res.body.swipes[0].profileId, 'p_5');
    assert.equal(res.body.swipes[4].profileId, 'p_1');
  });
});

// ---------------------------------------------------------------------------
// GET /api/swipes/stats — edge cases
// ---------------------------------------------------------------------------

describe('GET /api/swipes/stats — extended', () => {
  it('counts only likes when no other actions exist', async () => {
    await request('POST', '/api/swipes', { profileId: 'p_1', profileName: 'A', action: 'like' });
    await request('POST', '/api/swipes', { profileId: 'p_2', profileName: 'B', action: 'like' });

    const res = await request('GET', '/api/swipes/stats');
    assert.equal(res.body.like, 2);
    assert.equal(res.body.nope, 0);
    assert.equal(res.body.superlike, 0);
    assert.equal(res.body.total, 2);
  });
});

// ---------------------------------------------------------------------------
// Push subscription endpoints
// ---------------------------------------------------------------------------

describe('POST /api/push/subscribe', () => {
  it('subscribes successfully with valid data', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'u_test_123',
      subscription: {
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
        keys: { p256dh: 'key1', auth: 'key2' },
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.message, 'Subscribed successfully.');
  });

  it('returns 400 when userId is missing', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      subscription: { endpoint: 'https://example.com' },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 when subscription is missing', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'u_test',
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 400 when subscription has no endpoint', async () => {
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'u_test',
      subscription: { keys: { p256dh: 'a', auth: 'b' } },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('replaces subscription on conflict (same userId)', async () => {
    await request('POST', '/api/push/subscribe', {
      userId: 'u_same',
      subscription: { endpoint: 'https://old.example.com' },
    });
    const res = await request('POST', '/api/push/subscribe', {
      userId: 'u_same',
      subscription: { endpoint: 'https://new.example.com' },
    });
    assert.equal(res.status, 201);
  });
});

describe('DELETE /api/push/subscribe', () => {
  it('unsubscribes successfully', async () => {
    await request('POST', '/api/push/subscribe', {
      userId: 'u_del',
      subscription: { endpoint: 'https://example.com' },
    });
    const res = await request('DELETE', '/api/push/subscribe', {
      userId: 'u_del',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.message, 'Unsubscribed successfully.');
  });

  it('returns 400 when userId is missing', async () => {
    const res = await request('DELETE', '/api/push/subscribe', {});
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  it('returns 200 even if userId was not subscribed', async () => {
    const res = await request('DELETE', '/api/push/subscribe', {
      userId: 'u_nonexistent',
    });
    assert.equal(res.status, 200);
  });
});

// ---------------------------------------------------------------------------
// GET /api/push/vapid-public-key
// ---------------------------------------------------------------------------

describe('GET /api/push/vapid-public-key', () => {
  it('returns a publicKey string', async () => {
    const res = await request('GET', '/api/push/vapid-public-key');
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.publicKey, 'string');
    assert.ok(res.body.publicKey.length > 0);
  });
});
