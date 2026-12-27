# JejakSehat API — Final Project Pengembangan Web Service

Backend REST API untuk aplikasi kesehatan keluarga **JejakSehat**: **Node.js + Express**, **PostgreSQL + Sequelize**, autentikasi **JWT access + refresh token** dengan **bcrypt**, otorisasi role **PASIEN/ADMIN**, dokumentasi **Swagger/OpenAPI 3.0.3**, deploy **Vercel + Supabase**, serta bonus **JejakSehat Assistant** (chatbot + UI `/chat`).

## Identitas & Tautan Pengumpulan

| Item | Keterangan |
| --- | --- |
| Nama | Khoirul Arif Pratama |
| NIM | `20240140011` |
| Mata Kuliah | Pengembangan Web Service |
| Repo GitHub | https://github.com/KhoirulArifPratama/0011_JejakSehat_PWS (format `4NIMBelakang_NamaProject_PWS`) |
| Deploy Vercel | https://0011-jejak-sehat-pws.vercel.app |
| Swagger UI Online | https://0011-jejak-sehat-pws.vercel.app/api-docs |
| Spesifikasi OpenAPI | https://0011-jejak-sehat-pws.vercel.app/openapi.json |
| Chatbot Online (bonus) | https://0011-jejak-sehat-pws.vercel.app/chat |
| Health Check | https://0011-jejak-sehat-pws.vercel.app/api/health |
| ERD (Google Docs) | `GANTI_LINK_GOOGLE_DOCS_ERD` — cadangan Mermaid: [docs/ERD.md](docs/ERD.md) |
| Use Case (Google Docs) | `GANTI_LINK_GOOGLE_DOCS_USE_CASE` — cadangan: [docs/ERD.md](docs/ERD.md) |

> Lengkapi tautan Google Docs ERD & Use Case sebelum pengumpulan.

## Fitur

- **Autentikasi**: register, login, refresh token, logout, profil (`/api/auth/me`); access token 15 menit, refresh token 7 hari (hash SHA-256 di database, dapat dicabut), password bcrypt.
- **Otorisasi role**: `PASIEN` mengelola data medis miliknya sendiri; `ADMIN` mengelola faskes dan tidak dapat mengakses data medis pasien; daftar faskes dapat dilihat semua role.
- **CRUDS lengkap** (Create, Read, Update, Delete, Search `?q=`) pada 5 entitas: anggota keluarga, riwayat kesehatan, kunjungan, dokumen medis, faskes.
- **Database**: 8 tabel berelasi (`users`, `refresh_tokens`, `anggota_keluarga`, `riwayat_kesehatan`, `kunjungan`, `faskes`, `dokumen_medis`, `chat_messages`) — lihat [schema.sql](schema.sql) & [docs/ERD.md](docs/ERD.md).
- **Validasi & error handling**: validasi input, status HTTP sesuai kaidah (`400/401/403/404/409/422/429/500/503`), error handler terpusat, kredensial lewat environment variable (`.env` tidak di-commit).
- **Dokumentasi**: Swagger UI `/api-docs` untuk seluruh **30 operasi** endpoint (request/response schema + Bearer Auth).
- **Bonus chatbot**: JejakSehat Assistant rule-based (edukasi kesehatan, panduan API, data personal pasien, cari faskes), riwayat chat, rate limit, fallback LLM opsional, dan UI di `/chat` — detail [docs/CHATBOT.md](docs/CHATBOT.md).
- **Testing**: 33 unit/smoke test + 8 skenario integration test PostgreSQL.

## Teknologi & Struktur

Node.js ≥18 · Express 4 · PostgreSQL (Supabase) · Sequelize 6 · jsonwebtoken · bcryptjs · Swagger UI 5 · Vercel Serverless.

Pola **Model – Controller – Routes – Middleware – Service**:

```
config/  models/  middleware/  controller/  routes/  services/  utils/  docs/  scripts/  seeders/  public/  tests/
index.js  schema.sql  vercel.json  .env.example
```

## Progress Mingguan

| Minggu | Fokus | Hasil |
| --- | --- | --- |
| **Minggu 1** | Fondasi backend | Setup proyek & konfigurasi (`config/`, `.env.example`, `vercel.json`), `schema.sql` + 8 model Sequelize berelasi, autentikasi JWT + bcrypt + middleware role, CRUD & pencarian 5 entitas, routing `/api`, validasi & error handling. |
| **Minggu 2** | Swagger, chatbot, deploy | OpenAPI 3.0.3 + Swagger UI (30 operasi), chatbot + UI `/chat`, seeder admin & demo, 33 unit/smoke test + 8 integration test, deploy Supabase + Vercel production, penyempurnaan UI. |

Total **40 commit** (17 commit Minggu 1: `fba39cf`→`084f5ef`; 18 commit Minggu 2: `47c9b78`→`6fb6c25`; 5 commit update README) — ≥25 commit terpenuhi.

## Cara Menjalankan Lokal

```bash
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
# isi DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
psql -U postgres -d jejaksehat -f schema.sql   # atau biarkan sequelize.sync() membuat tabel
npm run seed:demo             # opsional: akun demo + 6 faskes + contoh data medis
npm start                     # http://localhost:3000
```

Env penting: `DB_*` (lokal), `POSTGRES_URL` (production + SSL), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (wajib, string acak panjang), opsional `ADMIN_*`, `CHAT_LLM_*`, `CHAT_RATE_LIMIT_MAX`. Langkah deploy lengkap: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Akun demo (`npm run seed:demo`): `budi@jejaksehat.local` / `Budi12345` (PASIEN), `admin@jejaksehat.local` / `Admin12345` (ADMIN). Jangan dipakai di production.

### Testing

```bash
npm test          # 33 unit/smoke test (tanpa database)
npm run test:db   # 8 skenario integration test dengan PostgreSQL nyata
```

## Penggunaan API

Base URL lokal `http://localhost:3000/api` (online: `https://0011-jejak-sehat-pws.vercel.app/api`). Body & response JSON. Endpoint terproteksi memakai header `Authorization: Bearer <access_token>` — di Swagger UI klik **Authorize**, lalu tempel access token.

| Grup | Endpoint | Akses |
| --- | --- | --- |
| Health | `GET /api/health` | Publik |
| Auth | `POST /api/auth/register`, `/login`, `/refresh`; `POST /logout`, `GET /me` | Publik / Bearer |
| Anggota | `GET`,`POST` `/api/anggota`; `PUT`,`DELETE` `/api/anggota/:id` (`?q=`) | PASIEN |
| Riwayat | `GET`,`POST` `/api/riwayat`; `PUT`,`DELETE` `/api/riwayat/:id` (`?anggota_id=&kategori=&q=`) | PASIEN |
| Kunjungan | `GET`,`POST` `/api/kunjungan`; `PUT`,`DELETE` `/api/kunjungan/:id` (`?q=`) | PASIEN |
| Dokumen | `GET`,`POST` `/api/dokumen`; `PUT`,`DELETE` `/api/dokumen/:id` (`?q=`) | PASIEN |
| Faskes | `GET /api/faskes` (`?q=&jenis=`) | Semua role |
| | `POST` `/api/faskes`; `PUT`,`DELETE` `/api/faskes/:id` | ADMIN |
| Chatbot | `POST /api/chat`, `GET /api/chat/suggestions`, `GET`/`DELETE /api/chat/history` | Publik / Bearer opsional / Bearer |

Contoh cepat:

```bash
# Login → salin access_token
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"budi@jejaksehat.local","password":"Budi12345"}'

# Tambah anggota keluarga
curl -X POST http://localhost:3000/api/anggota -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d '{"nama_lengkap":"Siti Sehat","hubungan":"ANAK","tanggal_lahir":"2015-05-12","jenis_kelamin":"P","tinggi_cm":128,"berat_kg":27.5}'

# Cari faskes
curl "http://localhost:3000/api/faskes?q=Bandung" -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Contoh request/response lengkap & format error: [docs/API.md](docs/API.md) · Swagger online: https://0011-jejak-sehat-pws.vercel.app/api-docs

## Deploy & Dokumentasi

- Deploy ringkas: Supabase (jalankan `schema.sql`) → isi env `POSTGRES_URL` + `JWT_*` di Vercel → deploy. Langkah lengkap: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Dokumen lain: [docs/API.md](docs/API.md) · [docs/CHATBOT.md](docs/CHATBOT.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/ERD.md](docs/ERD.md) (ERD + Use Case) · [docs/openapi.json](docs/openapi.json).
- Keamanan: password di-hash bcrypt; access token hanya `{ id, role }`; query memakai ORM Sequelize (aman SQL injection); data medis dibatasi `user_id` pemilik; `.env` tidak pernah di-commit.

## Lisensi

ISC — dibuat untuk keperluan akademik Final Project mata kuliah Pengembangan Web Service.
