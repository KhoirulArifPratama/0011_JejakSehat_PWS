# ERD & Use Case — JejakSehat API

> **Link Google Docs (isi sebelum pengumpulan):**
> - ERD: `GANTI_LINK_GOOGLE_DOCS_ERD`
> - Use Case: `GANTI_LINK_GOOGLE_DOCS_USE_CASE`
>
> Diagram di bawah memakai Mermaid sehingga dapat dirender di GitHub/VS Code, lalu disalin ke Google Docs bila diperlukan.

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS {
        serial id PK
        varchar nama "NOT NULL, max 100"
        varchar email "NOT NULL, UNIQUE, max 100"
        varchar password_hash "NOT NULL, bcrypt hash"
        varchar role "NOT NULL, PASIEN atau ADMIN"
        timestamptz created_at
    }

    REFRESH_TOKENS {
        serial id PK
        int user_id FK "NOT NULL, refs users.id"
        varchar token_hash "NOT NULL, SHA-256 refresh token"
        timestamptz expires_at "NOT NULL, 7 hari"
        boolean revoked "NOT NULL, default false"
    }

    ANGGOTA_KELUARGA {
        serial id PK
        int user_id FK "NOT NULL, refs users.id"
        varchar nama_lengkap "NOT NULL, max 100"
        varchar hubungan "NOT NULL, max 30"
        date tanggal_lahir "opsional, tidak boleh masa depan"
        varchar jenis_kelamin "L atau P, opsional"
        varchar golongan_darah "opsional, max 10"
        smallint tinggi_cm "30-250, opsional"
        numeric berat_kg "1-300, opsional"
        text catatan "opsional"
        timestamptz created_at
        timestamptz updated_at
    }

    FASKES {
        serial id PK
        varchar nama "NOT NULL, max 150"
        varchar jenis "NOT NULL, mis. RUMAH_SAKIT, PUSKESMAS, KLINIK"
        varchar alamat "opsional, max 255"
        varchar kota "opsional, max 80"
        varchar telepon "opsional, angka spasi plus strip"
    }

    RIWAYAT_KESEHATAN {
        serial id PK
        int anggota_id FK "NOT NULL, refs anggota_keluarga.id"
        varchar kategori "NOT NULL, PENYAKIT atau ALERGI"
        varchar nama "NOT NULL, max 100"
        date tanggal_mulai "opsional, tidak boleh masa depan"
        varchar status "AKTIF, TERKENDALI, SEMBUH"
        varchar tingkat_keparahan "wajib untuk ALERGI"
        text gejala_reaksi "opsional"
        text catatan "opsional"
    }

    KUNJUNGAN {
        serial id PK
        int anggota_id FK "NOT NULL, refs anggota_keluarga.id"
        int faskes_id FK "NOT NULL, refs faskes.id"
        int riwayat_id FK "opsional, refs riwayat_kesehatan.id"
        date tanggal_kunjungan "NOT NULL, tidak boleh masa depan"
        varchar nama_dokter "opsional, max 100"
        text keluhan "opsional (minimal salah satu keluhan/diagnosis)"
        text diagnosis "opsional"
        text tindakan_terapi "opsional"
        text catatan "opsional"
    }

    DOKUMEN_MEDIS {
        serial id PK
        int kunjungan_id FK "NOT NULL, refs kunjungan.id"
        varchar judul "NOT NULL, max 150"
        varchar jenis "NOT NULL, mis. HASIL_LAB, RESEP"
        varchar nama_berkas "NOT NULL, max 255"
        varchar mime_type "image/jpeg atau image/png"
        integer ukuran_kb "1-5120 KB"
        date tanggal_dokumen "opsional, tidak boleh masa depan"
        text catatan "opsional"
    }

    CHAT_MESSAGES {
        serial id PK
        int user_id FK "NULL untuk tamu, refs users.id"
        varchar session_id "NOT NULL, 8-64 karakter"
        varchar role "user atau assistant"
        text message "NOT NULL"
        varchar intent "opsional, hasil deteksi intent"
        timestamptz created_at
    }

    USERS ||--o{ REFRESH_TOKENS : "memiliki"
    USERS ||--o{ ANGGOTA_KELUARGA : "mendaftarkan"
    USERS ||--o{ CHAT_MESSAGES : "mengirim (opsional)"
    ANGGOTA_KELUARGA ||--o{ RIWAYAT_KESEHATAN : "memiliki"
    ANGGOTA_KELUARGA ||--o{ KUNJUNGAN : "melakukan"
    FASKES ||--o{ KUNJUNGAN : "dikunjungi"
    RIWAYAT_KESEHATAN |o--o{ KUNJUNGAN : "terkait (opsional)"
    KUNJUNGAN ||--o{ DOKUMEN_MEDIS : "memiliki"
```

### Aturan Relasi & Integritas

| Relasi | Kardinalitas | Aksi saat induk dihapus |
| --- | --- | --- |
| `users` → `refresh_tokens` | 1 : N | `ON DELETE CASCADE` |
| `users` → `anggota_keluarga` | 1 : N | `ON DELETE CASCADE` |
| `users` → `chat_messages` | 1 : N (opsional) | `ON DELETE SET NULL` |
| `anggota_keluarga` → `riwayat_kesehatan` | 1 : N | `ON DELETE CASCADE` |
| `anggota_keluarga` → `kunjungan` | 1 : N | `ON DELETE CASCADE` |
| `faskes` → `kunjungan` | 1 : N | `ON DELETE RESTRICT` (ditolak 409 bila masih dipakai) |
| `riwayat_kesehatan` → `kunjungan` | 1 : N (opsional) | `ON DELETE SET NULL` |
| `kunjungan` → `dokumen_medis` | 1 : N | `ON DELETE CASCADE` |

**Aturan bisnis utama**
- Satu anggota keluarga hanya dapat memiliki riwayat dan kunjungan pada dirinya sendiri; kunjungan hanya boleh mereferensikan `riwayat_id` milik `anggota_id` yang sama.
- Semua data medis dibatasi pada pemilik (`anggota_keluarga.user_id = req.user.id`) dan hanya dapat diakses role `PASIEN`.
- `faskes` memiliki keunikan `(nama, kota)` yang dicek case-insensitive oleh aplikasi (409 bila duplikat).
- Dokumen medis hanya menyimpan metadata; gambar disimpan di perangkat Android.
- `chat_messages.user_id` bernilai `NULL` untuk tamu, sehingga riwayat tamu tidak dapat dibaca lewat endpoint riwayat milik pengguna.

Skema SQL lengkap: [`../schema.sql`](../schema.sql). Implementasi model: [`../models/`](../models).

---

## 2. Use Case Diagram

```mermaid
flowchart LR
    Tamu(["👤 Tamu (belum login)"])
    Pasien(["🧑 Pasien (PASIEN)"])
    Admin(["🛡️ Admin (ADMIN)"])
    Assistant(["🤖 JejakSehat Assistant"])

    subgraph SYS["JejakSehat API"]
        UC01["Registrasi akun"]
        UC02["Login & memperoleh token"]
        UC03["Refresh / logout"]
        UC04["Melihat profil (me)"]
        UC05["Melihat dokumentasi Swagger"]
        UC10["Kelola anggota keluarga"]
        UC11["Kelola riwayat kesehatan"]
        UC12["Kelola kunjungan"]
        UC13["Kelola dokumen medis"]
        UC14["Melihat & mencari faskes"]
        UC20["Tambah / ubah / hapus faskes"]
        UC30["Bertanya ke chatbot (edukasi & panduan API)"]
        UC31["Chatbot merangkum data pribadi"]
        UC32["Chatbot mencari faskes"]
        UC33["Melihat & menghapus riwayat chat"]
    end

    Tamu --> UC01
    Tamu --> UC02
    Tamu --> UC05
    Tamu --> UC30

    Pasien --> UC02
    Pasien --> UC03
    Pasien --> UC04
    Pasien --> UC10
    Pasien --> UC11
    Pasien --> UC12
    Pasien --> UC13
    Pasien --> UC14
    Pasien --> UC30
    Pasien --> UC31
    Pasien --> UC32
    Pasien --> UC33

    Admin --> UC02
    Admin --> UC03
    Admin --> UC04
    Admin --> UC14
    Admin --> UC20

    UC31 -.-> Assistant
    UC32 -.-> Assistant
    UC30 -.-> Assistant
```

### Daftar Use Case

| Kode | Use Case | Aktor | Endpoint Terkait | Status |
| --- | --- | --- | --- | --- |
| UC-01 | Registrasi akun pasien | Tamu | `POST /api/auth/register` | Selesai |
| UC-02 | Login & memperoleh access/refresh token | Tamu, Pasien, Admin | `POST /api/auth/login` | Selesai |
| UC-03 | Refresh access token / logout (cabut refresh token) | Pasien, Admin | `POST /api/auth/refresh`, `POST /api/auth/logout` | Selesai |
| UC-04 | Melihat profil sendiri | Pasien, Admin | `GET /api/auth/me` | Selesai |
| UC-05 | Melihat dokumentasi API | Tamu, Pasien, Admin | `GET /api-docs`, `GET /openapi.json` | Selesai |
| UC-06 | Mengelola anggota keluarga (CRUD + cari) | Pasien | `/api/anggota` | Selesai |
| UC-07 | Mengelola riwayat penyakit & alergi (CRUD + filter) | Pasien | `/api/riwayat` | Selesai |
| UC-08 | Mengelola kunjungan faskes (CRUD + cari) | Pasien | `/api/kunjungan` | Selesai |
| UC-09 | Mengelola metadata dokumen medis (CRUD + cari) | Pasien | `/api/dokumen` | Selesai |
| UC-10 | Melihat & mencari faskes | Pasien, Admin | `GET /api/faskes` | Selesai |
| UC-11 | Menambah / mengubah / menghapus faskes | Admin | `POST/PUT/DELETE /api/faskes` | Selesai |
| UC-12 | Bertanya ke chatbot (edukasi kesehatan, panduan API, darurat) | Tamu, Pasien, Admin | `POST /api/chat`, `GET /api/chat/suggestions` | Selesai (bonus) |
| UC-13 | Chatbot merangkum data pribadi pasien | Pasien | `POST /api/chat` + Bearer token | Selesai (bonus) |
| UC-14 | Chatbot mencari faskes berdasarkan kota/nama | Pasien, Admin | `POST /api/chat` + Bearer token | Selesai (bonus) |
| UC-15 | Melihat & menghapus riwayat chat pengguna | Pasien, Admin | `GET/DELETE /api/chat/history` | Selesai (bonus) |
| UC-16 | Berinteraksi dengan tampilan UI chatbot | Tamu, Pasien, Admin | `GET /chat` | Selesai (bonus) |

### Skenario Utama (ringkas)

**UC-06 Mengelola anggota keluarga**
1. Pasien login dan mengirim request dengan `Authorization: Bearer <access_token>`.
2. Sistem memverifikasi token (401 bila gagal) dan role `PASIEN` (403 bila bukan).
3. Pasien mengirim data anggota → sistem memvalidasi (`nama_lengkap` ≥ 2, `hubungan` wajib, tanggal tidak masa depan, tinggi 30–250, berat 1–300, jenis kelamin `L`/`P`) → 422 bila gagal.
4. Data disimpan dengan `user_id` milik pasien → 201. Daftar/pencarian/ubah/hapus hanya menjangkau data milik pasien tersebut.

**UC-08 Mengelola kunjungan**
1. Pasien mengirim `anggota_id`, `faskes_id`, `tanggal_kunjungan`, dan minimal salah satu dari `keluhan`/`diagnosis`.
2. Sistem memastikan anggota milik pasien, faskes ada, tanggal valid, dan `riwayat_id` (bila ada) milik anggota yang sama → 404/422 bila gagal.
3. Kunjungan disimpan → 201 beserta `faskes_nama` dan `faskes_alamat`.
4. Menghapus kunjungan otomatis menghapus metadata dokumen terkait (cascade).

**UC-11 Mengelola faskes (Admin)**
1. Admin login memakai akun role `ADMIN`.
2. Admin menambah/mengubah faskes; sistem menolak duplikat `(nama, kota)` case-insensitive dengan 409.
3. Menghapus faskes yang masih direferensikan kunjungan ditolak 409 `Faskes masih digunakan oleh kunjungan`.
4. Pasien yang mencoba endpoint tulis mendapat 403 `Akses Admin diperlukan`.

**UC-13 Chatbot merangkum data pribadi**
1. Pasien mengirim `POST /api/chat` dengan Bearer token dan pesan seperti "Ringkasan data saya".
2. Sistem mendeteksi intent `personal_summary`; bila tanpa token → balasan `login_required`; bila role `ADMIN` → `admin_restricted`.
3. Sistem membaca jumlah anggota, riwayat penyakit/alergi, dan kunjungan terakhir milik pasien dari database lalu memformatnya menjadi balasan + saran pertanyaan.
4. Percakapan disimpan di `chat_messages` (best effort) agar dapat dilihat lewat `GET /api/chat/history`.
