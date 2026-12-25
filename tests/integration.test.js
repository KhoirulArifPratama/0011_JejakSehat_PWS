/*
 * Integration test end-to-end memakai PostgreSQL sungguhan.
 * Jalankan: npm run test:db   (butuh env DB_HOST, DB_PORT, DB_USER, DB_PASSWORD/DB_PASS)
 *
 * Test membuat database sementara `jejaksehat_test_<pid>_<timestamp>`,
 * menjalankan seluruh alur API + chatbot, lalu menghapus database tersebut.
 * Database utama (DB_NAME) tidak pernah disentuh.
 */
require("dotenv").config();

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const { Client } = require("pg");

const dbName = `jejaksehat_test_${process.pid}_${Date.now()}`;
const pgConnection = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? ""
};

process.env.NODE_ENV = "development";
process.env.DB_NAME = dbName;
process.env.DB_DIALECT = "postgres";
process.env.JWT_ACCESS_SECRET = "integration-test-access-secret-0123456789abcdef";
process.env.JWT_REFRESH_SECRET = "integration-test-refresh-secret-0123456789abcdef";
process.env.CHAT_RATE_LIMIT_MAX = "1000";
delete process.env.POSTGRES_URL;
delete process.env.CHAT_LLM_API_KEY;
delete process.env.CHAT_LLM_API_URL;

let app;
let db;
let server;
let base;

const ctx = {
  patient: null,
  patient2: null,
  admin: null,
  tokens: {},
  anggotaSiti: null,
  anggotaAndi: null,
  anggotaSari: null,
  faskesDago: null,
  faskesHasan: null,
  riwayatAlergi: null,
  riwayatPenyakit: null,
  kunjungan1: null,
  kunjungan2: null,
  dokumen1: null
};

async function api(method, path, options = {}) {
  const headers = {};
  if (options.body !== undefined || options.raw !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body:
      options.raw !== undefined
        ? options.raw
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined
  });

  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch (error) {
    body = null;
  }

  return { status: response.status, body, text };
}

async function registerAndLogin({ nama, email, password }) {
  const registered = await api("POST", "/api/auth/register", {
    body: { nama, email, password }
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.body));

  const loggedIn = await api("POST", "/api/auth/login", {
    body: { email, password }
  });
  assert.equal(loggedIn.status, 200, JSON.stringify(loggedIn.body));

  return {
    user: registered.body,
    ...loggedIn.body
  };
}

before(async () => {
  // 1. Buat database sementara lewat koneksi maintenance `postgres`.
  const maintenance = new Client({ ...pgConnection, database: "postgres" });
  await maintenance.connect();
  try {
    await maintenance.query(`CREATE DATABASE "${dbName}"`);
  } finally {
    await maintenance.end();
  }

  // 2. Muat app & model setelah DB_NAME diarahkan ke database sementara.
  app = require("../index");
  db = require("../models");

  await db.sequelize.authenticate();
  await db.sequelize.sync();

  // 3. Akun admin dibuat langsung (tidak ada endpoint publik untuk membuat ADMIN).
  const password_hash = await bcrypt.hash("Admin12345", 10);
  ctx.admin = await db.User.create({
    nama: "Admin JejakSehat",
    email: "admin@test.local",
    password_hash,
    role: "ADMIN"
  });

  // 4. Jalankan HTTP server di port acak.
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  try {
    if (server) await new Promise(resolve => server.close(resolve));
  } catch (error) {
    /* abaikan */
  }

  try {
    if (db) await db.sequelize.close();
  } catch (error) {
    /* abaikan */
  }

  const maintenance = new Client({ ...pgConnection, database: "postgres" });
  try {
    await maintenance.connect();
    await maintenance.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [dbName]
    );
    await maintenance.query(`DROP DATABASE IF EXISTS "${dbName}"`);
  } catch (error) {
    console.error("Gagal menghapus database uji:", error.message);
  } finally {
    await maintenance.end().catch(() => {});
  }
});

test("A. Registrasi, login, refresh token, logout, dan proteksi JWT", async () => {
  const health = await api("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.status, "ok");

  const invalid = await api("POST", "/api/auth/register", {
    body: { nama: "Al", email: "bukan-email", password: "123" }
  });
  assert.equal(invalid.status, 422);
  assert.equal(
    invalid.body.message,
    "Nama minimal 3 karakter, email valid, dan password minimal 8 karakter"
  );

  const budi = await registerAndLogin({
    nama: "Budi Sehat",
    email: "Budi@Example.com",
    password: "Budi12345"
  });
  ctx.patient = budi.user;
  ctx.tokens.patient = budi.access_token;
  ctx.tokens.patientRefresh = budi.refresh_token;
  assert.equal(budi.user.role, "PASIEN");
  assert.equal(budi.user.email, "budi@example.com");
  assert.equal(budi.user.password_hash, undefined);
  assert.ok(budi.access_token && budi.refresh_token);
  assert.equal(budi.user.email, "budi@example.com");

  const duplicate = await api("POST", "/api/auth/register", {
    body: { nama: "Budi Lain", email: "budi@example.com", password: "Budi12345" }
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.message, "Email sudah terdaftar");

  const badEmail = await api("POST", "/api/auth/login", {
    body: { email: "bukan-email", password: "Budi12345" }
  });
  assert.equal(badEmail.status, 422);
  assert.equal(badEmail.body.message, "Format email tidak valid");

  const shortPass = await api("POST", "/api/auth/login", {
    body: { email: "budi@example.com", password: "123" }
  });
  assert.equal(shortPass.status, 422);
  assert.equal(shortPass.body.message, "Password minimal 8 karakter");

  const wrongPass = await api("POST", "/api/auth/login", {
    body: { email: "budi@example.com", password: "SalahSekali123" }
  });
  assert.equal(wrongPass.status, 401);
  assert.equal(wrongPass.body.message, "Email atau password salah");

  const me = await api("GET", "/api/auth/me", { token: ctx.tokens.patient });
  assert.equal(me.status, 200);
  assert.deepEqual(
    { id: me.body.id, nama: me.body.nama, email: me.body.email, role: me.body.role },
    { id: ctx.patient.id, nama: "Budi Sehat", email: "budi@example.com", role: "PASIEN" }
  );
  assert.equal(me.body.password_hash, undefined);

  assert.equal((await api("GET", "/api/auth/me")).status, 401);

  // Refresh token: wajib ada, valid, dan tersimpan sebagai hash (bukan plaintext).
  const refreshEmpty = await api("POST", "/api/auth/refresh", { body: {} });
  assert.equal(refreshEmpty.status, 401);
  assert.equal(refreshEmpty.body.message, "Refresh token wajib diisi");

  const refreshBad = await api("POST", "/api/auth/refresh", {
    body: { refresh_token: "token.tidak.valid" }
  });
  assert.equal(refreshBad.status, 401);
  assert.equal(refreshBad.body.message, "Refresh token kedaluwarsa atau tidak valid");

  const storedTokens = await db.RefreshToken.findAll({ where: { user_id: ctx.patient.id } });
  assert.equal(storedTokens.length, 1);
  assert.notEqual(storedTokens[0].token_hash, ctx.tokens.patientRefresh);
  assert.match(storedTokens[0].token_hash, /^[a-f0-9]{64}$/);
  assert.equal(storedTokens[0].revoked, false);

  const refreshed = await api("POST", "/api/auth/refresh", {
    body: { refresh_token: ctx.tokens.patientRefresh }
  });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.body.access_token);
  ctx.tokens.patient = refreshed.body.access_token;

  const meAgain = await api("GET", "/api/auth/me", { token: ctx.tokens.patient });
  assert.equal(meAgain.status, 200);

  const logout = await api("POST", "/api/auth/logout", { token: ctx.tokens.patient });
  assert.equal(logout.status, 200);
  assert.equal(logout.body.message, "Logout berhasil");

  // Refresh token yang sudah dicabut tidak dapat dipakai lagi.
  const refreshAfterLogout = await api("POST", "/api/auth/refresh", {
    body: { refresh_token: ctx.tokens.patientRefresh }
  });
  assert.equal(refreshAfterLogout.status, 401);

  // Login ulang untuk alur berikutnya.
  const relogin = await api("POST", "/api/auth/login", {
    body: { email: "budi@example.com", password: "Budi12345" }
  });
  assert.equal(relogin.status, 200);
  ctx.tokens.patient = relogin.body.access_token;
  ctx.tokens.patientRefresh = relogin.body.refresh_token;

  // Pasien kedua untuk uji isolasi kepemilikan data.
  const sari = await registerAndLogin({
    nama: "Sari Sehat",
    email: "sari@example.com",
    password: "Sari12345"
  });
  ctx.patient2 = sari.user;
  ctx.tokens.patient2 = sari.access_token;
});

test("B. Role-based access: ADMIN kelola faskes, PASIEN hanya data medis", async () => {
  const adminLogin = await api("POST", "/api/auth/login", {
    body: { email: "admin@test.local", password: "Admin12345" }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, "ADMIN");
  ctx.tokens.admin = adminLogin.body.access_token;

  // Admin tidak boleh membaca data medis pasien.
  for (const route of ["/api/anggota", "/api/riwayat", "/api/kunjungan", "/api/dokumen"]) {
    const response = await api("GET", route, { token: ctx.tokens.admin });
    assert.equal(response.status, 403, route);
    assert.equal(response.body.message, "Akses data medis hanya untuk pasien");
  }

  // Pasien tidak boleh mengelola faskes.
  const patientCreateFaskes = await api("POST", "/api/faskes", {
    token: ctx.tokens.patient,
    body: { nama: "Klinik Liar", jenis: "KLINIK", kota: "Bandung" }
  });
  assert.equal(patientCreateFaskes.status, 403);
  assert.equal(patientCreateFaskes.body.message, "Akses Admin diperlukan");

  const missing = await api("POST", "/api/faskes", {
    token: ctx.tokens.admin,
    body: { nama: "" }
  });
  assert.equal(missing.status, 422);
  assert.equal(missing.body.message, "Nama dan jenis wajib diisi");

  for (const telepon of ["0812abc", "(022) 555-123"]) {
    const badPhone = await api("POST", "/api/faskes", {
      token: ctx.tokens.admin,
      body: { nama: "Klinik Telepon", jenis: "KLINIK", kota: "Bandung", telepon }
    });
    assert.equal(badPhone.status, 422, telepon);
    assert.equal(badPhone.body.message, "Format telepon tidak valid");
  }

  const dago = await api("POST", "/api/faskes", {
    token: ctx.tokens.admin,
    body: {
      nama: "Puskesmas Dago",
      jenis: "PUSKESMAS",
      alamat: "Jl. Ir. H. Juanda No. 1",
      kota: "Bandung",
      telepon: "022-2501234"
    }
  });
  assert.equal(dago.status, 201, JSON.stringify(dago.body));
  assert.equal(dago.body.nama, "Puskesmas Dago");
  assert.ok(dago.body.id);
  ctx.faskesDago = dago.body;

  // Duplikat dicek case-insensitive berdasarkan nama + kota.
  const dupe = await api("POST", "/api/faskes", {
    token: ctx.tokens.admin,
    body: { nama: "puskesmas dago", jenis: "KLINIK", kota: "BANDUNG" }
  });
  assert.equal(dupe.status, 409);
  assert.equal(dupe.body.message, "Faskes dengan nama dan kota tersebut sudah terdaftar");

  const hasan = await api("POST", "/api/faskes", {
    token: ctx.tokens.admin,
    body: {
      nama: "RSUD Hasan Sadikin",
      jenis: "RUMAH_SAKIT",
      alamat: "Jl. Pasteur No. 38",
      kota: "Bandung",
      telepon: "022-2032020"
    }
  });
  assert.equal(hasan.status, 201);
  ctx.faskesHasan = hasan.body;

  // Semua role (pasien) boleh melihat daftar faskes + filter q & jenis.
  const listAll = await api("GET", "/api/faskes?q=Bandung", { token: ctx.tokens.patient });
  assert.equal(listAll.status, 200);
  assert.equal(listAll.body.length, 2);

  const listByJenis = await api("GET", "/api/faskes?jenis=PUSKESMAS", {
    token: ctx.tokens.patient
  });
  assert.equal(listByJenis.status, 200);
  assert.equal(listByJenis.body.length, 1);
  assert.equal(listByJenis.body[0].nama, "Puskesmas Dago");

  const listByNama = await api("GET", "/api/faskes?q=hasan", { token: ctx.tokens.admin });
  assert.equal(listByNama.status, 200);
  assert.equal(listByNama.body.length, 1);

  const noAuth = await api("GET", "/api/faskes");
  assert.equal(noAuth.status, 401);

  const updated = await api("PUT", `/api/faskes/${ctx.faskesDago.id}`, {
    token: ctx.tokens.admin,
    body: {
      nama: "Puskesmas Dago",
      jenis: "PUSKESMAS",
      alamat: "Jl. Ir. H. Juanda No. 10",
      kota: "Bandung",
      telepon: "022-2509999"
    }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.message, "Faskes diperbarui");
  ctx.faskesDago.alamat = "Jl. Ir. H. Juanda No. 10";
  ctx.faskesDago.telepon = "022-2509999";

  const conflictUpdate = await api("PUT", `/api/faskes/${ctx.faskesHasan.id}`, {
    token: ctx.tokens.admin,
    body: { nama: "Puskesmas Dago", jenis: "RUMAH_SAKIT", kota: "bandung" }
  });
  assert.equal(conflictUpdate.status, 409);

  const notFoundUpdate = await api("PUT", "/api/faskes/999999", {
    token: ctx.tokens.admin,
    body: { nama: "Faskes Fiktif", jenis: "KLINIK", kota: "Bandung" }
  });
  assert.equal(notFoundUpdate.status, 404);
  assert.equal(notFoundUpdate.body.message, "Faskes tidak ditemukan");

  const notFoundDelete = await api("DELETE", "/api/faskes/999999", {
    token: ctx.tokens.admin
  });
  assert.equal(notFoundDelete.status, 404);

  const patientDelete = await api("DELETE", `/api/faskes/${ctx.faskesDago.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(patientDelete.status, 403);
});

test("C. CRUD anggota keluarga, validasi, pencarian, dan isolasi pengguna", async () => {
  const noAuth = await api("GET", "/api/anggota");
  assert.equal(noAuth.status, 401);

  const missing = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "A" }
  });
  assert.equal(missing.status, 422);
  assert.equal(missing.body.message, "Nama dan hubungan wajib diisi");

  const future = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Calon Bayi", hubungan: "ANAK", tanggal_lahir: "2999-01-01" }
  });
  assert.equal(future.status, 422);
  assert.equal(future.body.message, "Tanggal lahir tidak boleh di masa depan");

  const badDate = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Calon Bayi", hubungan: "ANAK", tanggal_lahir: "2024-02-30" }
  });
  assert.equal(badDate.status, 422);
  assert.equal(badDate.body.message, "Tanggal lahir tidak boleh di masa depan");

  const tall = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Raksasa", hubungan: "LAINNYA", tinggi_cm: 300 }
  });
  assert.equal(tall.status, 422);
  assert.equal(tall.body.message, "Tinggi harus 30 sampai 250 cm");

  const heavy = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Si Berat", hubungan: "LAINNYA", berat_kg: 301 }
  });
  assert.equal(heavy.status, 422);
  assert.equal(heavy.body.message, "Berat harus 1 sampai 300 kg");

  const badGender = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Siti", hubungan: "ANAK", jenis_kelamin: "X" }
  });
  assert.equal(badGender.status, 422);
  assert.equal(badGender.body.message, "Jenis kelamin harus L atau P");

  const siti = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: {
      nama_lengkap: "Siti Sehat",
      hubungan: "ANAK",
      tanggal_lahir: "2015-05-12",
      jenis_kelamin: "P",
      golongan_darah: "O",
      tinggi_cm: 128,
      berat_kg: 27.5,
      catatan: "Alergi debu rumah"
    }
  });
  assert.equal(siti.status, 201, JSON.stringify(siti.body));
  assert.equal(siti.body.nama_lengkap, "Siti Sehat");
  assert.equal(siti.body.berat_kg, 27.5);
  ctx.anggotaSiti = siti.body;

  const andi = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Andi Sehat", hubungan: "DIRI_SENDIRI", jenis_kelamin: "L" }
  });
  assert.equal(andi.status, 201);
  ctx.anggotaAndi = andi.body;

  const sariAnggota = await api("POST", "/api/anggota", {
    token: ctx.tokens.patient2,
    body: { nama_lengkap: "Dewi (keluarga Sari)", hubungan: "ANAK" }
  });
  assert.equal(sariAnggota.status, 201);
  ctx.anggotaSari = sariAnggota.body;

  const list = await api("GET", "/api/anggota", { token: ctx.tokens.patient });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  const names = list.body.map(item => item.nama_lengkap).sort();
  assert.deepEqual(names, ["Andi Sehat", "Siti Sehat"]);
  assert.ok(list.body[0].created_at);

  const search = await api("GET", "/api/anggota?q=SIT", { token: ctx.tokens.patient });
  assert.equal(search.status, 200);
  assert.equal(search.body.length, 1);
  assert.equal(search.body[0].nama_lengkap, "Siti Sehat");

  const searchEmpty = await api("GET", "/api/anggota?q=tidakada", {
    token: ctx.tokens.patient
  });
  assert.equal(searchEmpty.body.length, 0);

  // Isolasi: pasien lain tidak melihat dan tidak dapat mengubah/menghapus data.
  const otherList = await api("GET", "/api/anggota", { token: ctx.tokens.patient2 });
  assert.equal(otherList.status, 200);
  assert.equal(otherList.body.length, 1);
  assert.equal(otherList.body[0].nama_lengkap, "Dewi (keluarga Sari)");

  const otherUpdate = await api("PUT", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient2,
    body: { nama_lengkap: "Dibajak", hubungan: "LAINNYA" }
  });
  assert.equal(otherUpdate.status, 404);
  assert.equal(otherUpdate.body.message, "Anggota tidak ditemukan");

  const otherDelete = await api("DELETE", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient2
  });
  assert.equal(otherDelete.status, 404);

  const invalidId = await api("PUT", "/api/anggota/abc", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Siti Sehat", hubungan: "ANAK" }
  });
  assert.equal(invalidId.status, 404);

  const updateMissing = await api("PUT", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "S", hubungan: "" }
  });
  assert.equal(updateMissing.status, 422);

  const updateNotFound = await api("PUT", "/api/anggota/999999", {
    token: ctx.tokens.patient,
    body: { nama_lengkap: "Siti Sehat", hubungan: "ANAK" }
  });
  assert.equal(updateNotFound.status, 404);

  const update = await api("PUT", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient,
    body: {
      nama_lengkap: "Siti Sehat",
      hubungan: "ANAK",
      tanggal_lahir: "2015-05-12",
      jenis_kelamin: "P",
      golongan_darah: "A",
      tinggi_cm: 129,
      berat_kg: 28,
      catatan: "Alergi debu rumah"
    }
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.message, "Anggota diperbarui");

  const afterUpdate = await api("GET", "/api/anggota?q=siti", { token: ctx.tokens.patient });
  assert.equal(afterUpdate.body[0].golongan_darah, "A");
  assert.equal(afterUpdate.body[0].tinggi_cm, 129);
  assert.equal(afterUpdate.body[0].berat_kg, 28);
});

test("D. CRUD riwayat kesehatan (penyakit & alergi) + filter", async () => {
  const missing = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: { nama: "Debu" }
  });
  assert.equal(missing.status, 422);
  assert.equal(missing.body.message, "Anggota, kategori, dan nama wajib diisi");

  const badKategori = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: { anggota_id: ctx.anggotaSiti.id, kategori: "LAINNYA", nama: "Debu" }
  });
  assert.equal(badKategori.status, 422);
  assert.equal(badKategori.body.message, "Kategori harus PENYAKIT atau ALERGI");

  const withoutSeverity = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: { anggota_id: ctx.anggotaSiti.id, kategori: "ALERGI", nama: "Debu" }
  });
  assert.equal(withoutSeverity.status, 422);
  assert.equal(withoutSeverity.body.message, "Tingkat keparahan wajib untuk alergi");

  const futureTanggal = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      kategori: "PENYAKIT",
      nama: "Demam tifoid",
      tanggal_mulai: "2999-01-01"
    }
  });
  assert.equal(futureTanggal.status, 422);
  assert.equal(futureTanggal.body.message, "Tanggal mulai tidak boleh di masa depan");

  const badStatus = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      kategori: "PENYAKIT",
      nama: "Demam tifoid",
      status: "ENTAH"
    }
  });
  assert.equal(badStatus.status, 422);
  assert.equal(badStatus.body.message, "Status riwayat tidak valid");

  const otherAnggota = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSari.id,
      kategori: "PENYAKIT",
      nama: "Flu"
    }
  });
  assert.equal(otherAnggota.status, 404);
  assert.equal(otherAnggota.body.message, "Anggota tidak ditemukan");

  const alergi = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      kategori: "ALERGI",
      nama: "Debu rumah",
      tanggal_mulai: "2022-03-01",
      tingkat_keparahan: "RINGAN",
      gejala_reaksi: "Bersin dan mata gatal",
      catatan: "Gunakan masker"
    }
  });
  assert.equal(alergi.status, 201, JSON.stringify(alergi.body));
  assert.equal(alergi.body.status, "AKTIF");
  assert.equal(alergi.body.tingkat_keparahan, "RINGAN");
  ctx.riwayatAlergi = alergi.body;

  const penyakit = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      kategori: "PENYAKIT",
      nama: "Demam tifoid",
      tanggal_mulai: "2024-02-10",
      status: "SEMBUH"
    }
  });
  assert.equal(penyakit.status, 201);
  assert.equal(penyakit.body.status, "SEMBUH");
  ctx.riwayatPenyakit = penyakit.body;

  // Riwayat milik pasien lain (tidak boleh terlihat).
  const sariRiwayat = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient2,
    body: { anggota_id: ctx.anggotaSari.id, kategori: "ALERGI", nama: "Kacang", tingkat_keparahan: "BERAT" }
  });
  assert.equal(sariRiwayat.status, 201);

  const list = await api("GET", "/api/riwayat", { token: ctx.tokens.patient });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  for (const item of list.body) {
    assert.equal(item.anggota_nama, "Siti Sehat");
  }

  const filterAlergi = await api("GET", "/api/riwayat?kategori=ALERGI", {
    token: ctx.tokens.patient
  });
  assert.equal(filterAlergi.body.length, 1);
  assert.equal(filterAlergi.body[0].nama, "Debu rumah");

  const filterAnggota = await api("GET", `/api/riwayat?anggota_id=${ctx.anggotaAndi.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(filterAnggota.body.length, 0);

  const search = await api("GET", "/api/riwayat?q=tifoid", { token: ctx.tokens.patient });
  assert.equal(search.body.length, 1);
  assert.equal(search.body[0].nama, "Demam tifoid");

  const badFilter = await api("GET", "/api/riwayat?kategori=SALAH", {
    token: ctx.tokens.patient
  });
  assert.equal(badFilter.status, 422);
  assert.equal(badFilter.body.message, "Kategori harus PENYAKIT atau ALERGI");

  const badAnggotaFilter = await api("GET", "/api/riwayat?anggota_id=abc", {
    token: ctx.tokens.patient
  });
  assert.equal(badAnggotaFilter.status, 422);

  const otherList = await api("GET", "/api/riwayat", { token: ctx.tokens.patient2 });
  assert.equal(otherList.body.length, 1);
  assert.equal(otherList.body[0].nama, "Kacang");

  const updateInvalid = await api("PUT", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient,
    body: { nama: "" }
  });
  assert.equal(updateInvalid.status, 422);
  assert.equal(updateInvalid.body.message, "Kategori dan nama wajib diisi");

  const updateOther = await api("PUT", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient2,
    body: { kategori: "ALERGI", nama: "Dibajak", tingkat_keparahan: "BERAT" }
  });
  assert.equal(updateOther.status, 404);
  assert.equal(updateOther.body.message, "Riwayat tidak ditemukan");

  const update = await api("PUT", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient,
    body: {
      kategori: "ALERGI",
      nama: "Debu rumah",
      tanggal_mulai: "2022-03-01",
      status: "TERKENDALI",
      tingkat_keparahan: "RINGAN",
      gejala_reaksi: "Bersin dan mata gatal",
      catatan: "Gunakan masker saat bersih-bersih"
    }
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.message, "Riwayat diperbarui");

  const afterUpdate = await api("GET", "/api/riwayat?kategori=ALERGI", {
    token: ctx.tokens.patient
  });
  assert.equal(afterUpdate.body[0].status, "TERKENDALI");

  const deleteOther = await api("DELETE", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient2
  });
  assert.equal(deleteOther.status, 404);
});

test("E. CRUD kunjungan, relasi faskes, dan proteksi faskes terpakai", async () => {
  const missingKeluhan = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: ctx.faskesDago.id,
      tanggal_kunjungan: "2026-01-12"
    }
  });
  assert.equal(missingKeluhan.status, 422);
  assert.equal(
    missingKeluhan.body.message,
    "Anggota, faskes, tanggal, dan keluhan/diagnosis wajib diisi"
  );

  const future = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: ctx.faskesDago.id,
      tanggal_kunjungan: "2999-12-31",
      keluhan: "Demam"
    }
  });
  assert.equal(future.status, 422);
  assert.equal(future.body.message, "Tanggal kunjungan tidak boleh di masa depan");

  const faskesNotFound = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: 999999,
      tanggal_kunjungan: "2026-01-12",
      keluhan: "Demam"
    }
  });
  assert.equal(faskesNotFound.status, 404);
  assert.equal(faskesNotFound.body.message, "Faskes tidak ditemukan");

  const anggotaNotFound = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: 999999,
      faskes_id: ctx.faskesDago.id,
      tanggal_kunjungan: "2026-01-12",
      keluhan: "Demam"
    }
  });
  assert.equal(anggotaNotFound.status, 404);
  assert.equal(anggotaNotFound.body.message, "Anggota tidak ditemukan");

  // riwayat_id milik anggota lain (Andi) tidak boleh dipasangkan ke Siti.
  const riwayatAndi = await api("POST", "/api/riwayat", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaAndi.id,
      kategori: "PENYAKIT",
      nama: "Maag",
      status: "AKTIF"
    }
  });
  assert.equal(riwayatAndi.status, 201);

  const wrongRiwayat = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: ctx.faskesDago.id,
      riwayat_id: riwayatAndi.body.id,
      tanggal_kunjungan: "2026-01-12",
      keluhan: "Bersin"
    }
  });
  assert.equal(wrongRiwayat.status, 404);
  assert.equal(wrongRiwayat.body.message, "Riwayat tidak ditemukan");

  const created = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: ctx.faskesDago.id,
      riwayat_id: ctx.riwayatAlergi.id,
      tanggal_kunjungan: "2026-01-12",
      nama_dokter: "dr. Ani Lestari",
      keluhan: "Bersin dan hidung tersumbat sejak 2 hari",
      diagnosis: "Rinitis alergi ringan",
      tindakan_terapi: "Antihistamin 1x sehari",
      catatan: "Kontrol bila tidak membaik"
    }
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.faskes_nama, "Puskesmas Dago");
  assert.equal(created.body.faskes_alamat, "Jl. Ir. H. Juanda No. 10");
  assert.equal(created.body.anggota_id, ctx.anggotaSiti.id);
  ctx.kunjungan1 = created.body;

  const second = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient,
    body: {
      anggota_id: ctx.anggotaSiti.id,
      faskes_id: ctx.faskesHasan.id,
      tanggal_kunjungan: "2026-02-01",
      keluhan: "Kontrol rutin"
    }
  });
  assert.equal(second.status, 201);
  assert.equal(second.body.faskes_nama, "RSUD Hasan Sadikin");
  ctx.kunjungan2 = second.body;

  // Kunjungan milik pasien lain.
  const sariKunjungan = await api("POST", "/api/kunjungan", {
    token: ctx.tokens.patient2,
    body: {
      anggota_id: ctx.anggotaSari.id,
      faskes_id: ctx.faskesHasan.id,
      tanggal_kunjungan: "2026-01-20",
      keluhan: "Batuk pilek"
    }
  });
  assert.equal(sariKunjungan.status, 201);

  const list = await api("GET", "/api/kunjungan", { token: ctx.tokens.patient });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  assert.equal(list.body[0].id, ctx.kunjungan2.id, "Urutan terbaru lebih dulu");
  assert.equal(list.body[1].id, ctx.kunjungan1.id);
  assert.equal(list.body[1].faskes_nama, "Puskesmas Dago");
  assert.equal(list.body[1].faskes_alamat, "Jl. Ir. H. Juanda No. 10");

  const searchFaskes = await api("GET", "/api/kunjungan?q=Dago", {
    token: ctx.tokens.patient
  });
  assert.equal(searchFaskes.body.length, 1);
  assert.equal(searchFaskes.body[0].id, ctx.kunjungan1.id);

  const searchDokter = await api("GET", "/api/kunjungan?q=ani", {
    token: ctx.tokens.patient
  });
  assert.equal(searchDokter.body.length, 1);

  const searchDiagnosis = await api("GET", "/api/kunjungan?q=rinitis", {
    token: ctx.tokens.patient
  });
  assert.equal(searchDiagnosis.body.length, 1);

  const searchNone = await api("GET", "/api/kunjungan?q=tidakada", {
    token: ctx.tokens.patient
  });
  assert.equal(searchNone.body.length, 0);

  const otherList = await api("GET", "/api/kunjungan", { token: ctx.tokens.patient2 });
  assert.equal(otherList.body.length, 1);
  assert.equal(otherList.body[0].keluhan, "Batuk pilek");

  const updateInvalid = await api("PUT", `/api/kunjungan/${ctx.kunjungan1.id}`, {
    token: ctx.tokens.patient,
    body: { faskes_id: ctx.faskesDago.id, tanggal_kunjungan: "2026-01-12" }
  });
  assert.equal(updateInvalid.status, 422);
  assert.equal(
    updateInvalid.body.message,
    "Faskes, tanggal, dan keluhan/diagnosis wajib diisi"
  );

  const updateOther = await api("PUT", `/api/kunjungan/${ctx.kunjungan1.id}`, {
    token: ctx.tokens.patient2,
    body: {
      faskes_id: ctx.faskesHasan.id,
      tanggal_kunjungan: "2026-01-12",
      diagnosis: "Dibajak"
    }
  });
  assert.equal(updateOther.status, 404);
  assert.equal(updateOther.body.message, "Kunjungan tidak ditemukan");

  const updateWrongFaskes = await api("PUT", `/api/kunjungan/${ctx.kunjungan1.id}`, {
    token: ctx.tokens.patient,
    body: {
      faskes_id: 999999,
      tanggal_kunjungan: "2026-01-12",
      diagnosis: "Rinitis alergi ringan"
    }
  });
  assert.equal(updateWrongFaskes.status, 404);
  assert.equal(updateWrongFaskes.body.message, "Faskes tidak ditemukan");

  const update = await api("PUT", `/api/kunjungan/${ctx.kunjungan2.id}`, {
    token: ctx.tokens.patient,
    body: {
      faskes_id: ctx.faskesHasan.id,
      riwayat_id: null,
      tanggal_kunjungan: "2026-02-02",
      nama_dokter: "dr. Budi",
      keluhan: "Kontrol rutin",
      diagnosis: "Sehat, tidak ada keluhan berarti",
      tindakan_terapi: "Edukasi pola makan sehat",
      catatan: "Kontrol 3 bulan lagi"
    }
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.message, "Kunjungan diperbarui");

  const afterUpdate = await api("GET", "/api/kunjungan", { token: ctx.tokens.patient });
  assert.equal(afterUpdate.body[0].tanggal_kunjungan, "2026-02-02");
  assert.equal(afterUpdate.body[0].diagnosis, "Sehat, tidak ada keluhan berarti");

  // Faskes yang masih dipakai kunjungan tidak dapat dihapus.
  const deleteUsed = await api("DELETE", `/api/faskes/${ctx.faskesDago.id}`, {
    token: ctx.tokens.admin
  });
  assert.equal(deleteUsed.status, 409);
  assert.equal(deleteUsed.body.message, "Faskes masih digunakan oleh kunjungan");
});

test("F. CRUD metadata dokumen medis", async () => {
  const incomplete = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: { kunjungan_id: ctx.kunjungan1.id, judul: "Hasil Lab" }
  });
  assert.equal(incomplete.status, 422);
  assert.equal(incomplete.body.message, "Metadata dokumen belum lengkap");

  const badMime = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.pdf",
      mime_type: "application/pdf",
      ukuran_kb: 200
    }
  });
  assert.equal(badMime.status, 422);
  assert.equal(badMime.body.message, "Dokumen harus JPG/PNG dan maksimal 5 MB");

  const tooBig = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: 5121
    }
  });
  assert.equal(tooBig.status, 422);

  const badSize = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: -5
    }
  });
  assert.equal(badSize.status, 422);
  assert.equal(badSize.body.message, "Ukuran dokumen tidak valid");

  // ukuran_kb = 0 dianggap belum diisi (sama seperti backend asli).
  const zeroSize = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: 0
    }
  });
  assert.equal(zeroSize.status, 422);
  assert.equal(zeroSize.body.message, "Metadata dokumen belum lengkap");

  const futureDoc = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: 500,
      tanggal_dokumen: "2999-01-01"
    }
  });
  assert.equal(futureDoc.status, 422);
  assert.equal(futureDoc.body.message, "Tanggal dokumen tidak boleh di masa depan");

  // Kunjungan milik pasien lain.
  const sariKunjungan = await db.Kunjungan.findOne({
    include: [{ model: db.AnggotaKeluarga, as: "anggota", where: { user_id: ctx.patient2.id } }]
  });
  const otherKunjungan = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: sariKunjungan.id,
      judul: "Hasil Lab",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: 500
    }
  });
  assert.equal(otherKunjungan.status, 404);
  assert.equal(otherKunjungan.body.message, "Kunjungan tidak ditemukan");

  const created = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Hasil Laboratorium Darah",
      jenis: "HASIL_LAB",
      nama_berkas: "hasil_lab_siti_2026.jpg",
      mime_type: "image/jpeg",
      ukuran_kb: 860,
      tanggal_dokumen: "2026-01-12",
      catatan: "Hemoglobin normal"
    }
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.kunjungan_id, ctx.kunjungan1.id);
  assert.equal(created.body.ukuran_kb, 860);
  ctx.dokumen1 = created.body;

  const second = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan2.id,
      judul: "Resep Obat Kontrol",
      jenis: "RESEP",
      nama_berkas: "resep_kontrol.png",
      mime_type: "image/png",
      ukuran_kb: 320,
      tanggal_dokumen: "2026-02-02"
    }
  });
  assert.equal(second.status, 201);
  ctx.dokumen2 = second.body;

  const list = await api("GET", "/api/dokumen", { token: ctx.tokens.patient });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);

  const search = await api("GET", "/api/dokumen?q=lab", { token: ctx.tokens.patient });
  assert.equal(search.body.length, 1);
  assert.equal(search.body[0].judul, "Hasil Laboratorium Darah");

  const otherList = await api("GET", "/api/dokumen", { token: ctx.tokens.patient2 });
  assert.equal(otherList.body.length, 0);

  const updateInvalid = await api("PUT", `/api/dokumen/${ctx.dokumen1.id}`, {
    token: ctx.tokens.patient,
    body: { judul: "" }
  });
  assert.equal(updateInvalid.status, 422);
  assert.equal(updateInvalid.body.message, "Judul dan jenis dokumen wajib diisi");

  const updateOther = await api("PUT", `/api/dokumen/${ctx.dokumen1.id}`, {
    token: ctx.tokens.patient2,
    body: { judul: "Dibajak", jenis: "LAIN" }
  });
  assert.equal(updateOther.status, 404);
  assert.equal(updateOther.body.message, "Dokumen tidak ditemukan");

  const update = await api("PUT", `/api/dokumen/${ctx.dokumen1.id}`, {
    token: ctx.tokens.patient,
    body: {
      judul: "Hasil Laboratorium Darah (Revisi)",
      jenis: "HASIL_LAB",
      tanggal_dokumen: "2026-01-12",
      catatan: "Hemoglobin normal, leukosit normal"
    }
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.message, "Dokumen diperbarui");

  const afterUpdate = await api("GET", "/api/dokumen?q=revisi", {
    token: ctx.tokens.patient
  });
  assert.equal(afterUpdate.body.length, 1);
  assert.equal(afterUpdate.body[0].catatan, "Hemoglobin normal, leukosit normal");

  const deleteOther = await api("DELETE", `/api/dokumen/${ctx.dokumen2.id}`, {
    token: ctx.tokens.patient2
  });
  assert.equal(deleteOther.status, 404);

  const remove = await api("DELETE", `/api/dokumen/${ctx.dokumen2.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(remove.status, 204);

  const removeAgain = await api("DELETE", `/api/dokumen/${ctx.dokumen2.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(removeAgain.status, 404);
});

test("G. Chatbot: tamu, data personal nyata, admin, riwayat, dan rate limit", async () => {
  const guest = await api("POST", "/api/chat", {
    body: { message: "Halo", session_id: "sesi-tamu-0001" }
  });
  assert.equal(guest.status, 200);
  assert.equal(guest.body.intent, "greeting");
  assert.equal(guest.body.source, "rule");
  assert.equal(guest.body.session_id, "sesi-tamu-0001");
  assert.ok(guest.body.suggestions.includes("Apa itu JejakSehat?"));

  const guestFaskes = await api("POST", "/api/chat", {
    body: { message: "Cari faskes di Bandung", session_id: "sesi-tamu-0001" }
  });
  assert.equal(guestFaskes.status, 200);
  assert.equal(guestFaskes.body.intent, "login_required");
  assert.match(guestFaskes.body.reply, /Masuk|login/i);

  // Guru besar: pertanyaan di luar basis pengetahuan -> fallback.
  const fallback = await api("POST", "/api/chat", {
    body: { message: "harga tiket konser tahun ini", session_id: "sesi-tamu-0001" }
  });
  assert.equal(fallback.status, 200);
  assert.equal(fallback.body.intent, "fallback");

  const edukasi = await api("POST", "/api/chat", {
    body: { message: "Tips meredakan demam?", session_id: "sesi-tamu-0001" }
  });
  assert.equal(edukasi.body.intent, "health_demam");
  assert.match(edukasi.body.reply, /bukan diagnosis medis/i);

  // Token tidak valid pada endpoint opsional tetap dilayani sebagai tamu.
  const invalidToken = await api("POST", "/api/chat", {
    token: "token-palsu",
    body: { message: "Apa itu JejakSehat?", session_id: "sesi-tamu-0001" }
  });
  assert.equal(invalidToken.status, 200);
  assert.equal(invalidToken.body.intent, "about");

  // PASIEN: pencarian faskes dari database.
  const cariFaskes = await api("POST", "/api/chat", {
    token: ctx.tokens.patient,
    body: { message: "Cari faskes di Bandung", session_id: "sesi-budi-0001" }
  });
  assert.equal(cariFaskes.status, 200, JSON.stringify(cariFaskes.body));
  assert.equal(cariFaskes.body.intent, "faskes_search");
  assert.equal(cariFaskes.body.source, "rule");
  assert.match(cariFaskes.body.reply, /Puskesmas Dago/);
  assert.match(cariFaskes.body.reply, /RSUD Hasan Sadikin/);
  assert.match(cariFaskes.body.reply, /Jl\. Ir\. H\. Juanda No\. 10/);

  const cariKosong = await api("POST", "/api/chat", {
    token: ctx.tokens.patient,
    body: { message: "Cari faskes di Medan", session_id: "sesi-budi-0001" }
  });
  assert.equal(cariKosong.status, 200);
  assert.match(cariKosong.body.reply, /belum ada data faskes/i);
  assert.match(cariKosong.body.reply, /Medan/i);

  // PASIEN: ringkasan data pribadi (anggota, riwayat, kunjungan terakhir).
  const ringkasan = await api("POST", "/api/chat", {
    token: ctx.tokens.patient,
    body: { message: "Ringkasan data saya", session_id: "sesi-budi-0001" }
  });
  assert.equal(ringkasan.status, 200, JSON.stringify(ringkasan.body));
  assert.equal(ringkasan.body.intent, "personal_summary");
  assert.match(ringkasan.body.reply, /Budi Sehat/);
  assert.match(ringkasan.body.reply, /\*\*2 orang\*\*/);
  assert.match(ringkasan.body.reply, /Siti Sehat/);
  assert.match(ringkasan.body.reply, /2 penyakit|1 penyakit/);
  assert.match(ringkasan.body.reply, /2 kunjungan/);
  assert.match(ringkasan.body.reply, /RSUD Hasan Sadikin/);
  assert.match(ringkasan.body.reply, /2026-02-02/);

  // Panduan API.
  const panduan = await api("POST", "/api/chat", {
    token: ctx.tokens.patient,
    body: { message: "Cara menambah anggota keluarga", session_id: "sesi-budi-0001" }
  });
  assert.equal(panduan.body.intent, "app_help_anggota");
  assert.match(panduan.body.reply, /POST \/api\/anggota/);

  // ADMIN: tidak boleh membaca data medis, tetapi tetap bisa mencari faskes.
  const adminRingkasan = await api("POST", "/api/chat", {
    token: ctx.tokens.admin,
    body: { message: "Ringkasan data saya", session_id: "sesi-admin-0001" }
  });
  assert.equal(adminRingkasan.status, 200);
  assert.equal(adminRingkasan.body.intent, "admin_restricted");
  assert.match(adminRingkasan.body.reply, /ADMIN/);

  const adminFaskes = await api("POST", "/api/chat", {
    token: ctx.tokens.admin,
    body: { message: "Cari faskes di Bandung", session_id: "sesi-admin-0001" }
  });
  assert.equal(adminFaskes.status, 200);
  assert.equal(adminFaskes.body.intent, "faskes_search");
  assert.match(adminFaskes.body.reply, /Puskesmas Dago/);

  // Riwayat chat: tersimpan di database (tamu dengan user_id NULL, pasien dengan user_id).
  const guestSaved = await db.ChatMessage.count({ where: { user_id: null } });
  assert.ok(guestSaved >= 2, "chat tamu seharusnya tersimpan tanpa user_id");

  const historyNoAuth = await api("GET", "/api/chat/history");
  assert.equal(historyNoAuth.status, 401);

  const history = await api("GET", "/api/chat/history?session_id=sesi-budi-0001", {
    token: ctx.tokens.patient
  });
  assert.equal(history.status, 200, JSON.stringify(history.body));
  // 4 pertanyaan + 4 balasan pada sesi ini.
  assert.equal(history.body.messages.length, 8);
  assert.equal(history.body.messages.length % 2, 0);
  assert.equal(history.body.messages[0].role, "user");
  assert.equal(history.body.messages[1].role, "assistant");
  assert.ok(history.body.messages.every(m => m.session_id === "sesi-budi-0001"));
  assert.ok(history.body.messages.some(m => m.intent === "personal_summary"));
  assert.ok(history.body.messages.some(m => m.role === "user" && m.message === "Ringkasan data saya"));

  // Pasien lain tidak melihat riwayat Budi.
  const otherHistory = await api("GET", "/api/chat/history", { token: ctx.tokens.patient2 });
  assert.equal(otherHistory.status, 200);
  assert.equal(otherHistory.body.messages.length, 0);

  const badHistoryFilter = await api("GET", "/api/chat/history?session_id=x", {
    token: ctx.tokens.patient
  });
  assert.equal(badHistoryFilter.status, 422);

  const validasi = await api("POST", "/api/chat", {
    body: { message: "   " }
  });
  assert.equal(validasi.status, 422);
  assert.equal(validasi.body.message, "Pesan wajib diisi (1-500 karakter)");

  const terlaluPanjang = await api("POST", "/api/chat", {
    body: { message: "a".repeat(501) }
  });
  assert.equal(terlaluPanjang.status, 422);

  const clear = await api("DELETE", "/api/chat/history?session_id=sesi-budi-0001", {
    token: ctx.tokens.patient
  });
  assert.equal(clear.status, 200);
  assert.equal(clear.body.message, "Riwayat chat dihapus");

  const historyAfterClear = await api("GET", "/api/chat/history", {
    token: ctx.tokens.patient
  });
  assert.equal(historyAfterClear.body.messages.length, 0);

  // Riwayat sesi admin tetap ada (hanya sesi budi yang dihapus).
  const adminHistory = await api("GET", "/api/chat/history", { token: ctx.tokens.admin });
  assert.ok(adminHistory.body.messages.length >= 4);

  const clearAdmin = await api("DELETE", "/api/chat/history", { token: ctx.tokens.admin });
  assert.equal(clearAdmin.status, 200);
  const adminHistoryAfter = await api("GET", "/api/chat/history", { token: ctx.tokens.admin });
  assert.equal(adminHistoryAfter.body.messages.length, 0);
});

test("H. Penghapusan berantai, cascade, dan error handling", async () => {
  // Tambah dokumen baru di kunjungan1 untuk menguji cascade saat kunjungan dihapus.
  const extraDoc = await api("POST", "/api/dokumen", {
    token: ctx.tokens.patient,
    body: {
      kunjungan_id: ctx.kunjungan1.id,
      judul: "Dokumen Cascade",
      jenis: "HASIL_LAB",
      nama_berkas: "cascade.png",
      mime_type: "image/png",
      ukuran_kb: 100
    }
  });
  assert.equal(extraDoc.status, 201);

  // Hapus kunjungan1 -> dokumen terkait ikut terhapus (ON DELETE CASCADE).
  const deleteKunjungan = await api("DELETE", `/api/kunjungan/${ctx.kunjungan1.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteKunjungan.status, 204);

  const deleteKunjunganAgain = await api("DELETE", `/api/kunjungan/${ctx.kunjungan1.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteKunjunganAgain.status, 404);
  assert.equal(deleteKunjunganAgain.body.message, "Kunjungan tidak ditemukan");

  const docsAfterCascade = await api("GET", "/api/dokumen", { token: ctx.tokens.patient });
  assert.equal(docsAfterCascade.body.length, 0);

  // Hapus kunjungan2 (satu-satunya kunjungan tersisa milik Budi).
  const deleteKunjungan2 = await api("DELETE", `/api/kunjungan/${ctx.kunjungan2.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteKunjungan2.status, 204);

  // Sekarang faskes Dago tidak terpakai oleh kunjungan sehingga bisa dihapus admin.
  const deleteFaskes = await api("DELETE", `/api/faskes/${ctx.faskesDago.id}`, {
    token: ctx.tokens.admin
  });
  assert.equal(deleteFaskes.status, 204);
  const faskesAfter = await api("GET", "/api/faskes?q=Dago", { token: ctx.tokens.admin });
  assert.equal(faskesAfter.body.length, 0);

  // Hapus riwayat.
  const deleteRiwayat = await api("DELETE", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteRiwayat.status, 204);
  const deleteRiwayatAgain = await api("DELETE", `/api/riwayat/${ctx.riwayatAlergi.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteRiwayatAgain.status, 404);

  // Hapus anggota Siti -> riwayat & kunjungan yang tersisa ikut terhapus (cascade).
  const deleteAnggota = await api("DELETE", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteAnggota.status, 204);
  const deleteAnggotaAgain = await api("DELETE", `/api/anggota/${ctx.anggotaSiti.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteAnggotaAgain.status, 404);

  // Riwayat Siti ikut terhapus; tersisa riwayat "Maag" milik Andi.
  const riwayatSetelah = await api("GET", "/api/riwayat", { token: ctx.tokens.patient });
  assert.equal(riwayatSetelah.body.length, 1);
  assert.equal(riwayatSetelah.body[0].nama, "Maag");
  assert.equal(riwayatSetelah.body[0].anggota_id, ctx.anggotaAndi.id);
  const kunjunganSetelah = await api("GET", "/api/kunjungan", { token: ctx.tokens.patient });
  assert.equal(kunjunganSetelah.body.length, 0);

  // Hapus anggota tersisa.
  const deleteAndi = await api("DELETE", `/api/anggota/${ctx.anggotaAndi.id}`, {
    token: ctx.tokens.patient
  });
  assert.equal(deleteAndi.status, 204);
  const riwayatAkhir = await api("GET", "/api/riwayat", { token: ctx.tokens.patient });
  assert.equal(riwayatAkhir.body.length, 0);
  const deleteSari = await api("DELETE", `/api/anggota/${ctx.anggotaSari.id}`, {
    token: ctx.tokens.patient2
  });
  assert.equal(deleteSari.status, 204);

  // Endpoint tidak dikenal dan JSON rusak.
  const notFound = await api("GET", "/api/endpoint-tidak-ada");
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.message, "Endpoint tidak ditemukan");

  const badJson = await api("POST", "/api/chat", { raw: "{rusak" });
  assert.equal(badJson.status, 400);
  assert.equal(badJson.body.message, "Format JSON tidak valid");

  // Root dan health.
  const root = await api("GET", "/");
  assert.equal(root.status, 200);
  assert.equal(root.body.service, "JejakSehat API");
  assert.equal(root.body.health, "/api/health");
  assert.equal(root.body.docs, "/api-docs");
  assert.equal(root.body.chatbot, "/chat");
});
