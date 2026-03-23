/**
 * Partition tests for server.js (AI-Tinder backend)
 *
 * Partitions covered:
 *  1. POST /api/likes  — action type (like, superlike, invalid, missing fields)
 *  2. POST /api/likes  — duplicate profileId (no double match)
 *  3. GET  /api/matches — no matches, new matches, already-delivered, ?all=true
 *  4. Match probability — matched flag is always a boolean; ~40% true over many runs
 *  5. DELETE /api/likes/:id — existing vs non-existing id
 */

const path = require("path");
const fs = require("fs");
const request = require("supertest");

// Use a temp DB so tests never touch the real tinder.db
const TEST_DB = path.join(__dirname, "test_tinder.db");
process.env.DB_PATH = TEST_DB;

// Load the app AFTER setting DB_PATH
const app = require("./server");

// ─── Setup / teardown ────────────────────────────────────────────────────────

beforeAll(() => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  // Re-require to get fresh DB with the test path
  jest.resetModules();
});

afterAll((done) => {
  setTimeout(() => {
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    done();
  }, 300);
});

// ─── Helper ──────────────────────────────────────────────────────────────────

let _id = 0;
function postLike(overrides = {}) {
  const body = {
    profileId: `test_${Date.now()}_${++_id}`,
    name: "TestUser",
    action: "like",
    img: "",
    tags: [],
    ...overrides,
  };
  return request(app).post("/api/likes").send(body);
}

// =============================================================================
// PARTITION 1 — Action type
// =============================================================================
describe("POST /api/likes — action type partitions", () => {

  test("P1a: action='like' → HTTP 201, ok:true", async () => {
    const res = await postLike({ action: "like" });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.action).toBe("like");
  });

  test("P1b: action='superlike' → HTTP 201, ok:true", async () => {
    const res = await postLike({ action: "superlike" });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.action).toBe("superlike");
  });

  test("P1c: action='reject' (invalid value) → HTTP 400", async () => {
    const res = await postLike({ action: "reject" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test("P1d: action='LIKE' (wrong case) → HTTP 400", async () => {
    const res = await postLike({ action: "LIKE" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test("P1e: action missing entirely → HTTP 400", async () => {
    const res = await request(app)
      .post("/api/likes")
      .send({ profileId: "p_no_action", name: "Bob" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test("P1f: profileId missing → HTTP 400", async () => {
    const res = await request(app)
      .post("/api/likes")
      .send({ name: "Bob", action: "like" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test("P1g: empty body → HTTP 400", async () => {
    const res = await request(app).post("/api/likes").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });
});

// =============================================================================
// PARTITION 2 — Match probability
// =============================================================================
describe("POST /api/likes — matched flag", () => {

  test("P2a: response always contains a boolean matched field", async () => {
    const res = await postLike({ action: "like" });
    expect(res.status).toBe(201);
    expect(typeof res.body.matched).toBe("boolean");
  });

  test("P2b: over 20 unique likes, matched is sometimes true and sometimes false", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        postLike({ profileId: `prob_${Date.now()}_${i}`, action: "like" })
      )
    );
    const flags = results.map((r) => r.body.matched);
    expect(flags.every((v) => typeof v === "boolean")).toBe(true);
    // With 20 samples and p=0.4, the probability all are false is (0.6)^20 ≈ 0.004
    expect(flags.some((v) => v === true)).toBe(true);
    expect(flags.some((v) => v === false)).toBe(true);
  });
});

// =============================================================================
// PARTITION 3 — Duplicate profileId
// =============================================================================
describe("POST /api/likes — duplicate profileId guard", () => {

  test("P3: sending the same profileId twice returns matched:false on the second call", async () => {
    const profileId = `dup_${Date.now()}`;

    // Force a match on first call
    const spy = jest.spyOn(Math, "random").mockReturnValue(0.1); // 0.1 < 0.4 → match
    const first = await postLike({ profileId, action: "like" });
    spy.mockRestore();

    expect(first.body.matched).toBe(true);

    // Second call with same profileId — match already exists, should NOT re-match
    const second = await postLike({ profileId, action: "like" });
    expect(second.status).toBe(201);
    expect(second.body.matched).toBe(false);
  });
});

// =============================================================================
// PARTITION 4 — GET /api/matches polling
// =============================================================================
describe("GET /api/matches — poll partitions", () => {

  beforeEach(async () => {
    // Drain any pre-existing undelivered matches before each test
    await request(app).get("/api/matches");
  });

  test("P4a: no new matches → newMatches is []", async () => {
    const res = await request(app).get("/api/matches");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.newMatches).toEqual([]);
  });

  test("P4b: after a forced-match like, poll returns that match", async () => {
    const profileId = `poll_${Date.now()}`;
    const spy = jest.spyOn(Math, "random").mockReturnValue(0.1);
    await postLike({ profileId, name: "PollUser", action: "like" });
    spy.mockRestore();

    const res = await request(app).get("/api/matches");
    expect(res.status).toBe(200);
    const found = res.body.newMatches.find((m) => m.profile_id === profileId);
    expect(found).toBeDefined();
    expect(found.name).toBe("PollUser");
  });

  test("P4c: second poll after delivery → newMatches is [] (already delivered)", async () => {
    const profileId = `deliver_${Date.now()}`;
    const spy = jest.spyOn(Math, "random").mockReturnValue(0.1);
    await postLike({ profileId, action: "like" });
    spy.mockRestore();

    await request(app).get("/api/matches"); // first poll — marks delivered
    const second = await request(app).get("/api/matches");
    expect(second.body.newMatches).toEqual([]);
  });

  test("P4d: ?all=true returns all matches but does NOT mark them delivered", async () => {
    const profileId = `all_${Date.now()}`;
    const spy = jest.spyOn(Math, "random").mockReturnValue(0.1);
    await postLike({ profileId, action: "superlike" });
    spy.mockRestore();

    // Debug call — should NOT consume the match
    const debug = await request(app).get("/api/matches?all=true");
    expect(debug.status).toBe(200);
    const foundInDebug = debug.body.newMatches.find((m) => m.profile_id === profileId);
    expect(foundInDebug).toBeDefined();

    // Normal poll should still return the match (wasn't marked delivered)
    const normal = await request(app).get("/api/matches");
    const foundInNormal = normal.body.newMatches.find((m) => m.profile_id === profileId);
    expect(foundInNormal).toBeDefined();
  });
});

// =============================================================================
// PARTITION 5 — DELETE /api/likes/:id
// =============================================================================
describe("DELETE /api/likes/:id", () => {

  test("P5a: deleting an existing like → ok:true, removed:true", async () => {
    const profileId = `del_exists_${Date.now()}`;
    await postLike({ profileId, action: "like" });

    const res = await request(app).delete(`/api/likes/${profileId}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.removed).toBe(true);
  });

  test("P5b: deleting a non-existing like → ok:true, removed:false", async () => {
    const res = await request(app).delete("/api/likes/nonexistent_xyz_999");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.removed).toBe(false);
  });

  test("P5c: after deletion, GET /api/likes no longer contains the profile", async () => {
    const profileId = `del_verify_${Date.now()}`;
    await postLike({ profileId, action: "like" });
    await request(app).delete(`/api/likes/${profileId}`);

    const res = await request(app).get("/api/likes");
    const found = res.body.likes.find((l) => l.profile_id === profileId);
    expect(found).toBeUndefined();
  });
});
