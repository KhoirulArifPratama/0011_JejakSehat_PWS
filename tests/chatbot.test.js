const test = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "development";
process.env.DB_HOST = process.env.DB_HOST || "127.0.0.1";
process.env.DB_NAME = process.env.DB_NAME || "jejaksehat_unit_test";
delete process.env.CHAT_LLM_API_KEY;
delete process.env.CHAT_LLM_API_URL;

const engine = require("../services/chatEngine");
const llmService = require("../services/llmService");
const chatService = require("../services/chatService");

const pasien = { id: 1, nama: "Budi Sehat", role: "PASIEN" };
const admin = { id: 2, nama: "Admin Sehat", role: "ADMIN" };

test("sapaan, terima kasih, pamit, dan tentang aplikasi dikenali", () => {
  assert.equal(engine.createReply({ message: "Halo" }).intent, "greeting");
  assert.equal(engine.createReply({ message: "terima kasih ya" }).intent, "thanks");
  assert.equal(engine.createReply({ message: "selamat tinggal" }).intent, "goodbye");

  const about = engine.createReply({ message: "Apa itu JejakSehat?" });
  assert.equal(about.intent, "about");
  assert.match(about.reply, /JejakSehat/);
});

test("keluhan darurat diprioritaskan dengan arahan 119/IGD", () => {
  for (const message of ["nyeri dada berat", "sesak napas parah", "tidak sadarkan diri dan kejang", "ingin bunuh diri"]) {
    const result = engine.createReply({ message });
    assert.equal(result.intent, "emergency", message);
    assert.match(result.reply, /119/);
    assert.match(result.reply, /IGD/);
  }
});

test("topik kesehatan umum menghasilkan tips + disclaimer edukasi", () => {
  const demam = engine.createReply({ message: "Apa tips meredakan demam?" });
  assert.equal(demam.intent, "health_demam");
  assert.match(demam.reply, /Demam/);
  assert.match(demam.reply, /bukan diagnosis medis/i);
  assert.ok(Array.isArray(demam.suggestions) && demam.suggestions.length > 0);

  assert.equal(engine.createReply({ message: "cara mengatasi alergi debu" }).intent, "health_alergi");
  assert.equal(engine.createReply({ message: "tips hipertensi" }).intent, "health_hipertensi");
  assert.equal(engine.createReply({ message: "gula darah tinggi" }).intent, "health_diabetes");
  assert.equal(engine.createReply({ message: "susah tidur dan stres" }).intent, "health_tidur_stres");
});

test("panduan penggunaan API/aplikasi dikenali", () => {
  const daftar = engine.createReply({ message: "cara daftar akun" });
  assert.equal(daftar.intent, "app_help_register");
  assert.match(daftar.reply, /POST \/api\/auth\/register/);

  const anggota = engine.createReply({ message: "Cara menambah anggota keluarga" });
  assert.equal(anggota.intent, "app_help_anggota");
  assert.match(anggota.reply, /POST \/api\/anggota/);

  const docs = engine.createReply({ message: "di mana dokumentasi API?" });
  assert.equal(docs.intent, "app_help_swagger");
  assert.match(docs.reply, /\/api-docs/);
});

test("pencarian faskes & data pribadi membutuhkan login", () => {
  const faskes = engine.createReply({ message: "Cari faskes di Bandung" });
  assert.equal(faskes.intent, "login_required");
  assert.match(faskes.reply, /Masuk|login/i);

  const ringkasan = engine.createReply({ message: "Ringkasan data saya" });
  assert.equal(ringkasan.intent, "login_required");
});

test("ekstraksi kata kunci kota faskes", () => {
  assert.equal(engine.extractFaskesKeyword("Cari faskes di Bandung", engine.normalize("Cari faskes di Bandung")), "Bandung");
  assert.equal(engine.extractFaskesKeyword("carikan puskesmas di Jakarta Selatan", engine.normalize("carikan puskesmas di Jakarta Selatan")), "Jakarta Selatan");
  assert.equal(engine.extractFaskesKeyword("cari faskes terdekat", engine.normalize("cari faskes terdekat")), "");
  assert.equal(engine.extractFaskesKeyword("rekomendasi rumah sakit", engine.normalize("rekomendasi rumah sakit")), "");
});

test("pengguna PASIEN mendapat intent data yang perlu diisi service", () => {
  const ringkasan = engine.createReply({ message: "Ringkasan data saya", user: pasien });
  assert.equal(ringkasan.intent, "personal_summary");
  assert.equal(ringkasan.needsData, "summary");
  assert.deepEqual(ringkasan.suggestions, ["Riwayat alergi saya", "Kunjungan terakhir saya", "Cari faskes di Bandung"]);

  const faskes = engine.createReply({ message: "Cari faskes di Bandung", user: pasien });
  assert.equal(faskes.intent, "faskes_search");
  assert.equal(faskes.needsData, "faskes_search");
  assert.equal(faskes.faskesQuery, "Bandung");
});

test("pengguna ADMIN tidak boleh membaca data medis pasien", () => {
  const ringkasan = engine.createReply({ message: "Ringkasan data saya", user: admin });
  assert.equal(ringkasan.intent, "admin_restricted");
  assert.match(ringkasan.reply, /ADMIN/);

  const faskes = engine.createReply({ message: "Cari faskes di Bandung", user: admin });
  assert.equal(faskes.intent, "faskes_search");
  assert.equal(faskes.needsData, "faskes_search");
});

test("pertanyaan di luar basis pengetahuan memakai fallback", () => {
  const result = engine.createReply({ message: "harga tiket konser tahun ini" });
  assert.equal(result.intent, "fallback");
  assert.match(result.reply, /belum menemukan jawaban/i);
  assert.ok(result.suggestions.length > 0);
});

test("format ringkasan data pasien memuat jumlah dan kunjungan terakhir", () => {
  const result = engine.formatSummaryReply({
    user: pasien,
    data: {
      anggota: [{ nama_lengkap: "Siti Sehat" }],
      riwayat: [
        { kategori: "ALERGI", nama: "Debu" },
        { kategori: "PENYAKIT", nama: "Demam tifoid" }
      ],
      kunjungan: [
        {
          tanggal_kunjungan: "2026-01-12",
          diagnosis: "Rinitis alergi",
          faskes: { nama: "Puskesmas Dago" }
        }
      ]
    }
  });
  assert.equal(result.intent, "personal_summary");
  assert.match(result.reply, /Budi Sehat/);
  assert.match(result.reply, /\*\*1 orang\*\*/);
  assert.match(result.reply, /1 penyakit/);
  assert.match(result.reply, /Puskesmas Dago/);
  assert.match(result.reply, /2026-01-12/);
});

test("format ringkasan memberi arahan saat data masih kosong", () => {
  const result = engine.formatSummaryReply({
    user: pasien,
    data: { anggota: [], riwayat: [], kunjungan: [] }
  });
  assert.match(result.reply, /Belum ada anggota keluarga/);
  assert.match(result.reply, /POST \/api\/anggota/);
});

test("format pencarian faskes menampilkan daftar dan pesan kosong", () => {
  const found = engine.formatFaskesReply("Bandung", [
    { nama: "Puskesmas Dago", jenis: "PUSKESMAS", alamat: "Jl. Ir. H. Juanda No. 1", kota: "Bandung", telepon: "022-2501234" },
    { nama: "RSUD Hasan Sadikin", jenis: "RUMAH_SAKIT", alamat: "Jl. Pasteur No. 38", kota: "Bandung", telepon: "022-2032020" }
  ]);
  assert.equal(found.intent, "faskes_search");
  assert.match(found.reply, /Puskesmas Dago/);
  assert.match(found.reply, /RSUD Hasan Sadikin/);
  assert.match(found.reply, /puskesmas/i);

  const empty = engine.formatFaskesReply("Medan", []);
  assert.match(empty.reply, /belum ada data faskes/i);
  assert.match(empty.reply, /Medan/);
});

test("saran pertanyaan berbeda untuk tamu dan pengguna login", () => {
  assert.ok(engine.getSuggestions(null).includes("Apa itu JejakSehat?"));
  assert.ok(engine.getSuggestions(pasien).includes("Ringkasan data saya"));
  assert.equal(engine.getSuggestions(null).length, 5);
});

test("LLM nonaktif bila env belum diisi", async () => {
  assert.equal(llmService.isEnabled(), false);
  assert.equal(await llmService.askLlm({ message: "halo" }), null);
});

test("chatService menjawab tanpa database (best effort) dan tidak menyimpan riwayat", async () => {
  const result = await chatService.handleMessage({
    message: "halo",
    sessionId: "sesi-unit-test-01",
    user: null
  });

  assert.equal(result.intent, "greeting");
  assert.equal(result.source, "rule");
  assert.equal(result.session_id, "sesi-unit-test-01");
  assert.match(result.reply, /JejakSehat Assistant/);
  assert.ok(Array.isArray(result.suggestions));
  assert.ok(!Number.isNaN(new Date(result.created_at).getTime()));
});

test("chatService menjawab panduan API, data kosong tanpa DB, dan admin restricted", async () => {
  const panduan = await chatService.handleMessage({
    message: "Cara menambah anggota keluarga",
    sessionId: "sesi-unit-test-02"
  });
  assert.match(panduan.reply, /POST \/api\/anggota/);

  const tanpaDb = await chatService.handleMessage({
    message: "Ringkasan data saya",
    sessionId: "sesi-unit-test-03",
    user: pasien
  });
  assert.equal(tanpaDb.intent, "personal_summary");
  assert.match(tanpaDb.reply, /Database sedang belum siap/);

  const adminResult = await chatService.handleMessage({
    message: "Kunjungan terakhir saya",
    sessionId: "sesi-unit-test-04",
    user: admin
  });
  assert.equal(adminResult.intent, "admin_restricted");
});
