# JejakSehat API — Progress Mingguan

## Minggu 1 — Fondasi Backend & CRUD Inti (17 commit)

| Fokus | Hasil | Commit |
| --- | --- | --- |
| Setup proyek & konfigurasi | `package.json`, `.gitignore`, `.env.example`, `vercel.json`, `.sequelizerc`, `config/config.js` (DB lokal & production `POSTGRES_URL` + SSL) | `fba39cf`, `27c69ef` |
| Skema & model database | `schema.sql` (8 tabel berelasi), 8 model Sequelize beserta asosiasi/kardinalitas, `config/db.js` (koneksi & sinkronisasi) | `d0cfa8d` → `96f7fe4` |
| Autentikasi & keamanan | `utils/validation.js`, `utils/token.js` (access 15 menit, refresh 7 hari, hash SHA-256), `utils/asyncRoute.js`, middleware `authMiddleware`, `optionalAuth`, `roleMiddleware` (PASIEN/ADMIN), `authController` (register, login, refresh, logout, me) | `042eecd`, `09269f2`, `1af360b` |
| CRUD & pencarian 5 entitas | `anggotaController`, `riwayatController`, `kunjunganController`, `dokumenController`, `faskesController` (CRUDS + filter + isolasi kepemilikan data) | `f645cc4`, `ccdb08a`, `2f8e685`, `082a63b`, `5236dc2` |
| Routing API & error handling | `routes/api.js` (`/api/auth`, `/api/anggota`, `/api/riwayat`, `/api/kunjungan`, `/api/dokumen`, `/api/faskes`), validasi input, status HTTP, error handler terpusat | `084f5ef` |

Rentang commit Minggu 1: `fba39cf` → `084f5ef`.

## Minggu 2 — Swagger, Testing, Chatbot, Deploy & Penyempurnaan (18 commit)

| Fokus | Hasil | Commit |
| --- | --- | --- |
| Dokumentasi Swagger/OpenAPI | `scripts/build-openapi.js`, `docs/openapi.json` (30 operasi, 26 schema, Bearer Auth), `docs/swagger.js` → `/api-docs` & `/openapi.json` | `47c9b78`, `d1a0f1b` |
| Chatbot JejakSehat Assistant | `services/chatEngine.js`, `llmService.js`, `chatService.js`, `controller/chatController.js`, `routes/chat.js`, `middleware/chatRateLimit.js` | `14b0e49` → `a9f69a8` |
| UI Chatbot `/chat` | `public/chat.html`, `chat.css`, `chat.js` (login/logout, saran pertanyaan, riwayat, bersihkan riwayat) | `5b76f0c`, `d6026bf` |
| Entry point, seeder & data demo | `index.js` (lokal + export app untuk Vercel), `seeders/adminSeeder.js`, `seeders/demoSeeder.js` | `5d2ccc9`, `b00b34e` |
| Testing | Unit/smoke test validasi, keamanan, chatbot, Swagger (33 test) + integration test PostgreSQL (8 skenario) | `dae33f0`, `a43e034` |
| Dokumentasi & deploy | `README.md` + `docs/` (API, chatbot, deployment, ERD, use case), deploy Supabase + Vercel production, perbaikan inisialisasi Vercel, URL repo & deploy | `1f58d73`, `4b359ad`, `edd6bc6` |
| Penyempurnaan UI chatbot | 3 iterasi desain editorial kertas & tinta → satu kolom lebih bersih | `81540c2`, `b18f9c4`, `6fb6c25` |

Rentang commit Minggu 2: `47c9b78` → `6fb6c25`.

Total 40 commit pengembangan + update README ini (≥25 commit terpenuhi).
