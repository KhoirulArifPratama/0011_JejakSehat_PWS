# JejakSehat API — Final Project Pengembangan Web Service

Backend REST API untuk aplikasi kesehatan keluarga **JejakSehat** (kompatibel dengan aplikasi Android JejakSehat), dilengkapi **Swagger/OpenAPI 3.0.3**, **JWT access + refresh token**, **role-based access control (PASIEN/ADMIN)**, **PostgreSQL + Sequelize**, serta **bonus chatbot JejakSehat Assistant** beserta tampilan UI-nya.

> Stack: Node.js · Express 4 · PostgreSQL · Sequelize 6 · JWT · bcryptjs · Swagger UI · Vercel

| Tautan | URL |
| --- | --- |
| Swagger UI | https://0011-jejak-sehat-pws.vercel.app/api-docs |
| Spesifikasi OpenAPI | https://0011-jejak-sehat-pws.vercel.app/openapi.json |
| Tampilan Chatbot (bonus) | https://0011-jejak-sehat-pws.vercel.app/chat |
| Health check | https://0011-jejak-sehat-pws.vercel.app/api/health |

---

## 1. Identitas & Tautan Pengumpulan

| Item | Keterangan |
| --- | --- |
| Nama | Khoirul Arif Pratama |
| NIM | `20240140011` |
| Mata Kuliah | Pengembangan Web Service |
| Nama Repo | `0011_JejakSehat_PWS` (format `4NIMBelakang_NamaProject_PWS`) |
| Repo GitHub | https://github.com/KhoirulArifPratama/0011_JejakSehat_PWS |
| ERD (Google Docs) | `GANTI_LINK_GOOGLE_DOCS_ERD` — diagram Mermaid juga tersedia di [docs/ERD.md](docs/ERD.md) |
| Use Case (Google Docs) | `GANTI_LINK_GOOGLE_DOCS_USE_CASE` — daftar use case di [docs/ERD.md](docs/ERD.md) |
| Deploy Vercel | https://0011-jejak-sehat-pws.vercel.app |
| Swagger Online | https://0011-jejak-sehat-pws.vercel.app/api-docs |
| Chatbot Online | https://0011-jejak-sehat-pws.vercel.app/chat |

> Lengkapi tautan Google Docs ERD & Use Case sebelum pengumpulan.

---

## 2. Fitur

### Fitur Wajib
- **Autentikasi JWT**
  - `POST /api/auth/register` — registrasi akun (role otomatis `PASIEN`), password di-hash bcrypt.
  - `POST /api/auth/login` — mengeluarkan `access_token` (15 menit) dan `refresh_token` (7 hari).
  - `POST /api/auth/refresh` — memperbarui `access_token` dari refresh token aktif.
  - `POST /api/auth/logout` — mencabut seluruh refresh token milik pengguna.
  - `GET /api/auth/me` — profil pengguna yang sedang login.
  - Refresh token disimpan di database sebagai **hash SHA-256**, dapat dicabut (`revoked`).
- **Role-Based Access Control**
  - `PASIEN` — mengelola data medis miliknya sendiri: anggota keluarga, riwayat, kunjungan, dokumen medis. Data pasien lain tidak dapat diakses (dibatasi `user_id`).
  - `ADMIN` — mengelola faskes (POST/PUT/DELETE). Admin dapat melihat daftar faskes, tetapi **tidak** dapat membaca data medis pasien (403).
  - Semua role dapat melihat daftar faskes (`GET /api/faskes`).
- **CRUDS lengkap (Create, Read, Update, Delete, Search)** pada 5 entitas:
  1. Anggota Keluarga (`/api/anggota`) — pencarian `q`
  2. Riwayat Kesehatan (`/api/riwayat`) — filter `anggota_id`, `kategori`, pencarian `q`
  3. Kunjungan (`/api/kunjungan`) — pencarian `q` (diagnosis, nama dokter, nama faskes)
  4. Dokumen Medis (`/api/dokumen`) — pencarian `q` (judul)
  5. Faskes (`/api/faskes`) — pencarian `q` (nama/kota), filter `jenis`, kelola khusus ADMIN
- **Relasi database**: 8 tabel saling berelasi (users, refresh_tokens, anggota_keluarga, riwayat_kesehatan, kunjungan, faskes, dokumen_medis, chat_messages).
- **Validasi & Error Handling**: validasi input (tanggal, telepon, email, rentang tinggi/berat, enum, MIME & ukuran dokumen, duplikat faskes), HTTP status sesuai kaidah (`400/401/403/404/409/422/429/500/503`), error handler terpusat, pesan error konsisten dengan backend asli.
- **Konfigurasi**: `dotenv`, seluruh kredensial lewat environment variable, `.env` tidak di-commit.
- **Dokumentasi**: Swagger UI di `/api-docs` + `docs/openapi.json` (OpenAPI 3.0.3) untuk **seluruh 30 operasi endpoint**, lengkap dengan request/response schema, contoh, dan Bearer Auth.
- **Unit test, smoke test Swagger, dan integration test** (lihat bagian Testing).

### Fitur Bonus (5–7%): Chatbot + Tampilan Chatbot
- **JejakSehat Assistant** — chatbot berbahasa Indonesia dengan mesin aturan (rule-based) yang **tetap berfungsi tanpa API key**:
  - Edukasi kesehatan umum: demam, batuk/pilek, sakit kepala, alergi, maag, diare, hipertensi, diabetes, kolesterol, anemia, asma, tidur & stres, pola makan, olahraga, pertolongan pertama, kesehatan anak & imunisasi, kehamilan, obat, gigi, mata, kulit.
  - Deteksi kondisi darurat → arahan segera hubungi **119 / IGD**.
  - Panduan penggunaan API & aplikasi (cara daftar, login, menambah anggota, riwayat, kunjungan, dokumen, faskes admin, Swagger, token).
  - **Data personal** (dengan token PASIEN): ringkasan data, riwayat alergi/penyakit, kunjungan terakhir.
  - **Pencarian faskes** dari database (mis. "Cari faskes di Bandung").
- **UI Chatbot** di `/chat` — desain responsif hijau–teal, saran pertanyaan (quick chips), indikator mengetik, render markdown aman, form login/logout, simpan percakapan & sesi di `localStorage`, tombol bersihkan riwayat, tautan ke Swagger.
- **Riwayat chat** disimpan di tabel `chat_messages` (best effort) + endpoint `GET/DELETE /api/chat/history` untuk pengguna login.
- **Rate limiting** pesan chatbot per IP (default 30/menit, env `CHAT_RATE_LIMIT_MAX`).
- **Integrasi LLM opsional** (OpenAI-compatible) melalui env `CHAT_LLM_*` sebagai fallback pertanyaan umum di luar basis aturan; jika gagal/kosong otomatis kembali ke rule-based.
- Detail lengkap: [docs/CHATBOT.md](docs/CHATBOT.md).

### Kompatibilitas dengan Aplikasi Android JejakSehat
Kontrak API dipertahankan sama dengan backend asli (MySQL/mysql2) yang telah dimigrasikan ke PostgreSQL/Sequelize:
- Endpoint, field JSON (`access_token`, `refresh_token`, `anggota_nama`, `faskes_nama`, `faskes_alamat`, `berat_kg` sebagai angka, dll.), aturan role, dan pesan error utama sama.
- Akun demo untuk mencoba: `admin@jejaksehat.local` / `Admin12345` (ADMIN) dan `budi@jejaksehat.local` / `Budi12345` (PASIEN) setelah menjalankan `npm run seed:demo`.
- Aplikasi Android tetap memakai base URL `/api` seperti semula.

---

## 3. Arsitektur & Struktur Folder

Pola **Model – Controller – Routes – Middleware – Service**:

```
0011_JejakSehat_PWS/
├── index.js                 # Entry point Express; export app untuk Vercel
├── vercel.json              # Konfigurasi deploy Vercel (@vercel/node)
├── schema.sql               # Skema PostgreSQL siap tempel ke Supabase SQL Editor
├── .env.example             # Contoh environment variable (tanpa kredensial asli)
├── .sequelizerc             # Konfigurasi CLI Sequelize
├── config/
│   ├── config.js            # Koneksi DB development (DB_*) & production (POSTGRES_URL + SSL)
│   └── db.js                # authenticate + siapkan koneksi (lazy, sekali per instance)
├── models/                  # Model Sequelize + asosiasi
│   ├── index.js
│   ├── user.js              # users
│   ├── refreshToken.js      # refresh_tokens
│   ├── anggotaKeluarga.js   # anggota_keluarga
│   ├── riwayatKesehatan.js  # riwayat_kesehatan
│   ├── kunjungan.js         # kunjungan
│   ├── dokumenMedis.js      # dokumen_medis
│   ├── faskes.js            # faskes
│   └── chatMessage.js       # chat_messages (bonus chatbot)
├── middleware/
│   ├── authMiddleware.js    # Wajib Bearer access token (401)
│   ├── optionalAuth.js      # Token opsional (chatbot)
│   ├── roleMiddleware.js    # adminOnly & patientOnly (403)
│   └── chatRateLimit.js     # Rate limit endpoint chatbot (429)
├── controller/
│   ├── authController.js
│   ├── anggotaController.js
│   ├── riwayatController.js
│   ├── kunjunganController.js
│   ├── dokumenController.js
│   ├── faskesController.js
│   └── chatController.js
├── routes/
│   ├── api.js               # Routing /api (auth, medis, faskes)
│   └── chat.js              # Routing /api/chat
├── services/
│   ├── chatEngine.js        # Mesin aturan chatbot + format jawaban data
│   ├── chatService.js       # Orkestrasi intent → data DB → jawaban → simpan riwayat
│   └── llmService.js        # Integrasi LLM opsional (OpenAI-compatible)
├── utils/
│   ├── validation.js        # validDate, validPhone, validEmail, cleanString, isPositiveInt
│   ├── token.js             # JWT access/refresh, hashToken, assertSecrets
│   └── asyncRoute.js        # Wrapper handler async → error handler
├── docs/
│   ├── swagger.js           # Menyajikan /api-docs (Swagger UI) & /openapi.json
│   ├── openapi.json         # Hasil generate: OpenAPI 3.0.3 (30 operasi, 26 schema)
│   ├── API.md               # Panduan pemakaian API + contoh request/response
│   ├── CHATBOT.md           # Dokumentasi chatbot & UI
│   ├── DEPLOYMENT.md        # Langkah deploy Supabase + Vercel
│   └── ERD.md               # ERD (Mermaid), relasi, dan daftar Use Case
├── scripts/
│   └── build-openapi.js     # Generator docs/openapi.json (`npm run docs:build`)
├── seeders/
│   ├── adminSeeder.js       # Buat/perbarui akun ADMIN
│   └── demoSeeder.js        # Data demo (admin, pasien, 6 faskes, contoh medis)
├── public/
│   ├── chat.html            # UI chatbot
│   ├── chat.css
│   └── chat.js
└── tests/
    ├── validation.test.js   # Unit test validasi
    ├── security.test.js     # Unit test JWT, hash, placeholder secret, rate limit
    ├── chatbot.test.js      # Unit test mesin aturan & service chatbot
    ├── swagger.test.js      # Smoke test OpenAPI ↔ route, Swagger UI, proteksi 401, UI chat
    └── integration.test.js  # End-to-end test dengan PostgreSQL nyata (database sementara)
```

**Alur request**:
`Request → CORS/JSON parser → (route publik: docs, UI chat, health, /api/chat) → middleware inisialisasi database → routes /api → authMiddleware → roleMiddleware → controller → model Sequelize → response JSON` dan error apa pun diteruskan ke error handler terpusat (`400` JSON rusak, `500` error tak terduga).

> Chatbot dipasang **sebelum** middleware database agar pertanyaan umum tetap terjawab walau database sedang belum siap.

---

## 4. Teknologi

| Komponen | Teknologi |
| --- | --- |
| Runtime | Node.js ≥ 18 (diuji Node 24) |
| Web framework | Express 4 |
| Database | PostgreSQL (lokal & Supabase) |
| ORM | Sequelize 6 + `pg` + `pg-hstore` |
| Autentikasi | `jsonwebtoken` (HS256), `bcryptjs` |
| Dokumentasi | OpenAPI 3.0.3 + Swagger UI 5 |
| Lain-lain | `cors`, `dotenv` |
| Deploy | Vercel Serverless Functions (`@vercel/node`) |

---

## 5. Skema Database & Relasi

8 tabel: `users`, `refresh_tokens`, `anggota_keluarga`, `riwayat_kesehatan`, `kunjungan`, `faskes`, `dokumen_medis`, `chat_messages`.

```
users 1 ─── N anggota_keluarga 1 ─── N riwayat_kesehatan
  │                  │
  │                  └── N kunjungan N ─── 1 faskes
  │                          │       └── 0..1 riwayat_kesehatan (opsional)
  │                          └── N dokumen_medis
  ├── N refresh_tokens
  └── N chat_messages (user_id NULL untuk tamu)
```

- Hapus `users` → `refresh_tokens`, `anggota_keluarga` ikut terhapus; `chat_messages.user_id` menjadi `NULL`.
- Hapus `anggota_keluarga` → `riwayat_kesehatan` & `kunjungan` ikut terhapus (cascade).
- Hapus `kunjungan` → `dokumen_medis` ikut terhapus; `riwayat_kesehatan` yang dihapus membuat `kunjungan.riwayat_id` menjadi `NULL`.
- Hapus `faskes` ditolak (409) bila masih dipakai kunjungan (`ON DELETE RESTRICT`).

Detail atribut, ERD Mermaid, dan Use Case: **[docs/ERD.md](docs/ERD.md)**. Skema SQL siap pakai: [schema.sql](schema.sql).

---

## 6. Cara Menjalankan Lokal

Prasyarat: Node.js ≥ 18, npm, PostgreSQL (lokal atau Supabase).

```bash
# 1. Install dependencies
npm install

# 2. Salin konfigurasi environment
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env

# 3. Edit .env: isi DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD,
#    serta JWT_ACCESS_SECRET & JWT_REFRESH_SECRET dengan string acak panjang (≥32 karakter).
#    Nilai yang masih diawali "ganti_" akan ditolak saat server start.

# 4. Siapkan database (pilih salah satu)
#    a) Buat database kosong, mis. `createdb jejaksehat`, lalu jalankan schema.sql:
psql -U postgres -d jejaksehat -f schema.sql
#    b) Atau biarkan server membuat tabel otomatis lewat sequelize.sync() saat start.

# 5. (Opsional) Isi data awal
npm run seed:admin          # akun ADMIN dari ADMIN_EMAIL & ADMIN_PASSWORD
npm run seed:demo           # admin + pasien demo + 6 faskes + contoh data medis

# 6. Jalankan server
npm run dev                 # node --watch index.js
# atau
npm start
```

Server berjalan di `http://localhost:3000` (ubah `PORT` di `.env`):
- Swagger UI: `http://localhost:3000/api-docs`
- UI Chatbot: `http://localhost:3000/chat`
- Health: `http://localhost:3000/api/health`

> `npm run seed:demo` membuat akun demo `budi@jejaksehat.local / Budi12345` (PASIEN) dan `admin@jejaksehat.local / Admin12345` (ADMIN). **Jangan pakai password demo di production.**

### Environment Variables

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `PORT` | tidak | Port server lokal (default `3000`). |
| `NODE_ENV` | tidak | `development` (default) atau `production`. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | ya (lokal) | Koneksi PostgreSQL lokal/development. `DB_PASSWORD` juga membaca alias `DB_PASS`; `DB_NAME` membaca alias `DB_DATABASE`. |
| `POSTGRES_URL` | ya (production) | Connection string PostgreSQL cloud (Supabase/Vercel Postgres). Fallback: `DATABASE_URL`. Koneksi production memakai SSL. |
| `JWT_ACCESS_SECRET` | ya | Secret access token (15 menit). String acak panjang; tidak boleh diawali `ganti_`. |
| `JWT_REFRESH_SECRET` | ya | Secret refresh token (7 hari). String acak panjang; tidak boleh diawali `ganti_`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | seeder | Dipakai `npm run seed:admin`. Email valid, password ≥ 8 karakter. |
| `CHAT_LLM_API_URL` | tidak | Endpoint chat completions OpenAI-compatible untuk fallback LLM. |
| `CHAT_LLM_API_KEY` | tidak | API key LLM. Jika URL/key kosong → murni rule-based. |
| `CHAT_LLM_MODEL` | tidak | Nama model LLM (default `gpt-4o-mini`). |
| `CHAT_RATE_LIMIT_MAX` | tidak | Batas pesan chatbot per menit per IP (default `30`). |

`POSTGRES_URL` di Vercel umumnya terisi otomatis bila memakai integrasi Supabase–Vercel. Jangan pernah meng-commit file `.env` (sudah ada di `.gitignore`).

---

## 7. Testing

```bash
# Unit test validasi, keamanan token/rate limit, chatbot, dan smoke test OpenAPI/Swagger
npm test
# → 33 test, tanpa database.

# Integration test end-to-end dengan PostgreSQL nyata
# Butuh env DB_HOST/DB_PORT/DB_USER/DB_PASSWORD (atau file .env lokal).
npm run test:db
```

`npm run test:db` membuat database sementara `jejaksehat_test_<pid>_<timestamp>`, menguji seluruh alur (auth/JWT/refresh/logout, RBAC, CRUD 5 entitas + pencarian, isolasi data antar pasien, chatbot dengan data nyata, riwayat chat, cascade delete, error handling), lalu **menghapus** database tersebut. Database utama tidak disentuh. (Role database butuh izin `CREATE DATABASE`, umumnya user `postgres` lokal.)

Hasil terakhir di lingkungan pengembangan: **33 unit/smoke test lulus**, **8 skenario integration test lulus**, `schema.sql` + seeder tervalidasi pada PostgreSQL 18.

Untuk membangun ulang `docs/openapi.json` setelah mengubah `scripts/build-openapi.js`:

```bash
npm run docs:build
```

`tests/swagger.test.js` akan gagal bila ada endpoint Express yang belum/tidak sesuai dengan OpenAPI, `$ref` tidak valid, atau endpoint sensitif tidak terproteksi.

---

## 8. Cara Memakai API

Base URL lokal: `http://localhost:3000/api` (di Vercel: `https://<domain>/api`). Semua body & respons berformat JSON. Endpoint terproteksi memerlukan header `Authorization: Bearer <access_token>`.

Dokumentasi interaktif lengkap: `/api-docs` (klik **Authorize**, tempel `access_token` tanpa awalan `Bearer `). Panduan contoh request/response lengkap: **[docs/API.md](docs/API.md)**.

### Ringkasan Endpoint (30 operasi)

| Method & Path | Akses | Keterangan |
| --- | --- | --- |
| `GET /api/health` | Publik | Health check layanan |
| `POST /api/auth/register` | Publik | Registrasi akun PASIEN |
| `POST /api/auth/login` | Publik | Login → access + refresh token |
| `POST /api/auth/refresh` | Publik (refresh token) | Access token baru |
| `POST /api/auth/logout` | Bearer | Cabut semua refresh token pengguna |
| `GET /api/auth/me` | Bearer | Profil pengguna login |
| `GET /api/anggota` · `POST /api/anggota` | PASIEN | Daftar (`?q=`) / tambah anggota keluarga |
| `PUT /api/anggota/:id` · `DELETE /api/anggota/:id` | PASIEN | Ubah / hapus anggota keluarga |
| `GET /api/riwayat` · `POST /api/riwayat` | PASIEN | Daftar (`?anggota_id=&kategori=&q=`) / tambah riwayat |
| `PUT /api/riwayat/:id` · `DELETE /api/riwayat/:id` | PASIEN | Ubah / hapus riwayat |
| `GET /api/kunjungan` · `POST /api/kunjungan` | PASIEN | Daftar (`?q=`) / tambah kunjungan |
| `PUT /api/kunjungan/:id` · `DELETE /api/kunjungan/:id` | PASIEN | Ubah / hapus kunjungan |
| `GET /api/dokumen` · `POST /api/dokumen` | PASIEN | Daftar (`?q=`) / tambah metadata dokumen |
| `PUT /api/dokumen/:id` · `DELETE /api/dokumen/:id` | PASIEN | Ubah / hapus dokumen |
| `GET /api/faskes` | Semua role | Daftar faskes (`?q=&jenis=`) |
| `POST /api/faskes` · `PUT /api/faskes/:id` · `DELETE /api/faskes/:id` | ADMIN | Tambah / ubah / hapus faskes |
| `POST /api/chat` | Publik / Bearer opsional | Kirim pesan ke JejakSehat Assistant |
| `GET /api/chat/suggestions` | Publik / Bearer opsional | Saran pertanyaan cepat |
| `GET /api/chat/history` · `DELETE /api/chat/history` | Bearer | Lihat (`?session_id=`) / hapus riwayat chat pengguna |

### Contoh Cepat (cURL)

```bash
# 1. Registrasi
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nama":"Budi Sehat","email":"budi@example.com","password":"Budi12345"}'

# 2. Login → salin access_token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@example.com","password":"Budi12345"}'

# 3. Tambah anggota keluarga (role PASIEN)
curl -X POST http://localhost:3000/api/anggota \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"nama_lengkap":"Siti Sehat","hubungan":"ANAK","tanggal_lahir":"2015-05-12","jenis_kelamin":"P","tinggi_cm":128,"berat_kg":27.5}'

# 4. Cari faskes di Bandung
curl "http://localhost:3000/api/faskes?q=Bandung" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

# 5. Chatbot (publik; tambahkan Bearer token PASIEN untuk jawaban data personal)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Tips meredakan demam","session_id":"sesi-contoh-001"}'

curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN_PASIEN>" \
  -d '{"message":"Ringkasan data saya","session_id":"sesi-contoh-001"}'
```

### Format Respons Error

```json
{ "message": "Pesan error yang jelas" }
```

| Status | Contoh Kasus |
| --- | --- |
| `400` | Format JSON request body rusak |
| `401` | Token tidak ada / tidak valid / kedaluwarsa, refresh token dicabut, email/password salah |
| `403` | Role tidak sesuai (`Akses Admin diperlukan`, `Akses data medis hanya untuk pasien`) |
| `404` | Data tidak ditemukan / bukan milik pengguna, endpoint tidak dikenal |
| `409` | Email sudah terdaftar, faskes duplikat, faskes masih dipakai kunjungan |
| `422` | Validasi input gagal (pesan spesifik per field, sama seperti backend asli) |
| `429` | Terlalu banyak pesan chatbot dalam satu menit |
| `500` | Kesalahan server / inisialisasi database gagal |
| `503` | Database belum siap pada endpoint riwayat chat |

Contoh pesan validasi penting: `Nama minimal 3 karakter, email valid, dan password minimal 8 karakter` · `Email atau password salah` · `Anggota, faskes, tanggal, dan keluhan/diagnosis wajib diisi` · `Dokumen harus JPG/PNG dan maksimal 5 MB` · `Faskes dengan nama dan kota tersebut sudah terdaftar` · `Faskes masih digunakan oleh kunjungan`.

### Alur Token

1. Login → `access_token` (15 menit) + `refresh_token` (7 hari; hash SHA-256 disimpan di `refresh_tokens`).
2. Panggil endpoint terproteksi dengan `Authorization: Bearer <access_token>`.
3. Bila `401`, panggil `POST /api/auth/refresh` dengan `{ "refresh_token": "..." }` → dapat `access_token` baru.
4. Logout → semua refresh token pengguna dicabut (`revoked = true`).

---

## 9. Deploy ke Vercel + Supabase (Ringkas)

Panduan langkah demi langkah: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**. Ringkasnya:

1. **Supabase**: buat project PostgreSQL → SQL Editor → jalankan isi `schema.sql` → salin connection string (`POSTGRES_URL`, gunakan connection pooler port `6543` atau direct `5432`).
2. **GitHub**: push repo (minimal 25 commit bertahap sesuai progress mingguan).
3. **Vercel**: Import Git Repository → Framework Preset *Other* → tambahkan env:
   - `POSTGRES_URL` = connection string Supabase
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` = string acak panjang
   - (opsional) `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CHAT_LLM_API_URL`, `CHAT_LLM_API_KEY`, `CHAT_LLM_MODEL`, `CHAT_RATE_LIMIT_MAX`
4. Deploy (`vercel --prod` atau tombol Deploy di dashboard).
5. Buat akun admin di database cloud: jalankan `npm run seed:admin` dengan env production mengarah ke `POSTGRES_URL`, atau daftar akun biasa lalu ubah `role` lewat SQL Editor Supabase.
6. Verifikasi: `/api/health`, `/api-docs`, `/chat`, `/api/chat`.

`index.js` mengekspor `app` (`module.exports = app`) dan hanya memanggil `app.listen` bila dijalankan langsung di lokal, sehingga sesuai untuk Vercel Serverless Functions.

---

## 10. Progress Mingguan

Setiap progress mingguan dicatat di README dan di-commit terpisah (total 35+ commit bertahap, bukan satu push sekaligus).

### Minggu 1 — Fondasi Backend & CRUD Inti (17 commit)

Fokus: menyiapkan proyek, merancang database, membangun autentikasi/otorisasi, CRUD 5 entitas utama, dan routing API.

| Fokus | Realisasi | Commit |
| --- | --- | --- |
| Setup proyek & konfigurasi | `package.json`, `.gitignore`, `.env.example`, `vercel.json`, `.sequelizerc`, `config/config.js` (DB lokal & production `POSTGRES_URL` + SSL) | `fba39cf`, `27c69ef` |
| Skema & model database | `schema.sql` (8 tabel berelasi), 8 model Sequelize beserta asosiasi/kardinalitas, `config/db.js` (koneksi & sinkronisasi) | `d0cfa8d` → `96f7fe4` |
| Autentikasi & keamanan | `utils/validation.js`, `utils/token.js` (access 15 menit, refresh 7 hari, hash SHA-256), `utils/asyncRoute.js`, middleware `authMiddleware`, `optionalAuth`, `roleMiddleware` (PASIEN/ADMIN), `authController` (register, login, refresh, logout, me) | `042eecd`, `09269f2`, `1af360b` |
| CRUD & pencarian 5 entitas | `anggotaController`, `riwayatController`, `kunjunganController`, `dokumenController`, `faskesController` (CRUDS + filter + isolasi kepemilikan data) | `f645cc4`, `ccdb08a`, `2f8e685`, `082a63b`, `5236dc2` |
| Routing API & error handling | `routes/api.js` (`/api/auth`, `/api/anggota`, `/api/riwayat`, `/api/kunjungan`, `/api/dokumen`, `/api/faskes`), validasi input, status HTTP, error handler terpusat | `084f5ef` |

Rentang commit Minggu 1: `fba39cf` → `084f5ef`.

### Minggu 2 — Swagger, Testing, Chatbot, Deploy & Penyempurnaan (18 commit)

Fokus: dokumentasi OpenAPI, fitur bonus chatbot + UI, seeder, pengujian, deploy online, dan penyempurnaan tampilan.

| Fokus | Realisasi | Commit |
| --- | --- | --- |
| Dokumentasi Swagger/OpenAPI | `scripts/build-openapi.js`, `docs/openapi.json` (30 operasi, 26 schema, Bearer Auth), `docs/swagger.js` → `/api-docs` & `/openapi.json` | `47c9b78`, `d1a0f1b` |
| Chatbot JejakSehat Assistant | `services/chatEngine.js`, `llmService.js`, `chatService.js`, `controller/chatController.js`, `routes/chat.js`, `middleware/chatRateLimit.js` | `14b0e49` → `a9f69a8` |
| UI Chatbot `/chat` | `public/chat.html`, `chat.css`, `chat.js` (login/logout, saran pertanyaan, riwayat, bersihkan riwayat) | `5b76f0c`, `d6026bf` |
| Entry point, seeder & data demo | `index.js` (lokal + export app untuk Vercel), `seeders/adminSeeder.js`, `seeders/demoSeeder.js` | `5d2ccc9`, `b00b34e` |
| Testing | Unit/smoke test validasi, keamanan, chatbot, Swagger (33 test) + integration test PostgreSQL (8 skenario) | `dae33f0`, `a43e034` |
| Dokumentasi & deploy | `README.md` + `docs/` (API, chatbot, deployment, ERD, use case), deploy Supabase + Vercel production, perbaikan inisialisasi Vercel, URL repo & deploy | `1f58d73`, `4b359ad`, `edd6bc6` |
| Penyempurnaan UI chatbot | 3 iterasi desain editorial kertas & tinta → satu kolom lebih bersih | `81540c2`, `b18f9c4`, `6fb6c25` |

Rentang commit Minggu 2: `47c9b78` → `6fb6c25`. Total 35 commit fitur/docs + commit update progress README (≥25 commit terpenuhi).

---

## 11. Keamanan & Catatan

- Password tidak pernah dikembalikan di response; hash bcrypt (cost 10) tidak pernah keluar dari server.
- Access token hanya memuat `{ id, role }`; refresh token hanya `{ id }` + hash di database.
- Query memakai ORM Sequelize (parameterized) — aman dari SQL injection; input pencarian di-escape.
- Setiap query data medis dibatasi `user_id = req.user.id` sehingga pasien tidak dapat mengakses data pasien lain.
- Endpoint ADMIN memakai `adminOnly` di level route; UI Swagger menandai keamanan tiap endpoint.
- Error tak terduga hanya mengembalikan `Terjadi kesalahan server`; detail dicatat di log server.
- `.env` tidak di-commit; `.env.example` hanya berisi placeholder `ganti_...`.
- Rate limit chatbot in-memory per instance serverless (bukan penyimpanan global) — cukup untuk demo; untuk skala besar gunakan Redis/Upstash.
- Dokumen medis hanya menyimpan **metadata**; berkas gambar disimpan di perangkat Android (sesuai backend asli; fitur upload Multer tidak diwajibkan).
- Server tetap membuat tabel via `sequelize.sync()` bila `schema.sql` belum dijalankan, namun untuk production disarankan menjalankan `schema.sql` terlebih dahulu.

---

## 12. Lisensi

ISC — dibuat untuk keperluan akademik Final Project mata kuliah Pengembangan Web Service.
