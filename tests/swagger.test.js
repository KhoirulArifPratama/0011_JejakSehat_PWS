// Smoke test dokumentasi OpenAPI, keamanan route, dan UI chatbot tanpa database sungguhan.
const assert = require("node:assert/strict");
const test = require("node:test");
const path = require("node:path");

process.env.NODE_ENV = "development";
process.env.JWT_ACCESS_SECRET = "test-access-secret-yang-cukup-panjang-untuk-unit-test";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-yang-cukup-panjang-untuk-unit-test";
process.env.DB_HOST = "127.0.0.1";
process.env.DB_NAME = "jejaksehat_smoke_test";
delete process.env.POSTGRES_URL;
delete process.env.CHAT_LLM_API_KEY;
delete process.env.CHAT_LLM_API_URL;

let databaseCalls = 0;

// Ganti config/db agar tidak ada koneksi database sungguhan saat smoke test.
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    connectDatabase: async () => {
      databaseCalls += 1;
    },
    isDatabaseReady: () => false
  }
};

const app = require("../index");
const apiRouter = require("../routes/api");
const chatRouter = require("../routes/chat");
const swaggerDocument = require("../docs/openapi.json");

function documentedOperations(spec) {
  return Object.entries(spec.paths).flatMap(([routePath, ops]) =>
    Object.keys(ops)
      .filter(method => ["get", "post", "put", "patch", "delete"].includes(method))
      .map(method => `${method.toUpperCase()} ${routePath}`)
  );
}

function actualOperations(router, prefix = "") {
  return router.stack
    .filter(layer => layer.route)
    .flatMap(layer =>
      Object.keys(layer.route.methods).map(method => {
        const fullPath = `${prefix}${layer.route.path.replace(/:(\w+)/g, "{$1}")}`;
        return `${method.toUpperCase()} ${fullPath.length > 1 ? fullPath.replace(/\/$/, "") : fullPath}`;
      })
    );
}

function verifyRefs(spec, value) {
  if (!value || typeof value !== "object") return;
  if (value.$ref) {
    const name = value.$ref.split("/").pop();
    assert.ok(spec.components.schemas[name], `Schema $ref tidak ditemukan: ${value.$ref}`);
  }
  for (const child of Object.values(value)) verifyRefs(spec, child);
}

test("OpenAPI sinkron dengan seluruh route terdaftar", async () => {
  const spec = swaggerDocument;
  assert.equal(spec.openapi, "3.0.3");
  assert.equal(spec.servers[0].url, "/api");
  assert.ok(spec.info.title.includes("JejakSehat"));
  assert.equal(spec.components.securitySchemes.bearerAuth.scheme, "bearer");
  assert.equal(spec.components.securitySchemes.bearerAuth.bearerFormat, "JWT");

  const documented = documentedOperations(spec);
  const actual = [
    "GET /health",
    ...actualOperations(apiRouter),
    ...actualOperations(chatRouter, "/chat")
  ];

  assert.equal(new Set(documented).size, documented.length, "Ada operasi OpenAPI duplikat");
  assert.equal(new Set(actual).size, actual.length, "Ada route Express duplikat");
  assert.deepEqual([...documented].sort(), [...actual].sort());
  assert.equal(documented.length, 30);

  verifyRefs(spec, spec);

  // Setiap operasi memiliki operationId unik, tag terdaftar, dan respons minimal 200/201.
  const operationIds = [];
  const tags = new Set(spec.tags.map(tag => tag.name));
  for (const [routePath, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      assert.ok(op.summary, `${method.toUpperCase()} ${routePath} tanpa summary`);
      assert.ok(op.operationId, `${method.toUpperCase()} ${routePath} tanpa operationId`);
      operationIds.push(op.operationId);
      for (const tag of op.tags || []) assert.ok(tags.has(tag), `Tag tidak dikenal: ${tag}`);
      assert.ok(op.responses && Object.keys(op.responses).length > 0);
      const successStatus = Object.keys(op.responses).find(code => /^2\d\d$/.test(code));
      assert.ok(successStatus, `${method.toUpperCase()} ${routePath} tanpa respons sukses 2xx`);
    }
  }
  assert.equal(new Set(operationIds).size, operationIds.length, "operationId harus unik");

  // Route publik, opsional, dan terproteksi memakai skema keamanan yang benar.
  const publicPaths = ["/health", "/auth/register", "/auth/login", "/auth/refresh"];
  const optionalPaths = ["/chat", "/chat/suggestions"];
  for (const [routePath, ops] of Object.entries(spec.paths)) {
    for (const op of Object.values(ops)) {
      if (publicPaths.includes(routePath)) {
        assert.deepEqual(op.security, [], routePath);
        if (routePath === "/health") {
          assert.equal(op.requestBody, undefined, "/health tidak memerlukan request body");
        }
      } else if (optionalPaths.includes(routePath)) {
        assert.deepEqual(op.security, [{}, { bearerAuth: [] }], routePath);
      } else {
        assert.deepEqual(op.security, [{ bearerAuth: [] }], `${routePath} harus terproteksi Bearer`);
      }
    }
  }
});

test("HTTP: docs, UI chatbot, health, chat publik, dan endpoint terproteksi", async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    // Health & root tidak menyentuh database.
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { service: "JejakSehat API", status: "ok" });

    const root = await fetch(`${base}/`);
    assert.equal(root.status, 200);
    const rootBody = await root.json();
    assert.equal(rootBody.docs, "/api-docs");
    assert.equal(rootBody.chatbot, "/chat");

    // Swagger UI dan dokumen OpenAPI.
    const docsPage = await fetch(`${base}/api-docs`);
    assert.equal(docsPage.status, 200);
    assert.match(await docsPage.text(), /SwaggerUIBundle/);

    const specRes = await fetch(`${base}/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.equal(spec.openapi, "3.0.3");
    assert.equal(documentedOperations(spec).length, 30);

    // UI chatbot statis.
    const chatPage = await fetch(`${base}/chat`);
    assert.equal(chatPage.status, 200);
    const chatHtml = await chatPage.text();
    assert.match(chatHtml, /JejakSehat Assistant/);
    assert.match(chatHtml, /\/chat\.js/);

    const chatCss = await fetch(`${base}/chat.css`);
    assert.equal(chatCss.status, 200);
    assert.match(chatCss.headers.get("content-type"), /text\/css/);

    const chatJs = await fetch(`${base}/chat.js`);
    assert.equal(chatJs.status, 200);
    assert.match(await chatJs.text(), /\/api\/chat/);

    // Chatbot publik tetap menjawab walau database belum siap (route sebelum middleware DB).
    assert.equal(databaseCalls, 0);
    const chat = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Tips meredakan demam", session_id: "sesi-smoke-0001" })
    });
    assert.equal(chat.status, 200);
    const chatBody = await chat.json();
    assert.equal(chatBody.intent, "health_demam");
    assert.equal(chatBody.source, "rule");
    assert.equal(chatBody.session_id, "sesi-smoke-0001");
    assert.match(chatBody.reply, /bukan diagnosis medis/i);
    assert.ok(Array.isArray(chatBody.suggestions) && chatBody.suggestions.length > 0);
    assert.equal(databaseCalls, 0);

    const suggestions = await fetch(`${base}/api/chat/suggestions`);
    assert.equal(suggestions.status, 200);
    assert.ok((await suggestions.json()).suggestions.includes("Apa itu JejakSehat?"));

    const badChat = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "" })
    });
    assert.equal(badChat.status, 422);
    assert.equal((await badChat.json()).message, "Pesan wajib diisi (1-500 karakter)");

    const badSession = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "halo", session_id: "x" })
    });
    assert.equal(badSession.status, 422);
    assert.match((await badSession.json()).message, /session_id tidak valid/);

    // Riwayat chat wajib login.
    const historyNoAuth = await fetch(`${base}/api/chat/history`);
    assert.equal(historyNoAuth.status, 401);
    assert.equal((await historyNoAuth.json()).message, "Authorization Bearer token wajib diisi");

    // Endpoint CRUD terproteksi: middleware DB jalan, lalu ditolak 401 tanpa token.
    for (const [method, route] of [
      ["GET", "/api/anggota"],
      ["POST", "/api/anggota"],
      ["GET", "/api/riwayat"],
      ["GET", "/api/kunjungan"],
      ["GET", "/api/dokumen"],
      ["GET", "/api/faskes"],
      ["POST", "/api/faskes"],
      ["POST", "/api/auth/logout"],
      ["GET", "/api/auth/me"]
    ]) {
      const response = await fetch(`${base}${route}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "GET" ? undefined : "{}"
      });
      assert.equal(response.status, 401, `${method} ${route}`);
      assert.match((await response.json()).message, /Bearer token/);
    }

    // Token tidak valid juga ditolak 401.
    const invalidToken = await fetch(`${base}/api/anggota`, {
      headers: { Authorization: "Bearer token-palsu" }
    });
    assert.equal(invalidToken.status, 401);
    assert.equal((await invalidToken.json()).message, "Access token tidak valid atau kedaluwarsa");

    // Skema Authorization salah.
    const wrongScheme = await fetch(`${base}/api/anggota`, {
      headers: { Authorization: "Basic abc" }
    });
    assert.equal(wrongScheme.status, 401);

    // JSON rusak -> 400.
    const badJson = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{rusak"
    });
    assert.equal(badJson.status, 400);
    assert.equal((await badJson.json()).message, "Format JSON tidak valid");

    // Endpoint tidak dikenal -> 404.
    const notFound = await fetch(`${base}/api/tidak-ada`);
    assert.equal(notFound.status, 404);
    assert.equal((await notFound.json()).message, "Endpoint tidak ditemukan");

    // Pastikan middleware DB memang dipanggil untuk route /api selain chat.
    assert.ok(databaseCalls >= 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test("OpenAPI memiliki dokumentasi lengkap untuk setiap fitur wajib", () => {
  const schemaNames = Object.keys(swaggerDocument.components.schemas);
  for (const name of [
    "User",
    "LoginRequest",
    "LoginResponse",
    "RefreshRequest",
    "Anggota",
    "AnggotaRequest",
    "Riwayat",
    "RiwayatCreateRequest",
    "Kunjungan",
    "KunjunganCreateRequest",
    "Dokumen",
    "DokumenCreateRequest",
    "Faskes",
    "FaskesRequest",
    "ChatRequest",
    "ChatResponse",
    "ChatHistoryResponse"
  ]) {
    assert.ok(schemaNames.includes(name), `Schema ${name} belum ada`);
  }

  // Semua endpoint yang punya body JSON mendefinisikan schema request.
  for (const [routePath, ops] of Object.entries(swaggerDocument.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      if (["post", "put", "patch"].includes(method) && !["/auth/logout"].includes(routePath)) {
        assert.ok(op.requestBody, `${method.toUpperCase()} ${routePath} tanpa requestBody`);
      }
    }
  }
});
