# Panduan Pemakaian API JejakSehat

- **Base URL lokal:** `http://localhost:3000/api`
- **Base URL production:** `https://<domain-vercel>/api`
- **Format:** JSON (`Content-Type: application/json`) untuk semua request ber-body dan semua respons.
- **Auth:** `Authorization: Bearer <access_token>` pada endpoint terproteksi.
- **Dokumentasi interaktif:** `GET /api-docs` (Swagger UI). **Spesifikasi:** `GET /openapi.json` (OpenAPI 3.0.3).

> Di Swagger UI: jalankan `POST /auth/login`, salin `access_token`, klik **Authorize**, tempel token **tanpa** awalan `Bearer `, lalu klik **Authorize** lagi.

## Ringkasan Akses

| Grup | Endpoint | Akses |
| --- | --- | --- |
| Health | `GET /health` | Publik |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh` | Publik |
| Auth | `POST /auth/logout`, `GET /auth/me` | Bearer (semua role) |
| Anggota | `GET/POST /anggota`, `PUT/DELETE /anggota/:id` | Bearer + `PASIEN` |
| Riwayat | `GET/POST /riwayat`, `PUT/DELETE /riwayat/:id` | Bearer + `PASIEN` |
| Kunjungan | `GET/POST /kunjungan`, `PUT/DELETE /kunjungan/:id` | Bearer + `PASIEN` |
| Dokumen | `GET/POST /dokumen`, `PUT/DELETE /dokumen/:id` | Bearer + `PASIEN` |
| Faskes | `GET /faskes` | Bearer (semua role) |
| Faskes | `POST /faskes`, `PUT/DELETE /faskes/:id` | Bearer + `ADMIN` |
| Chatbot | `POST /chat`, `GET /chat/suggestions` | Publik (Bearer opsional) |
| Chatbot | `GET/DELETE /chat/history` | Bearer (semua role) |

Format error: `{ "message": "..." }`.

Pesan error umum:
- `401` `Authorization Bearer token wajib diisi` — header tidak ada / skema bukan Bearer.
- `401` `Access token tidak valid atau kedaluwarsa` — token rusak/kedaluwarsa.
- `403` `Akses Admin diperlukan` — butuh role ADMIN.
- `403` `Akses data medis hanya untuk pasien` — butuh role PASIEN.
- `400` `Format JSON tidak valid` — body JSON rusak.
- `404` `Endpoint tidak ditemukan` — route tidak terdaftar.
- `500` `Terjadi kesalahan server` — error tak terduga.
- `500` `Database initialization failed.` — koneksi database gagal.

---

## 1. Health

### `GET /api/health`
```json
{ "service": "JejakSehat API", "status": "ok" }
```

### `GET /`
```json
{
  "service": "JejakSehat API",
  "status": "ok",
  "message": "Backend aktif",
  "health": "/api/health",
  "docs": "/api-docs",
  "chatbot": "/chat"
}
```

---

## 2. Autentikasi

### `POST /api/auth/register`
Body:

| Field | Tipe | Aturan |
| --- | --- | --- |
| `nama` | string | minimal 3 karakter (di-trim) |
| `email` | string | format email valid, dinormalisasi lowercase, unik |
| `password` | string | minimal 8 karakter, di-hash bcrypt |

Request:
```json
{ "nama": "Budi Sehat", "email": "budi@example.com", "password": "Budi12345" }
```
Respons `201`:
```json
{ "id": 1, "nama": "Budi Sehat", "email": "budi@example.com", "role": "PASIEN" }
```
Error: `422` `Nama minimal 3 karakter, email valid, dan password minimal 8 karakter` · `409` `Email sudah terdaftar`.

### `POST /api/auth/login`
Request: `{ "email": "budi@example.com", "password": "Budi12345" }`

Respons `200`:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "nama": "Budi Sehat", "email": "budi@example.com", "role": "PASIEN" }
}
```
- `access_token` berlaku **15 menit**, payload `{ id, role }`.
- `refresh_token` berlaku **7 hari**, payload `{ id }`, disimpan sebagai hash SHA-256 di tabel `refresh_tokens`.
- Error: `422` `Format email tidak valid` / `Password minimal 8 karakter` · `401` `Email atau password salah`.

### `POST /api/auth/refresh`
Request: `{ "refresh_token": "<refresh_token>" }` → `200` `{ "access_token": "..." }`

Error `401`: `Refresh token wajib diisi` · `Refresh token kedaluwarsa atau tidak valid` · `Refresh token tidak valid` (token sudah dicabut/logout atau kedaluwarsa di database).

### `POST /api/auth/logout` (Bearer)
Mencabut **semua** refresh token milik pengguna → `200` `{ "message": "Logout berhasil" }`.

### `GET /api/auth/me` (Bearer)
→ `200` `{ "id": 1, "nama": "Budi Sehat", "email": "budi@example.com", "role": "PASIEN" }`

---

## 3. Anggota Keluarga (role PASIEN)

| Endpoint | Keterangan |
| --- | --- |
| `GET /api/anggota?q=nama` | Daftar anggota milik pengguna; `q` mencari `nama_lengkap` case-insensitive |
| `POST /api/anggota` | Tambah anggota |
| `PUT /api/anggota/:id` | Ubah anggota (kirim data lengkap) |
| `DELETE /api/anggota/:id` | Hapus anggota (riwayat & kunjungan terkait ikut terhapus) → `204` |

Body `POST`/`PUT`:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `nama_lengkap` | ya | minimal 2 karakter |
| `hubungan` | ya | bebas, mis. `DIRI_SENDIRI`, `PASANGAN`, `ANAK`, `ORANG_TUA`, `SAUDARA`, `LAINNYA` |
| `tanggal_lahir` | tidak | `YYYY-MM-DD`, tidak boleh masa depan |
| `jenis_kelamin` | tidak | `L` atau `P` |
| `golongan_darah` | tidak | string |
| `tinggi_cm` | tidak | bilangan bulat 30–250 |
| `berat_kg` | tidak | angka 1–300 (dikembalikan sebagai number) |
| `catatan` | tidak | string |

Respons `POST 201`:
```json
{
  "id": 1,
  "nama_lengkap": "Siti Sehat",
  "hubungan": "ANAK",
  "tanggal_lahir": "2015-05-12",
  "jenis_kelamin": "P",
  "golongan_darah": "O",
  "tinggi_cm": 128,
  "berat_kg": 27.5,
  "catatan": "Alergi debu rumah"
}
```
`GET 200` mengembalikan array objek lengkap (termasuk `user_id`, `created_at`, `updated_at`). `PUT 200` → `{ "message": "Anggota diperbarui" }`.

Pesan validasi `422`: `Nama dan hubungan wajib diisi` · `Tanggal lahir tidak boleh di masa depan` · `Tinggi harus 30 sampai 250 cm` · `Berat harus 1 sampai 300 kg` · `Jenis kelamin harus L atau P`. Tidak ditemukan/bukan milik pengguna → `404` `Anggota tidak ditemukan`.

---

## 4. Riwayat Kesehatan (role PASIEN)

| Endpoint | Keterangan |
| --- | --- |
| `GET /api/riwayat` | Filter `?anggota_id=`, `?kategori=PENYAKIT\|ALERGI`, `?q=` (nama) |
| `POST /api/riwayat` | Tambah riwayat |
| `PUT /api/riwayat/:id` | Ubah riwayat (kirim `kategori` & `nama` baru + field lain) |
| `DELETE /api/riwayat/:id` | Hapus riwayat → `204` |

Body `POST`:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `anggota_id` | ya | harus anggota milik pengguna (404 bila bukan) |
| `kategori` | ya | `PENYAKIT` atau `ALERGI` |
| `nama` | ya | string (minimal 1 karakter setelah trim) |
| `tanggal_mulai` | tidak | `YYYY-MM-DD`, tidak boleh masa depan |
| `status` | tidak | `AKTIF` (default), `TERKENDALI`, `SEMBUH` |
| `tingkat_keparahan` | wajib bila `ALERGI` | string, mis. `RINGAN`, `SEDANG`, `BERAT` |
| `gejala_reaksi` | tidak | string |
| `catatan` | tidak | string |

Body `PUT` tidak menerima `anggota_id` (riwayat tetap milik anggota yang sama).

Respons `POST 201`:
```json
{
  "id": 1,
  "anggota_id": 1,
  "kategori": "ALERGI",
  "nama": "Debu rumah",
  "tanggal_mulai": "2022-03-01",
  "status": "AKTIF",
  "tingkat_keparahan": "RINGAN",
  "gejala_reaksi": "Bersin dan mata gatal",
  "catatan": "Gunakan masker"
}
```
Respons `GET 200` (array):
```json
[
  {
    "id": 1,
    "anggota_id": 1,
    "anggota_nama": "Siti Sehat",
    "kategori": "ALERGI",
    "nama": "Debu rumah",
    "tanggal_mulai": "2022-03-01",
    "status": "AKTIF",
    "tingkat_keparahan": "RINGAN",
    "gejala_reaksi": "Bersin dan mata gatal",
    "catatan": "Gunakan masker"
  }
]
```
`PUT 200` → `{ "message": "Riwayat diperbarui" }`.

Pesan `422`: `Anggota, kategori, dan nama wajib diisi` (POST) · `Kategori dan nama wajib diisi` (PUT) · `Kategori harus PENYAKIT atau ALERGI` · `Tanggal mulai tidak boleh di masa depan` · `Status riwayat tidak valid` · `Tingkat keparahan wajib untuk alergi` · `Parameter anggota_id tidak valid` (query). `404`: `Anggota tidak ditemukan` / `Riwayat tidak ditemukan`.

---

## 5. Kunjungan (role PASIEN)

| Endpoint | Keterangan |
| --- | --- |
| `GET /api/kunjungan?q=` | Daftar kunjungan milik pengguna, urut `tanggal_kunjungan` terbaru lalu `id` terbaru. `q` mencari pada `diagnosis`, `nama_dokter`, dan nama faskes |
| `POST /api/kunjungan` | Tambah kunjungan |
| `PUT /api/kunjungan/:id` | Ubah kunjungan (tanpa `anggota_id`) |
| `DELETE /api/kunjungan/:id` | Hapus kunjungan (metadata dokumen terkait ikut terhapus) → `204` |

Body `POST`:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `anggota_id` | ya (POST) | harus anggota milik pengguna |
| `faskes_id` | ya | harus faskes terdaftar (404 `Faskes tidak ditemukan`) |
| `riwayat_id` | tidak | harus riwayat milik `anggota_id` tersebut (404 `Riwayat tidak ditemukan`) |
| `tanggal_kunjungan` | ya | `YYYY-MM-DD`, tidak boleh masa depan |
| `keluhan` / `diagnosis` | minimal salah satu | string tidak kosong |
| `nama_dokter` | tidak | string |
| `tindakan_terapi` | tidak | string |
| `catatan` | tidak | string |

Respons `POST 201` / elemen `GET`:
```json
{
  "id": 1,
  "anggota_id": 1,
  "faskes_id": 1,
  "riwayat_id": 1,
  "tanggal_kunjungan": "2026-01-12",
  "nama_dokter": "dr. Ani Lestari",
  "keluhan": "Bersin dan hidung tersumbat sejak 2 hari",
  "diagnosis": "Rinitis alergi ringan",
  "tindakan_terapi": "Antihistamin 1x sehari",
  "catatan": "Kontrol bila tidak membaik",
  "faskes_nama": "Puskesmas Dago",
  "faskes_alamat": "Jl. Ir. H. Juanda No. 10"
}
```
`PUT 200` → `{ "message": "Kunjungan diperbarui" }`.

Pesan `422`: `Anggota, faskes, tanggal, dan keluhan/diagnosis wajib diisi` (POST) · `Faskes, tanggal, dan keluhan/diagnosis wajib diisi` (PUT) · `Tanggal kunjungan tidak boleh di masa depan`. `404`: `Anggota tidak ditemukan` · `Faskes tidak ditemukan` · `Riwayat tidak ditemukan` · `Kunjungan tidak ditemukan`.

---

## 6. Dokumen Medis (role PASIEN)

Backend hanya menyimpan **metadata** dokumen; berkas gambar disimpan di perangkat Android.

| Endpoint | Keterangan |
| --- | --- |
| `GET /api/dokumen?q=` | Daftar metadata dokumen milik pengguna; `q` mencari `judul` |
| `POST /api/dokumen` | Tambah metadata dokumen |
| `PUT /api/dokumen/:id` | Ubah `judul`, `jenis`, `tanggal_dokumen`, `catatan` |
| `DELETE /api/dokumen/:id` | Hapus metadata dokumen → `204` |

Body `POST`:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `kunjungan_id` | ya | harus kunjungan milik pengguna (404 `Kunjungan tidak ditemukan`) |
| `judul` | ya | string |
| `jenis` | ya | string, mis. `HASIL_LAB`, `RESEP`, `RADIOLOGI`, `SURAT_DOKTER` |
| `nama_berkas` | ya | string nama file |
| `mime_type` | ya | hanya `image/jpeg` atau `image/png` |
| `ukuran_kb` | ya | bilangan bulat > 0 dan ≤ 5120 (5 MB) |
| `tanggal_dokumen` | tidak | `YYYY-MM-DD`, tidak boleh masa depan |
| `catatan` | tidak | string |

Respons `POST 201`:
```json
{
  "id": 1,
  "kunjungan_id": 1,
  "judul": "Hasil Laboratorium Darah",
  "jenis": "HASIL_LAB",
  "nama_berkas": "hasil_lab_siti_2026.jpg",
  "mime_type": "image/jpeg",
  "ukuran_kb": 860,
  "tanggal_dokumen": "2026-01-12",
  "catatan": "Hemoglobin normal"
}
```
`GET 200` → array objek di atas. `PUT 200` → `{ "message": "Dokumen diperbarui" }`.

Pesan `422`: `Metadata dokumen belum lengkap` · `Dokumen harus JPG/PNG dan maksimal 5 MB` · `Ukuran dokumen tidak valid` · `Tanggal dokumen tidak boleh di masa depan` · `Judul dan jenis dokumen wajib diisi` (PUT). `404`: `Kunjungan tidak ditemukan` / `Dokumen tidak ditemukan`.

---

## 7. Faskes

| Endpoint | Akses | Keterangan |
| --- | --- | --- |
| `GET /api/faskes?q=&jenis=` | Semua role (Bearer) | `q` mencari nama/kota, `jenis` menyaring jenis persis |
| `POST /api/faskes` | ADMIN | Tambah faskes |
| `PUT /api/faskes/:id` | ADMIN | Ubah faskes |
| `DELETE /api/faskes/:id` | ADMIN | Hapus faskes → `204`; `409` bila masih dipakai kunjungan |

Body `POST`/`PUT`:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `nama` | ya | string (di-trim) |
| `jenis` | ya | string, mis. `RUMAH_SAKIT`, `PUSKESMAS`, `KLINIK`, `LABORATORIUM`, `APOTEK` |
| `alamat` | tidak | string |
| `kota` | tidak | string |
| `telepon` | tidak | hanya angka, spasi, `+`, `-` |

Keunikan: `(nama, kota)` dibandingkan case-insensitive; duplikat → `409` `Faskes dengan nama dan kota tersebut sudah terdaftar`.

Respons `POST 201`:
```json
{
  "id": 1,
  "nama": "Puskesmas Dago",
  "jenis": "PUSKESMAS",
  "alamat": "Jl. Ir. H. Juanda No. 1",
  "kota": "Bandung",
  "telepon": "022-2501234"
}
```
`GET 200` → array faskes. `PUT 200` → `{ "message": "Faskes diperbarui" }`.
Error: `403` `Akses Admin diperlukan` · `422` `Nama dan jenis wajib diisi` / `Format telepon tidak valid` · `404` `Faskes tidak ditemukan` · `409` `Faskes masih digunakan oleh kunjungan`.

---

## 8. Chatbot (JejakSehat Assistant)

### `POST /api/chat`
Akses: publik; Bearer token **opsional** (token valid mengaktifkan jawaban data personal).

Body:

| Field | Wajib | Aturan |
| --- | --- | --- |
| `message` | ya | 1–500 karakter |
| `session_id` | tidak | 8–64 karakter `[A-Za-z0-9_-]`; jika kosong server membuat UUID |

Request:
```json
{ "message": "Tips meredakan demam?", "session_id": "sesi-contoh-001" }
```
Respons `200`:
```json
{
  "reply": "🌡️ **Demam**\n• Istirahat cukup dan perbanyak cairan...\n\nℹ️ Informasi ini bersifat edukasi, bukan diagnosis medis...",
  "intent": "health_demam",
  "suggestions": ["Tips flu dan batuk", "Cara mencatat riwayat kesehatan", "Cari faskes di Bandung"],
  "source": "rule",
  "session_id": "sesi-contoh-001",
  "created_at": "2026-12-26T08:00:00.000Z"
}
```
- `source`: `rule` (mesin aturan) atau `llm` (fallback LLM jika diaktifkan).
- Error: `422` `Pesan wajib diisi (1-500 karakter)` / `session_id tidak valid (8-64 karakter huruf, angka, - atau _)` · `429` `Terlalu banyak pesan. Coba lagi sebentar lagi.` (header `Retry-After`).

Contoh intent personal:
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN_PASIEN" \
  -d '{"message":"Ringkasan data saya","session_id":"sesi-contoh-001"}'
```
→ `intent: "personal_summary"`, balasan berisi jumlah anggota, riwayat, dan kunjungan terakhir milik pasien.

Tanpa token untuk pertanyaan personal → `intent: "login_required"`. Role `ADMIN` → `intent: "admin_restricted"`. Pencarian faskes (butuh login) → `intent: "faskes_search"` + daftar faskes dari database.

### `GET /api/chat/suggestions`
Bearer opsional. → `200`
```json
{ "suggestions": ["Apa itu JejakSehat?", "Tips meredakan demam", "Cara menambah anggota keluarga", "Ringkasan data saya", "Cari faskes di Bandung"] }
```
Jika mengirim Bearer token PASIEN, saran personal (`Ringkasan data saya`, `Riwayat alergi saya`, ...) akan disertakan.

### `GET /api/chat/history?session_id=`
Bearer wajib. Mengembalikan maksimal 100 pesan milik pengguna yang login, urut terlama → terbaru:
```json
{
  "messages": [
    {
      "id": 1,
      "session_id": "sesi-contoh-001",
      "role": "user",
      "message": "Ringkasan data saya",
      "intent": "personal_summary",
      "created_at": "2026-12-26T08:00:00.000Z"
    }
  ]
}
```
Error: `401` · `422` `session_id tidak valid` · `503` `Database belum siap`.

### `DELETE /api/chat/history?session_id=`
Bearer wajib. Menghapus seluruh riwayat chat pengguna, atau hanya sesi tertentu bila `session_id` diisi → `200` `{ "message": "Riwayat chat dihapus" }`.

Dokumentasi chatbot lengkap: [CHATBOT.md](CHATBOT.md).

---

## 9. Aset Non-API

| Path | Isi |
| --- | --- |
| `GET /api-docs` | Halaman Swagger UI |
| `GET /openapi.json` | Dokumen OpenAPI 3.0.3 |
| `GET /chat` (alias `/chat/`, `/chatbot`) | Halaman UI chatbot |
| `GET /chat.css`, `GET /chat.js` | Aset UI chatbot |
