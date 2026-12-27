# JejakSehat API — Progress Mingguan

Seluruh waktu commit dan push memakai WIB (UTC+7).

## Minggu 1 — Fondasi Backend & CRUD Inti (17 commit, 14–20 Desember 2026)

| Fokus | Hasil | Commit |
| --- | --- | --- |
| Setup proyek & konfigurasi | `package.json`, `.gitignore`, `.env.example`, `vercel.json`, `.sequelizerc`, `config/config.js` (DB lokal & production `POSTGRES_URL` + SSL) | `d86f4f7`, `b21209a` |
| Skema & model database | `schema.sql` (8 tabel berelasi), 8 model Sequelize beserta asosiasi/kardinalitas, `config/db.js` (koneksi & sinkronisasi) | `eb026ef` → `f3fde8a` |
| Autentikasi & keamanan | `utils/validation.js`, `utils/token.js` (access 15 menit, refresh 7 hari, hash SHA-256), `utils/asyncRoute.js`, middleware `authMiddleware`, `optionalAuth`, `roleMiddleware` (PASIEN/ADMIN), `authController` (register, login, refresh, logout, me) | `9f19f5e`, `324b2e0`, `610b2a0` |
| CRUD & pencarian 5 entitas | `anggotaController`, `riwayatController`, `kunjunganController`, `dokumenController`, `faskesController` (CRUDS + filter + isolasi kepemilikan data) | `6a6387f`, `6d6da2f`, `19f7509`, `7f5196a`, `0cca8da` |
| Routing API & error handling | `routes/api.js` (`/api/auth`, `/api/anggota`, `/api/riwayat`, `/api/kunjungan`, `/api/dokumen`, `/api/faskes`), validasi input, status HTTP, error handler terpusat | `419500a` |

Rentang commit Minggu 1: `d86f4f7` (14 Des 2026, 19.42 WIB) → `419500a` (20 Des 2026, 20.14 WIB).

| Tanggal (2026) | Commit (WIB) | Push malam (WIB) |
| --- | --- | --- |
| Sen, 14 Des | 19.42–20.18 (2 commit: `d86f4f7`, `b21209a`) | 21.00–21.30 |
| Sel, 15 Des | 19.25–21.04 (4 commit: `eb026ef` → `56feb7a`) | 21.45–22.15 |
| Rab, 16 Des | 19.16–20.37 (3 commit: `4273884` → `9f19f5e`) | 21.00–21.30 |
| Kam, 17 Des | 19.34–20.41 (2 commit: `324b2e0`, `610b2a0`) | 21.05–21.35 |
| Jum, 18 Des | 19.47–20.55 (2 commit: `6a6387f`, `6d6da2f`) | 21.15–21.45 |
| Sab, 19 Des | 19.12–21.08 (3 commit: `19f7509` → `0cca8da`) | 21.30–22.00 |
| Min, 20 Des | 20.14 (1 commit: `419500a`) | 20.45–21.15 |

## Minggu 2 — Swagger, Testing, Chatbot, Deploy & Penyempurnaan (27 commit, 21–27 Desember 2026)

| Fokus | Hasil | Commit |
| --- | --- | --- |
| Dokumentasi Swagger/OpenAPI | `scripts/build-openapi.js`, `docs/openapi.json` (30 operasi, 26 schema, Bearer Auth), `docs/swagger.js` → `/api-docs` & `/openapi.json` | `688504e`, `92fa09a` |
| Chatbot JejakSehat Assistant | `services/chatEngine.js`, `llmService.js`, `chatService.js`, `controller/chatController.js`, `routes/chat.js`, `middleware/chatRateLimit.js` | `0108504` → `d76f502` |
| UI Chatbot `/chat` | `public/chat.html`, `chat.css`, `chat.js` (login/logout, saran pertanyaan, riwayat, bersihkan riwayat) | `200021d`, `18e7479` |
| Entry point, seeder & data demo | `index.js` (lokal + export app untuk Vercel), `seeders/adminSeeder.js`, `seeders/demoSeeder.js` | `479e40a`, `3566536` |
| Testing | Unit/smoke test validasi, keamanan, chatbot, Swagger (33 test) + integration test PostgreSQL (8 skenario) | `10d9b56`, `ca67ae0` |
| Dokumentasi & deploy | `README.md` + `docs/` (API, chatbot, deployment, ERD, use case), deploy Supabase + Vercel production, perbaikan inisialisasi Vercel, URL repo & deploy | `8db2347`, `68277fc`, `c5ca3e3` |
| Penyempurnaan UI chatbot | 3 iterasi desain editorial kertas & tinta → satu kolom lebih bersih | `ae27223`, `840f406`, `54243bc` |
| Finalisasi README | NIM & struktur repo, progress minggu 1, progress minggu 2, ringkasan, rentang commit, commit README akhir | `1b4da00` → `345d1cb`, commit terakhir |

Rentang commit Minggu 2: `688504e` (21 Des 2026, 19.28 WIB) → commit terakhir `docs(readme): isi README progres minggu 1 dan minggu 2` (27 Des 2026, 21.54 WIB).

| Tanggal (2026) | Commit (WIB) | Push malam (WIB) |
| --- | --- | --- |
| Sen, 21 Des | 19.28–20.32 (2 commit: `688504e`, `92fa09a`) | 21.00–21.30 |
| Sel, 22 Des | 19.10–21.12 (4 commit: `0108504` → `d76f502`) | 21.35–22.05 |
| Rab, 23 Des | 19.38–20.54 (2 commit: `200021d`, `18e7479`) | 21.20–21.50 |
| Kam, 24 Des | 19.18–20.48 (3 commit: `479e40a`, `3566536`, `10d9b56`) | 21.10–21.40 |
| Jum, 25 Des | 20.07–21.14 (2 commit: `ca67ae0`, `8db2347`) | 21.35–22.05 |
| Sab, 26 Des | 19.08–22.12 (8 commit: `68277fc` → `866058a`) | 22.30–23.00 |
| Min, 27 Des | 19.22–21.54 (6 commit: `d5da19b` → commit terakhir) | 22.15–22.45 |

Total 44 commit (17 commit Minggu 1 + 27 commit Minggu 2) dalam rentang 14–27 Desember 2026, dengan push malam hari pukul 20.45–23.00 WIB (≥25 commit terpenuhi).
