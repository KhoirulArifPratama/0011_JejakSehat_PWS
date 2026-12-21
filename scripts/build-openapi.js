/*
 * Generator dokumentasi OpenAPI 3.0.3 JejakSehat API.
 * Jalankan: npm run docs:build
 * Hasil: docs/openapi.json
 */
const fs = require("fs");
const path = require("path");

const ref = name => ({ $ref: `#/components/schemas/${name}` });

const message = (description, example) => ({
  description,
  content: {
    "application/json": {
      schema: ref("Message"),
      ...(example ? { example: { message: example } } : {})
    }
  }
});

const single = (description, schemaName, example) => ({
  description,
  content: {
    "application/json": {
      schema: ref(schemaName),
      ...(example !== undefined ? { example } : {})
    }
  }
});

const list = (description, schemaName, example) => ({
  description,
  content: {
    "application/json": {
      schema: { type: "array", items: ref(schemaName) },
      ...(example !== undefined ? { example } : {})
    }
  }
});

const body = (schemaName, example, description) => ({
  required: true,
  description,
  content: {
    "application/json": {
      schema: ref(schemaName),
      ...(example !== undefined ? { example } : {})
    }
  }
});

const r400 = () => message("Format JSON pada request body tidak valid.", "Format JSON tidak valid");
const r401 = () =>
  message(
    "Token tidak ada, tidak valid, atau kedaluwarsa. Kirim header Authorization: Bearer <access_token>.",
    "Authorization Bearer token wajib diisi"
  );
const r403Patient = () => message("Akses data medis hanya untuk role PASIEN.", "Akses data medis hanya untuk pasien");
const r403Admin = () => message("Endpoint ini hanya untuk role ADMIN.", "Akses Admin diperlukan");
const r404 = example => message("Data tidak ditemukan atau bukan milik pengguna.", example);
const r422 = example => message("Validasi input gagal.", example);
const r500 = () => message("Terjadi kesalahan server atau inisialisasi database gagal.", "Terjadi kesalahan server");
const r503 = () => message("Database belum siap.", "Database belum siap");
const r429 = () => message("Terlalu banyak pesan dalam satu menit.", "Terlalu banyak pesan. Coba lagi sebentar lagi.");

const pathId = (description = "ID data") => ({
  name: "id",
  in: "path",
  required: true,
  description,
  schema: { type: "integer", minimum: 1 },
  example: 1
});

const queryParam = (name, description, schema, example) => ({
  name,
  in: "query",
  required: false,
  description,
  schema,
  ...(example !== undefined ? { example } : {})
});

const bearerSecurity = [{ bearerAuth: [] }];
const publicSecurity = [];
const optionalSecurity = [{}, { bearerAuth: [] }];

const schemas = {
  Message: {
    type: "object",
    properties: {
      message: { type: "string", example: "Pesan respons" }
    },
    required: ["message"]
  },
  HealthResponse: {
    type: "object",
    properties: {
      service: { type: "string", example: "JejakSehat API" },
      status: { type: "string", example: "ok" }
    },
    required: ["service", "status"]
  },
  User: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      nama: { type: "string", example: "Budi Sehat" },
      email: { type: "string", format: "email", example: "budi@example.com" },
      role: { type: "string", enum: ["PASIEN", "ADMIN"], example: "PASIEN" }
    },
    required: ["id", "nama", "email", "role"]
  },
  RegisterRequest: {
    type: "object",
    properties: {
      nama: { type: "string", minLength: 3, example: "Budi Sehat" },
      email: { type: "string", format: "email", example: "budi@example.com" },
      password: { type: "string", format: "password", minLength: 8, writeOnly: true, example: "Budi12345" }
    },
    required: ["nama", "email", "password"]
  },
  LoginRequest: {
    type: "object",
    properties: {
      email: { type: "string", format: "email", example: "budi@example.com" },
      password: { type: "string", format: "password", writeOnly: true, example: "Budi12345" }
    },
    required: ["email", "password"]
  },
  LoginResponse: {
    type: "object",
    properties: {
      access_token: { type: "string", example: "eyJhbGciOiJIUzI1NiJ9.contoh.access" },
      refresh_token: { type: "string", example: "eyJhbGciOiJIUzI1NiJ9.contoh.refresh" },
      user: ref("User")
    },
    required: ["access_token", "refresh_token", "user"]
  },
  RefreshRequest: {
    type: "object",
    properties: {
      refresh_token: { type: "string", example: "eyJhbGciOiJIUzI1NiJ9.contoh.refresh" }
    },
    required: ["refresh_token"]
  },
  RefreshResponse: {
    type: "object",
    properties: {
      access_token: { type: "string", example: "eyJhbGciOiJIUzI1NiJ9.contoh.access-baru" }
    },
    required: ["access_token"]
  },
  Anggota: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      user_id: { type: "integer", example: 1 },
      nama_lengkap: { type: "string", example: "Siti Sehat" },
      hubungan: { type: "string", example: "ANAK" },
      tanggal_lahir: { type: "string", format: "date", nullable: true, example: "2015-05-12" },
      jenis_kelamin: { type: "string", enum: ["L", "P"], nullable: true, example: "P" },
      golongan_darah: { type: "string", nullable: true, example: "O" },
      tinggi_cm: { type: "integer", nullable: true, example: 120 },
      berat_kg: { type: "number", format: "float", nullable: true, example: 25 },
      catatan: { type: "string", nullable: true, example: "Alergi debu" },
      created_at: { type: "string", format: "date-time", example: "2026-11-01T09:00:00.000Z" },
      updated_at: { type: "string", format: "date-time", example: "2026-11-01T09:00:00.000Z" }
    },
    required: ["id", "nama_lengkap", "hubungan"]
  },
  AnggotaRequest: {
    type: "object",
    properties: {
      nama_lengkap: { type: "string", minLength: 2, example: "Siti Sehat" },
      hubungan: { type: "string", example: "ANAK", description: "DIRI_SENDIRI, PASANGAN, ANAK, ORANG_TUA, SAUDARA, atau LAINNYA" },
      tanggal_lahir: { type: "string", format: "date", nullable: true, example: "2015-05-12", description: "Opsional, tidak boleh di masa depan." },
      jenis_kelamin: { type: "string", enum: ["L", "P"], nullable: true, example: "P" },
      golongan_darah: { type: "string", nullable: true, example: "O" },
      tinggi_cm: { type: "integer", minimum: 30, maximum: 250, nullable: true, example: 120 },
      berat_kg: { type: "number", minimum: 1, maximum: 300, nullable: true, example: 25 },
      catatan: { type: "string", nullable: true, example: "Alergi debu" }
    },
    required: ["nama_lengkap", "hubungan"]
  },
  Riwayat: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      anggota_id: { type: "integer", example: 1 },
      anggota_nama: { type: "string", nullable: true, example: "Siti Sehat" },
      kategori: { type: "string", enum: ["PENYAKIT", "ALERGI"], example: "ALERGI" },
      nama: { type: "string", example: "Debu" },
      tanggal_mulai: { type: "string", format: "date", nullable: true, example: "2024-01-10" },
      status: { type: "string", enum: ["AKTIF", "TERKENDALI", "SEMBUH"], example: "AKTIF" },
      tingkat_keparahan: { type: "string", nullable: true, example: "RINGAN" },
      gejala_reaksi: { type: "string", nullable: true, example: "Bersin dan gatal" },
      catatan: { type: "string", nullable: true, example: "Kambuh saat musim debu" }
    },
    required: ["id", "anggota_id", "kategori", "nama", "status"]
  },
  RiwayatCreateRequest: {
    type: "object",
    properties: {
      anggota_id: { type: "integer", example: 1 },
      kategori: { type: "string", enum: ["PENYAKIT", "ALERGI"], example: "ALERGI" },
      nama: { type: "string", example: "Debu" },
      tanggal_mulai: { type: "string", format: "date", nullable: true, example: "2024-01-10" },
      status: { type: "string", enum: ["AKTIF", "TERKENDALI", "SEMBUH"], default: "AKTIF", example: "AKTIF" },
      tingkat_keparahan: { type: "string", nullable: true, example: "RINGAN", description: "Wajib diisi untuk kategori ALERGI." },
      gejala_reaksi: { type: "string", nullable: true, example: "Bersin dan gatal" },
      catatan: { type: "string", nullable: true, example: "Kambuh saat musim debu" }
    },
    required: ["anggota_id", "kategori", "nama"]
  },
  RiwayatUpdateRequest: {
    type: "object",
    properties: {
      kategori: { type: "string", enum: ["PENYAKIT", "ALERGI"], example: "ALERGI" },
      nama: { type: "string", example: "Debu" },
      tanggal_mulai: { type: "string", format: "date", nullable: true, example: "2024-01-10" },
      status: { type: "string", enum: ["AKTIF", "TERKENDALI", "SEMBUH"], default: "AKTIF", example: "AKTIF" },
      tingkat_keparahan: { type: "string", nullable: true, example: "RINGAN" },
      gejala_reaksi: { type: "string", nullable: true, example: "Bersin dan gatal" },
      catatan: { type: "string", nullable: true, example: "Kambuh saat musim debu" }
    },
    required: ["kategori", "nama"]
  },
  Faskes: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      nama: { type: "string", example: "Puskesmas Dago" },
      jenis: { type: "string", example: "PUSKESMAS" },
      alamat: { type: "string", nullable: true, example: "Jl. Ir. H. Juanda No. 1" },
      kota: { type: "string", nullable: true, example: "Bandung" },
      telepon: { type: "string", nullable: true, example: "022-2501234" }
    },
    required: ["id", "nama", "jenis"]
  },
  FaskesRequest: {
    type: "object",
    properties: {
      nama: { type: "string", example: "Puskesmas Dago" },
      jenis: { type: "string", example: "PUSKESMAS", description: "RUMAH_SAKIT, KLINIK, PUSKESMAS, LABORATORIUM, atau APOTEK" },
      alamat: { type: "string", nullable: true, example: "Jl. Ir. H. Juanda No. 1" },
      kota: { type: "string", nullable: true, example: "Bandung" },
      telepon: { type: "string", nullable: true, example: "022-2501234", description: "Hanya angka, spasi, +, dan -." }
    },
    required: ["nama", "jenis"]
  },
  Kunjungan: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      anggota_id: { type: "integer", example: 1 },
      faskes_id: { type: "integer", example: 1 },
      riwayat_id: { type: "integer", nullable: true, example: 1 },
      tanggal_kunjungan: { type: "string", format: "date", example: "2026-11-01" },
      nama_dokter: { type: "string", nullable: true, example: "dr. Ani" },
      keluhan: { type: "string", nullable: true, example: "Demam 2 hari" },
      diagnosis: { type: "string", nullable: true, example: "Infeksi virus saluran napas atas" },
      tindakan_terapi: { type: "string", nullable: true, example: "Parasetamol dan istirahat" },
      catatan: { type: "string", nullable: true, example: "Kontrol bila demam >3 hari" },
      faskes_nama: { type: "string", nullable: true, example: "Puskesmas Dago" },
      faskes_alamat: { type: "string", nullable: true, example: "Jl. Ir. H. Juanda No. 1" }
    },
    required: ["id", "anggota_id", "faskes_id", "tanggal_kunjungan"]
  },
  KunjunganCreateRequest: {
    type: "object",
    description: "Minimal salah satu dari keluhan atau diagnosis wajib diisi.",
    properties: {
      anggota_id: { type: "integer", example: 1 },
      faskes_id: { type: "integer", example: 1 },
      riwayat_id: { type: "integer", nullable: true, example: 1 },
      tanggal_kunjungan: { type: "string", format: "date", example: "2026-11-01" },
      nama_dokter: { type: "string", nullable: true, example: "dr. Ani" },
      keluhan: { type: "string", nullable: true, example: "Demam 2 hari" },
      diagnosis: { type: "string", nullable: true, example: "Infeksi virus saluran napas atas" },
      tindakan_terapi: { type: "string", nullable: true, example: "Parasetamol dan istirahat" },
      catatan: { type: "string", nullable: true, example: "Kontrol bila demam >3 hari" }
    },
    required: ["anggota_id", "faskes_id", "tanggal_kunjungan"]
  },
  KunjunganUpdateRequest: {
    type: "object",
    description: "Minimal salah satu dari keluhan atau diagnosis wajib diisi.",
    properties: {
      faskes_id: { type: "integer", example: 1 },
      riwayat_id: { type: "integer", nullable: true, example: 1 },
      tanggal_kunjungan: { type: "string", format: "date", example: "2026-11-01" },
      nama_dokter: { type: "string", nullable: true, example: "dr. Ani" },
      keluhan: { type: "string", nullable: true, example: "Demam 2 hari" },
      diagnosis: { type: "string", nullable: true, example: "Infeksi virus saluran napas atas" },
      tindakan_terapi: { type: "string", nullable: true, example: "Parasetamol dan istirahat" },
      catatan: { type: "string", nullable: true, example: "Kontrol bila demam >3 hari" }
    },
    required: ["faskes_id", "tanggal_kunjungan"]
  },
  Dokumen: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      kunjungan_id: { type: "integer", example: 1 },
      judul: { type: "string", example: "Hasil Laboratorium Darah" },
      jenis: { type: "string", example: "HASIL_LAB" },
      nama_berkas: { type: "string", example: "hasil_lab_2026.jpg" },
      mime_type: { type: "string", enum: ["image/jpeg", "image/png"], example: "image/jpeg" },
      ukuran_kb: { type: "integer", example: 850 },
      tanggal_dokumen: { type: "string", format: "date", nullable: true, example: "2026-11-01" },
      catatan: { type: "string", nullable: true, example: "Hemoglobin normal" }
    },
    required: ["id", "kunjungan_id", "judul", "jenis", "nama_berkas", "mime_type", "ukuran_kb"]
  },
  DokumenCreateRequest: {
    type: "object",
    properties: {
      kunjungan_id: { type: "integer", example: 1 },
      judul: { type: "string", example: "Hasil Laboratorium Darah" },
      jenis: { type: "string", example: "HASIL_LAB" },
      nama_berkas: { type: "string", example: "hasil_lab_2026.jpg" },
      mime_type: { type: "string", enum: ["image/jpeg", "image/png"], example: "image/jpeg" },
      ukuran_kb: { type: "integer", minimum: 1, maximum: 5120, example: 850 },
      tanggal_dokumen: { type: "string", format: "date", nullable: true, example: "2026-11-01" },
      catatan: { type: "string", nullable: true, example: "Hemoglobin normal" }
    },
    required: ["kunjungan_id", "judul", "jenis", "nama_berkas", "mime_type", "ukuran_kb"]
  },
  DokumenUpdateRequest: {
    type: "object",
    properties: {
      judul: { type: "string", example: "Hasil Laboratorium Darah (Revisi)" },
      jenis: { type: "string", example: "HASIL_LAB" },
      tanggal_dokumen: { type: "string", format: "date", nullable: true, example: "2026-11-01" },
      catatan: { type: "string", nullable: true, example: "Hemoglobin normal" }
    },
    required: ["judul", "jenis"]
  },
  ChatRequest: {
    type: "object",
    properties: {
      message: { type: "string", minLength: 1, maxLength: 500, example: "Apa tips meredakan demam?" },
      session_id: {
        type: "string",
        pattern: "^[A-Za-z0-9_-]{8,64}$",
        nullable: true,
        example: "sesi-demo-001",
        description: "Opsional. Jika kosong, server membuat UUID baru."
      }
    },
    required: ["message"]
  },
  ChatResponse: {
    type: "object",
    properties: {
      reply: { type: "string", example: "🌡️ **Demam**\n• Istirahat cukup dan perbanyak cairan..." },
      intent: { type: "string", example: "health_demam" },
      suggestions: {
        type: "array",
        items: { type: "string" },
        example: ["Tips flu dan batuk", "Cari faskes di Bandung"]
      },
      source: { type: "string", enum: ["rule", "llm"], example: "rule" },
      session_id: { type: "string", example: "sesi-demo-001" },
      created_at: { type: "string", format: "date-time", example: "2026-11-01T09:00:00.000Z" }
    },
    required: ["reply", "intent", "suggestions", "source", "session_id", "created_at"]
  },
  ChatSuggestionsResponse: {
    type: "object",
    properties: {
      suggestions: {
        type: "array",
        items: { type: "string" },
        example: ["Apa itu JejakSehat?", "Tips meredakan demam", "Ringkasan data saya"]
      }
    },
    required: ["suggestions"]
  },
  ChatMessage: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      session_id: { type: "string", example: "sesi-demo-001" },
      role: { type: "string", enum: ["user", "assistant"], example: "user" },
      message: { type: "string", example: "Apa tips meredakan demam?" },
      intent: { type: "string", nullable: true, example: "health_demam" },
      created_at: { type: "string", format: "date-time", example: "2026-11-01T09:00:00.000Z" }
    },
    required: ["id", "session_id", "role", "message", "created_at"]
  },
  ChatHistoryResponse: {
    type: "object",
    properties: {
      messages: {
        type: "array",
        items: ref("ChatMessage")
      }
    },
    required: ["messages"]
  }
};

const contohAnggota = {
  id: 1,
  user_id: 1,
  nama_lengkap: "Siti Sehat",
  hubungan: "ANAK",
  tanggal_lahir: "2015-05-12",
  jenis_kelamin: "P",
  golongan_darah: "O",
  tinggi_cm: 120,
  berat_kg: 25,
  catatan: "Alergi debu"
};

const contohRiwayat = {
  id: 1,
  anggota_id: 1,
  anggota_nama: "Siti Sehat",
  kategori: "ALERGI",
  nama: "Debu",
  tanggal_mulai: "2024-01-10",
  status: "AKTIF",
  tingkat_keparahan: "RINGAN",
  gejala_reaksi: "Bersin dan gatal",
  catatan: "Kambuh saat musim debu"
};

const contohFaskes = {
  id: 1,
  nama: "Puskesmas Dago",
  jenis: "PUSKESMAS",
  alamat: "Jl. Ir. H. Juanda No. 1",
  kota: "Bandung",
  telepon: "022-2501234"
};

const contohKunjungan = {
  id: 1,
  anggota_id: 1,
  faskes_id: 1,
  riwayat_id: null,
  tanggal_kunjungan: "2026-11-01",
  nama_dokter: "dr. Ani",
  keluhan: "Demam 2 hari",
  diagnosis: "Infeksi virus saluran napas atas",
  tindakan_terapi: "Parasetamol dan istirahat",
  catatan: "Kontrol bila demam >3 hari",
  faskes_nama: "Puskesmas Dago",
  faskes_alamat: "Jl. Ir. H. Juanda No. 1"
};

const contohDokumen = {
  id: 1,
  kunjungan_id: 1,
  judul: "Hasil Laboratorium Darah",
  jenis: "HASIL_LAB",
  nama_berkas: "hasil_lab_2026.jpg",
  mime_type: "image/jpeg",
  ukuran_kb: 850,
  tanggal_dokumen: "2026-11-01",
  catatan: "Hemoglobin normal"
};

const qSearch = description =>
  queryParam("q", description, { type: "string" }, "demam");

const paths = {
  "/health": {
    get: {
      tags: ["Health"],
      summary: "Health check layanan",
      description: "Mengembalikan status layanan tanpa memerlukan autentikasi maupun koneksi database.",
      operationId: "healthCheck",
      security: publicSecurity,
      responses: {
        200: single("Layanan aktif.", "HealthResponse", { service: "JejakSehat API", status: "ok" })
      }
    }
  },

  "/auth/register": {
    post: {
      tags: ["Authentication"],
      summary: "Registrasi akun pasien",
      description: "Membuat akun baru dengan role PASIEN. Password di-hash memakai bcrypt.",
      operationId: "register",
      security: publicSecurity,
      requestBody: body("RegisterRequest"),
      responses: {
        201: single("Registrasi berhasil.", "User", {
          id: 1,
          nama: "Budi Sehat",
          email: "budi@example.com",
          role: "PASIEN"
        }),
        400: r400(),
        409: message("Email sudah terdaftar.", "Email sudah terdaftar"),
        422: r422("Nama minimal 3 karakter, email valid, dan password minimal 8 karakter"),
        500: r500()
      }
    }
  },

  "/auth/login": {
    post: {
      tags: ["Authentication"],
      summary: "Login dan mendapatkan access token + refresh token",
      description:
        "Access token berlaku 15 menit. Refresh token berlaku 7 hari dan disimpan sebagai hash di database.",
      operationId: "login",
      security: publicSecurity,
      requestBody: body("LoginRequest"),
      responses: {
        200: single("Login berhasil.", "LoginResponse", {
          access_token: "eyJhbGciOiJIUzI1NiJ9.contoh.access",
          refresh_token: "eyJhbGciOiJIUzI1NiJ9.contoh.refresh",
          user: { id: 1, nama: "Budi Sehat", email: "budi@example.com", role: "PASIEN" }
        }),
        400: r400(),
        401: message("Email atau password salah.", "Email atau password salah"),
        422: r422("Format email tidak valid"),
        500: r500()
      }
    }
  },

  "/auth/refresh": {
    post: {
      tags: ["Authentication"],
      summary: "Memperbarui access token menggunakan refresh token",
      description: "Endpoint ini tidak memerlukan access token. Refresh token harus masih aktif dan belum dicabut.",
      operationId: "refreshToken",
      security: publicSecurity,
      requestBody: body("RefreshRequest"),
      responses: {
        200: single("Access token baru.", "RefreshResponse", {
          access_token: "eyJhbGciOiJIUzI1NiJ9.contoh.access-baru"
        }),
        400: r400(),
        401: message("Refresh token tidak ada, tidak valid, atau kedaluwarsa.", "Refresh token kedaluwarsa atau tidak valid"),
        500: r500()
      }
    }
  },

  "/auth/logout": {
    post: {
      tags: ["Authentication"],
      summary: "Logout dan mencabut seluruh refresh token pengguna",
      operationId: "logout",
      security: bearerSecurity,
      responses: {
        200: message("Logout berhasil.", "Logout berhasil"),
        401: r401(),
        500: r500()
      }
    }
  },

  "/auth/me": {
    get: {
      tags: ["Authentication"],
      summary: "Membaca profil pengguna yang sedang login",
      operationId: "getMe",
      security: bearerSecurity,
      responses: {
        200: single("Profil pengguna.", "User", {
          id: 1,
          nama: "Budi Sehat",
          email: "budi@example.com",
          role: "PASIEN"
        }),
        401: r401(),
        500: r500()
      }
    }
  },

  "/anggota": {
    get: {
      tags: ["Anggota Keluarga"],
      summary: "Daftar anggota keluarga milik pengguna (dengan pencarian)",
      operationId: "getAnggota",
      security: bearerSecurity,
      parameters: [qSearch("Cari berdasarkan nama lengkap (case-insensitive).")],
      responses: {
        200: list("Daftar anggota keluarga.", "Anggota", [contohAnggota]),
        401: r401(),
        403: r403Patient(),
        500: r500()
      }
    },
    post: {
      tags: ["Anggota Keluarga"],
      summary: "Menambah anggota keluarga",
      operationId: "createAnggota",
      security: bearerSecurity,
      requestBody: body("AnggotaRequest"),
      responses: {
        201: single("Anggota berhasil dibuat.", "Anggota", { id: 1, ...contohAnggota, user_id: undefined }),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        422: r422("Tinggi harus 30 sampai 250 cm"),
        500: r500()
      }
    }
  },

  "/anggota/{id}": {
    put: {
      tags: ["Anggota Keluarga"],
      summary: "Mengubah anggota keluarga (kirim data lengkap)",
      operationId: "updateAnggota",
      security: bearerSecurity,
      parameters: [pathId("ID anggota keluarga")],
      requestBody: body("AnggotaRequest"),
      responses: {
        200: message("Anggota diperbarui.", "Anggota diperbarui"),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Anggota tidak ditemukan"),
        422: r422("Nama dan hubungan wajib diisi"),
        500: r500()
      }
    },
    delete: {
      tags: ["Anggota Keluarga"],
      summary: "Menghapus anggota keluarga beserta data terkait",
      operationId: "deleteAnggota",
      security: bearerSecurity,
      parameters: [pathId("ID anggota keluarga")],
      responses: {
        204: { description: "Anggota berhasil dihapus." },
        401: r401(),
        403: r403Patient(),
        404: r404("Anggota tidak ditemukan"),
        500: r500()
      }
    }
  },

  "/riwayat": {
    get: {
      tags: ["Riwayat Kesehatan"],
      summary: "Daftar riwayat penyakit/alergi milik pengguna",
      operationId: "getRiwayat",
      security: bearerSecurity,
      parameters: [
        queryParam("anggota_id", "Filter berdasarkan ID anggota keluarga.", { type: "integer", minimum: 1 }, 1),
        queryParam("kategori", "Filter kategori riwayat.", { type: "string", enum: ["PENYAKIT", "ALERGI"] }, "ALERGI"),
        qSearch("Cari berdasarkan nama penyakit/alergi.")
      ],
      responses: {
        200: list("Daftar riwayat kesehatan.", "Riwayat", [contohRiwayat]),
        401: r401(),
        403: r403Patient(),
        422: r422("Kategori harus PENYAKIT atau ALERGI"),
        500: r500()
      }
    },
    post: {
      tags: ["Riwayat Kesehatan"],
      summary: "Menambah riwayat penyakit/alergi",
      operationId: "createRiwayat",
      security: bearerSecurity,
      requestBody: body("RiwayatCreateRequest"),
      responses: {
        201: single("Riwayat berhasil dibuat.", "Riwayat", { ...contohRiwayat, id: 2 }),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Anggota tidak ditemukan"),
        422: r422("Tingkat keparahan wajib untuk alergi"),
        500: r500()
      }
    }
  },

  "/riwayat/{id}": {
    put: {
      tags: ["Riwayat Kesehatan"],
      summary: "Mengubah riwayat penyakit/alergi",
      operationId: "updateRiwayat",
      security: bearerSecurity,
      parameters: [pathId("ID riwayat kesehatan")],
      requestBody: body("RiwayatUpdateRequest"),
      responses: {
        200: message("Riwayat diperbarui.", "Riwayat diperbarui"),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Riwayat tidak ditemukan"),
        422: r422("Kategori harus PENYAKIT atau ALERGI"),
        500: r500()
      }
    },
    delete: {
      tags: ["Riwayat Kesehatan"],
      summary: "Menghapus riwayat penyakit/alergi",
      operationId: "deleteRiwayat",
      security: bearerSecurity,
      parameters: [pathId("ID riwayat kesehatan")],
      responses: {
        204: { description: "Riwayat berhasil dihapus." },
        401: r401(),
        403: r403Patient(),
        404: r404("Riwayat tidak ditemukan"),
        500: r500()
      }
    }
  },

  "/kunjungan": {
    get: {
      tags: ["Kunjungan"],
      summary: "Daftar kunjungan faskes (terbaru lebih dulu, dengan pencarian)",
      operationId: "getKunjungan",
      security: bearerSecurity,
      parameters: [qSearch("Cari pada diagnosis, nama dokter, atau nama faskes.")],
      responses: {
        200: list("Daftar kunjungan.", "Kunjungan", [contohKunjungan]),
        401: r401(),
        403: r403Patient(),
        500: r500()
      }
    },
    post: {
      tags: ["Kunjungan"],
      summary: "Menambah catatan kunjungan",
      operationId: "createKunjungan",
      security: bearerSecurity,
      requestBody: body("KunjunganCreateRequest"),
      responses: {
        201: single("Kunjungan berhasil dibuat.", "Kunjungan", { ...contohKunjungan, id: 1 }),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Anggota tidak ditemukan"),
        422: r422("Tanggal kunjungan tidak boleh di masa depan"),
        500: r500()
      }
    }
  },

  "/kunjungan/{id}": {
    put: {
      tags: ["Kunjungan"],
      summary: "Mengubah catatan kunjungan",
      operationId: "updateKunjungan",
      security: bearerSecurity,
      parameters: [pathId("ID kunjungan")],
      requestBody: body("KunjunganUpdateRequest"),
      responses: {
        200: message("Kunjungan diperbarui.", "Kunjungan diperbarui"),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Kunjungan tidak ditemukan"),
        422: r422("Faskes, tanggal, dan keluhan/diagnosis wajib diisi"),
        500: r500()
      }
    },
    delete: {
      tags: ["Kunjungan"],
      summary: "Menghapus kunjungan (dokumen terkait ikut terhapus)",
      operationId: "deleteKunjungan",
      security: bearerSecurity,
      parameters: [pathId("ID kunjungan")],
      responses: {
        204: { description: "Kunjungan berhasil dihapus." },
        401: r401(),
        403: r403Patient(),
        404: r404("Kunjungan tidak ditemukan"),
        500: r500()
      }
    }
  },

  "/dokumen": {
    get: {
      tags: ["Dokumen Medis"],
      summary: "Daftar metadata dokumen medis milik pengguna",
      description: "Backend hanya menyimpan metadata; berkas gambar disimpan di perangkat Android.",
      operationId: "getDokumen",
      security: bearerSecurity,
      parameters: [qSearch("Cari berdasarkan judul dokumen.")],
      responses: {
        200: list("Daftar metadata dokumen.", "Dokumen", [contohDokumen]),
        401: r401(),
        403: r403Patient(),
        500: r500()
      }
    },
    post: {
      tags: ["Dokumen Medis"],
      summary: "Menambah metadata dokumen medis",
      description: "Hanya menerima image/jpeg atau image/png dengan ukuran maksimal 5120 KB.",
      operationId: "createDokumen",
      security: bearerSecurity,
      requestBody: body("DokumenCreateRequest"),
      responses: {
        201: single("Dokumen berhasil dibuat.", "Dokumen", contohDokumen),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Kunjungan tidak ditemukan"),
        422: r422("Dokumen harus JPG/PNG dan maksimal 5 MB"),
        500: r500()
      }
    }
  },

  "/dokumen/{id}": {
    put: {
      tags: ["Dokumen Medis"],
      summary: "Mengubah metadata dokumen medis",
      operationId: "updateDokumen",
      security: bearerSecurity,
      parameters: [pathId("ID dokumen medis")],
      requestBody: body("DokumenUpdateRequest"),
      responses: {
        200: message("Dokumen diperbarui.", "Dokumen diperbarui"),
        400: r400(),
        401: r401(),
        403: r403Patient(),
        404: r404("Dokumen tidak ditemukan"),
        422: r422("Judul dan jenis dokumen wajib diisi"),
        500: r500()
      }
    },
    delete: {
      tags: ["Dokumen Medis"],
      summary: "Menghapus metadata dokumen medis",
      operationId: "deleteDokumen",
      security: bearerSecurity,
      parameters: [pathId("ID dokumen medis")],
      responses: {
        204: { description: "Dokumen berhasil dihapus." },
        401: r401(),
        403: r403Patient(),
        404: r404("Dokumen tidak ditemukan"),
        500: r500()
      }
    }
  },

  "/faskes": {
    get: {
      tags: ["Faskes"],
      summary: "Daftar fasilitas kesehatan (semua role)",
      operationId: "getFaskes",
      security: bearerSecurity,
      parameters: [
        qSearch("Cari berdasarkan nama atau kota faskes."),
        queryParam(
          "jenis",
          "Filter jenis faskes.",
          { type: "string" },
          "PUSKESMAS"
        )
      ],
      responses: {
        200: list("Daftar faskes.", "Faskes", [contohFaskes]),
        401: r401(),
        500: r500()
      }
    },
    post: {
      tags: ["Faskes"],
      summary: "Menambah faskes (khusus ADMIN)",
      operationId: "createFaskes",
      security: bearerSecurity,
      requestBody: body("FaskesRequest"),
      responses: {
        201: single("Faskes berhasil dibuat.", "Faskes", contohFaskes),
        400: r400(),
        401: r401(),
        403: r403Admin(),
        409: message("Nama dan kota faskes sudah terdaftar.", "Faskes dengan nama dan kota tersebut sudah terdaftar"),
        422: r422("Format telepon tidak valid"),
        500: r500()
      }
    }
  },

  "/faskes/{id}": {
    put: {
      tags: ["Faskes"],
      summary: "Mengubah faskes (khusus ADMIN)",
      operationId: "updateFaskes",
      security: bearerSecurity,
      parameters: [pathId("ID faskes")],
      requestBody: body("FaskesRequest"),
      responses: {
        200: message("Faskes diperbarui.", "Faskes diperbarui"),
        400: r400(),
        401: r401(),
        403: r403Admin(),
        404: r404("Faskes tidak ditemukan"),
        409: message("Nama dan kota faskes sudah terdaftar.", "Faskes dengan nama dan kota tersebut sudah terdaftar"),
        422: r422("Nama dan jenis wajib diisi"),
        500: r500()
      }
    },
    delete: {
      tags: ["Faskes"],
      summary: "Menghapus faskes (khusus ADMIN)",
      description: "Faskes yang masih dipakai oleh kunjungan tidak dapat dihapus (409).",
      operationId: "deleteFaskes",
      security: bearerSecurity,
      parameters: [pathId("ID faskes")],
      responses: {
        204: { description: "Faskes berhasil dihapus." },
        401: r401(),
        403: r403Admin(),
        404: r404("Faskes tidak ditemukan"),
        409: message("Faskes masih digunakan oleh kunjungan.", "Faskes masih digunakan oleh kunjungan"),
        500: r500()
      }
    }
  },

  "/chat": {
    post: {
      tags: ["Chatbot"],
      summary: "Kirim pesan ke JejakSehat Assistant",
      description: [
        "Endpoint chatbot publik dengan autentikasi opsional.",
        "Tanpa token: menjawab pertanyaan umum (sapaan, cara memakai API, tips kesehatan) memakai mesin aturan.",
        "Dengan Bearer token role PASIEN: dapat menjawab ringkasan data pribadi (anggota, riwayat, kunjungan).",
        "Dengan Bearer token role ADMIN: dapat mencari faskes; tidak dapat membaca data medis pasien.",
        "Jika CHAT_LLM_API_KEY diisi, pertanyaan yang tidak dikenali mesin aturan dapat dijawab LLM (fallback otomatis ke rule-based bila gagal).",
        "Riwayat chat disimpan bila database sudah siap. Dibatasi CHAT_RATE_LIMIT_MAX pesan/menit per IP (default 30)."
      ].join(" "),
      operationId: "sendChatMessage",
      security: optionalSecurity,
      requestBody: body("ChatRequest"),
      responses: {
        200: single("Balasan chatbot.", "ChatResponse", {
          reply: "🌡️ **Demam**\n• Istirahat cukup dan perbanyak cairan...\n\nℹ️ Informasi ini bersifat edukasi, bukan diagnosis medis.",
          intent: "health_demam",
          suggestions: ["Tips flu dan batuk", "Cari faskes di Bandung"],
          source: "rule",
          session_id: "sesi-demo-001",
          created_at: "2026-11-01T09:00:00.000Z"
        }),
        400: r400(),
        422: r422("Pesan wajib diisi (1-500 karakter)"),
        429: r429(),
        500: r500()
      }
    }
  },

  "/chat/suggestions": {
    get: {
      tags: ["Chatbot"],
      summary: "Daftar pertanyaan cepat yang disarankan",
      description: "Jika mengirim Bearer token PASIEN, saran yang dikembalikan mencakup pertanyaan personal.",
      operationId: "getChatSuggestions",
      security: optionalSecurity,
      responses: {
        200: single("Daftar saran pertanyaan.", "ChatSuggestionsResponse", {
          suggestions: ["Apa itu JejakSehat?", "Tips meredakan demam", "Ringkasan data saya"]
        }),
        500: r500()
      }
    }
  },

  "/chat/history": {
    get: {
      tags: ["Chatbot"],
      summary: "Riwayat chat milik pengguna yang login",
      operationId: "getChatHistory",
      security: bearerSecurity,
      parameters: [
        queryParam(
          "session_id",
          "Filter berdasarkan ID sesi (8-64 karakter huruf, angka, - atau _).",
          { type: "string", pattern: "^[A-Za-z0-9_-]{8,64}$" },
          "sesi-demo-001"
        )
      ],
      responses: {
        200: single("Riwayat chat.", "ChatHistoryResponse", {
          messages: [
            {
              id: 1,
              session_id: "sesi-demo-001",
              role: "user",
              message: "Apa tips meredakan demam?",
              intent: "health_demam",
              created_at: "2026-11-01T09:00:00.000Z"
            }
          ]
        }),
        401: r401(),
        422: r422("session_id tidak valid"),
        503: r503(),
        500: r500()
      }
    },
    delete: {
      tags: ["Chatbot"],
      summary: "Menghapus riwayat chat milik pengguna yang login",
      operationId: "clearChatHistory",
      security: bearerSecurity,
      parameters: [
        queryParam(
          "session_id",
          "Opsional. Jika diisi, hanya riwayat sesi tersebut yang dihapus.",
          { type: "string", pattern: "^[A-Za-z0-9_-]{8,64}$" },
          "sesi-demo-001"
        )
      ],
      responses: {
        200: message("Riwayat chat dihapus.", "Riwayat chat dihapus"),
        401: r401(),
        422: r422("session_id tidak valid"),
        503: r503(),
        500: r500()
      }
    }
  }
};

// Hilangkan field user_id bernilai undefined dari contoh createAnggota.
// JSON.stringify otomatis membuang undefined, tetapi ini menjaga objek tetap bersih.
delete paths["/anggota"].post.responses[201].content["application/json"].example.user_id;

const spec = {
  openapi: "3.0.3",
  info: {
    title: "JejakSehat API",
    version: "1.0.0",
    description: [
      "REST API JejakSehat untuk mengelola rekam medis keluarga: autentikasi JWT (access + refresh token), role PASIEN/ADMIN, anggota keluarga, riwayat penyakit/alergi, kunjungan, dokumen medis, faskes, serta chatbot JejakSehat Assistant.",
      "",
      "**Cara mencoba di Swagger UI:**",
      "1. Jalankan `POST /auth/register` untuk membuat akun pasien, atau gunakan akun yang sudah ada.",
      "2. Jalankan `POST /auth/login`, salin `access_token`.",
      "3. Klik tombol **Authorize**, tempel `access_token` (tanpa awalan `Bearer `), lalu klik **Authorize**.",
      "4. Endpoint `/chat` bersifat publik; token bersifat opsional untuk jawaban personal.",
      "",
      "**Catatan deployment:** Base URL mengikuti domain aktif (lokal atau Vercel). Database production memakai `POSTGRES_URL` (Supabase PostgreSQL).",
      "Tampilan chatbot tersedia di `/chat`."
    ].join("\n")
  },
  servers: [
    {
      url: "/api",
      description: "Server aktif (lokal atau Vercel)"
    }
  ],
  tags: [
    { name: "Health", description: "Status layanan" },
    { name: "Authentication", description: "Register, login, refresh token, logout, profil" },
    { name: "Anggota Keluarga", description: "CRUD + pencarian anggota keluarga (role PASIEN)" },
    { name: "Riwayat Kesehatan", description: "CRUD + filter riwayat penyakit/alergi (role PASIEN)" },
    { name: "Kunjungan", description: "CRUD + pencarian kunjungan faskes (role PASIEN)" },
    { name: "Dokumen Medis", description: "CRUD + pencarian metadata dokumen medis (role PASIEN)" },
    { name: "Faskes", description: "Lihat untuk semua role; kelola khusus ADMIN" },
    { name: "Chatbot", description: "JejakSehat Assistant: tanya jawab kesehatan, panduan API, data personal, dan faskes" }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Access token dari POST /auth/login atau POST /auth/refresh."
      }
    },
    schemas
  },
  paths
};

const outputPath = path.join(__dirname, "..", "docs", "openapi.json");
fs.writeFileSync(outputPath, JSON.stringify(spec, null, 2) + "\n", "utf8");

const operationCount = Object.values(paths).reduce((sum, ops) => sum + Object.keys(ops).length, 0);
console.log(`docs/openapi.json ditulis: ${operationCount} operasi, ${Object.keys(schemas).length} schema.`);
