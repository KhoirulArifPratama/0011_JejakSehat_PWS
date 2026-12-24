const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_ACCESS_SECRET = "unit-test-access-secret-0123456789abcdef";
process.env.JWT_REFRESH_SECRET = "unit-test-refresh-secret-0123456789abcdef";

const tokenUtils = require("../utils/token");
const createChatRateLimit = require("../middleware/chatRateLimit");

test("access token berisi id + role dan berlaku 15 menit", () => {
  const token = tokenUtils.accessToken({ id: 7, role: "PASIEN" });
  const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

  assert.equal(decoded.id, 7);
  assert.equal(decoded.role, "PASIEN");
  assert.equal(decoded.exp - decoded.iat, 15 * 60);
  assert.equal(decoded.password_hash, undefined);
  assert.equal(tokenUtils.ACCESS_TOKEN_TTL, "15m");
});

test("refresh token hanya berisi id dan berlaku 7 hari", () => {
  const token = tokenUtils.refreshToken({ id: 7, role: "ADMIN" });
  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

  assert.equal(decoded.id, 7);
  assert.equal(decoded.role, undefined);
  assert.equal(decoded.exp - decoded.iat, 7 * 24 * 60 * 60);
  assert.equal(tokenUtils.REFRESH_TOKEN_TTL, "7d");
  assert.equal(tokenUtils.REFRESH_TOKEN_TTL_MS, 7 * 24 * 60 * 60 * 1000);
});

test("hashToken menghasilkan SHA-256 deterministik dan bukan token asli", () => {
  const token = "contoh.refresh.token";
  const hashed = tokenUtils.hashToken(token);

  assert.match(hashed, /^[a-f0-9]{64}$/);
  assert.equal(hashed, tokenUtils.hashToken(token));
  assert.notEqual(hashed, token);
});

test("assertSecrets menolak secret kosong atau masih placeholder ganti_", () => {
  const original = {
    access: process.env.JWT_ACCESS_SECRET,
    refresh: process.env.JWT_REFRESH_SECRET
  };

  try {
    assert.doesNotThrow(() => tokenUtils.assertSecrets());

    process.env.JWT_ACCESS_SECRET = "ganti_access_secret_acak_minimal_32_karakter";
    assert.throws(() => tokenUtils.assertSecrets(), /JWT_ACCESS_SECRET/);

    process.env.JWT_ACCESS_SECRET = "";
    assert.throws(() => tokenUtils.assertSecrets(), /JWT_ACCESS_SECRET/);

    process.env.JWT_ACCESS_SECRET = original.access;
    process.env.JWT_REFRESH_SECRET = "ganti_refresh_secret_acak_minimal_32_karakter";
    assert.throws(() => tokenUtils.assertSecrets(), /JWT_ACCESS_SECRET/);

    delete process.env.JWT_REFRESH_SECRET;
    assert.throws(() => tokenUtils.assertSecrets(), /JWT_ACCESS_SECRET/);
  } finally {
    process.env.JWT_ACCESS_SECRET = original.access;
    process.env.JWT_REFRESH_SECRET = original.refresh;
  }
});

test("rate limit chatbot menolak permintaan berlebih dengan 429 + Retry-After", () => {
  const limiter = createChatRateLimit({ windowMs: 60000, max: 2 });
  const makeRes = () => {
    const res = {
      statusCode: 200,
      headers: {},
      payload: null,
      set(key, value) {
        this.headers[key] = value;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.payload = body;
        return this;
      }
    };
    return res;
  };

  let nextCalls = 0;
  const next = () => {
    nextCalls += 1;
  };

  const req = { ip: "10.0.0.1" };
  limiter(req, makeRes(), next);
  limiter(req, makeRes(), next);
  assert.equal(nextCalls, 2);

  const blocked = makeRes();
  limiter(req, blocked, next);
  assert.equal(nextCalls, 2);
  assert.equal(blocked.statusCode, 429);
  assert.match(blocked.payload.message, /Terlalu banyak pesan/);
  assert.ok(Number(blocked.headers["Retry-After"]) >= 1);

  // IP lain tidak terpengaruh.
  const other = makeRes();
  limiter({ ip: "10.0.0.2" }, other, next);
  assert.equal(nextCalls, 3);
});
