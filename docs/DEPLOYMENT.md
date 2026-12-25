# Panduan Deployment — Supabase (PostgreSQL) + Vercel

Panduan langkah demi langkah men-deploy JejakSehat API ke Vercel dengan database PostgreSQL Supabase.

**Arsitektur production**

```
Aplikasi Android / Swagger UI / Browser (/chat)
        │ HTTPS
        ▼
Vercel Serverless Function (index.js → Express app)
        │  Sequelize + pg (SSL) via POSTGRES_URL
        ▼
Supabase PostgreSQL (8 tabel)
```

---

## 1. Prasyarat

- Akun [GitHub](https://github.com), repo sudah berisi project ini (disarankan ≥ 25 commit bertahap).
- Akun [Supabase](https://supabase.com) (free tier cukup).
- Akun [Vercel](https://vercel.com).
- Node.js ≥ 18 & Vercel CLI (opsional): `npm install -g vercel`.
- Kredensial database asli **tidak boleh** masuk repo (`.env` sudah di-`.gitignore`).

---

## 2. Siapkan Database Supabase

1. Buka [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
   - Isi nama project (mis. `jejaksehat`), **Database Password** yang kuat (simpan!), dan region terdekat (mis. `Southeast Asia (Singapore)`).
   - Tunggu provisioning ±1–2 menit.
2. Buka **SQL Editor** → **New query** → tempel seluruh isi [`schema.sql`](../schema.sql) → **Run**.
   - Pastikan muncul *Success*. Di **Table Editor** akan terlihat 8 tabel: `users`, `refresh_tokens`, `anggota_keluarga`, `faskes`, `riwayat_kesehatan`, `kunjungan`, `dokumen_medis`, `chat_messages`.
   - Jika belum menjalankan `schema.sql`, `sequelize.sync()` di server akan mencoba membuat tabel saat request pertama, tetapi menjalankan `schema.sql` lebih dulu jauh lebih aman.
3. Ambil **connection string**: **Project Settings** → **Database** → **Connection string** → tab **URI**.
   - Untuk Vercel serverless disarankan memakai **Connection pooling** (Transaction pooler, port `6543`) atau **Session pooler** (port `5432`). Keduanya kompatibel dengan `pg`.
   - Contoh:
     ```text
     postgresql://postgres.<project-ref>:<PASSWORD>@aws-0-<region>.pooler.supabase.com:6543/postgres
     ```
   - Jika password mengandung karakter khusus (`@`, `#`, `:`, `/`, dll.), lakukan URL-encode (mis. `@` → `%40`).
   - Kode (`config/config.js` & `models/index.js`) memaksa SSL (`ssl: { require: true, rejectUnauthorized: false }`) dan menghapus parameter `sslmode` dari URL, sehingga `?sslmode=require` boleh ada atau tidak.
4. Opsional — jika memakai integrasi **Vercel Marketplace → Supabase** dari dashboard Vercel, variabel `POSTGRES_URL` (dan beberapa variabel lain) akan terisi otomatis.

> **Alternatif database cloud:** Neon, Vercel Postgres, Railway, atau Aiven PostgreSQL juga dapat dipakai selama menyediakan connection string PostgreSQL dan SSL; cukup isi `POSTGRES_URL`.

---

## 3. Push ke GitHub

Repo yang disarankan mengikuti format `4NIMBelakang_NamaProject_PWS`, misalnya `0011_JejakSehat_PWS`.

```bash
git init
git add .
git commit -m "..."        # lihat bagian 8: disarankan ≥25 commit bertahap
git branch -M main
git remote add origin https://github.com/<username>/<nama-repo>.git
git push -u origin main
```

Pastikan `git status` tidak memuat `.env`, `node_modules/`, atau kredensial apa pun. File `.env.example` hanya berisi placeholder `ganti_...`.

---

## 4. Deploy ke Vercel

### Opsi A — Dashboard (disarankan)

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → pilih repo.
2. **Configure Project**:
   - **Framework Preset**: `Other`
   - **Root Directory**: `./`
   - **Build Command**: kosongkan/default (tidak perlu build; cukup `npm install` otomatis)
   - **Output Directory**: default
   - **Install Command**: default (`npm install`)
   - **Node.js Version**: 18/20/22 (disarankan 20 atau 22)
3. Buka **Environment Variables** dan tambahkan untuk environment *Production* (boleh juga *Preview*):

| Key | Value | Wajib |
| --- | --- | --- |
| `POSTGRES_URL` | Connection string Supabase (langkah 2.3) | ✅ |
| `JWT_ACCESS_SECRET` | String acak panjang (≥ 32 karakter) | ✅ |
| `JWT_REFRESH_SECRET` | String acak panjang berbeda (≥ 32 karakter) | ✅ |
| `ADMIN_EMAIL` | Email admin untuk seeder (opsional di runtime) | — |
| `ADMIN_PASSWORD` | Password admin ≥ 8 karakter | — |
| `CHAT_LLM_API_URL` | mis. `https://api.openai.com/v1/chat/completions` | opsional |
| `CHAT_LLM_API_KEY` | API key provider LLM | opsional |
| `CHAT_LLM_MODEL` | mis. `gpt-4o-mini` | opsional |
| `CHAT_RATE_LIMIT_MAX` | default `30` | opsional |

   Generate secret yang aman:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Jalankan dua kali untuk dua secret berbeda. Nilai yang masih diawali `ganti_` **ditolak** server saat start (`JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET wajib diisi dengan secret yang aman`).

4. Klik **Deploy** dan tunggu ±1 menit. Catat URL production, mis. `https://jejaksehat-api.vercel.app`.

### Opsi B — Vercel CLI

```bash
npm install -g vercel
vercel login
vercel link                       # buat/tautkan project
vercel env add POSTGRES_URL production
vercel env add JWT_ACCESS_SECRET production
vercel env add JWT_REFRESH_SECRET production
vercel --prod
```

`vercel.json` sudah mengatur fungsi Node untuk `index.js` dan menyertakan aset `docs/` serta `public/`:

```json
{
  "version": 2,
  "builds": [
    { "src": "index.js", "use": "@vercel/node", "config": { "includeFiles": "{models,docs,public}/**" } }
  ],
  "routes": [{ "src": "/(.*)", "dest": "/index.js" }]
}
```

`index.js` mengekspor `app` (`module.exports = app`) dan hanya menjalankan `app.listen` bila dieksekusi langsung di lokal (`require.main === module && !process.env.VERCEL`), sehingga kompatibel dengan Vercel Serverless Functions.

---

## 5. Siapkan Akun Admin di Database Cloud

Registrasi publik hanya membuat role `PASIEN`. Untuk membuat `ADMIN`, pilih salah satu:

**Cara A — seeder dari komputer lokal (disarankan)**

PowerShell:
```powershell
$env:NODE_ENV = "production"
$env:POSTGRES_URL = "postgresql://postgres.<ref>:<PASSWORD>@...pooler.supabase.com:6543/postgres"
$env:ADMIN_EMAIL = "admin@jejaksehat.com"
$env:ADMIN_PASSWORD = "PasswordAdminKuat123"
npm run seed:admin
```
Bash/macOS/Linux:
```bash
NODE_ENV=production \
POSTGRES_URL="postgresql://..." \
ADMIN_EMAIL="admin@jejaksehat.com" \
ADMIN_PASSWORD="PasswordAdminKuat123" \
npm run seed:admin
```
Seeder memakai konfigurasi production (`POSTGRES_URL` + SSL), membuat/memperbarui akun dengan role `ADMIN` dan password ter-hash bcrypt. Untuk data demo di cloud (opsional): `NODE_ENV=production POSTGRES_URL="..." npm run seed:demo`.

**Cara B — lewat SQL Editor Supabase**

1. Daftar akun biasa lewat aplikasi/Swagger (`POST /api/auth/register`) dengan email admin.
2. Jalankan di SQL Editor:
   ```sql
   UPDATE users SET role = 'ADMIN' WHERE email = 'admin@jejaksehat.com';
   ```
3. Login ulang untuk memperoleh access token dengan role `ADMIN`.

---

## 6. Verifikasi Online

Ganti `<BASE>` dengan URL Vercel Anda, mis. `https://jejaksehat-api.vercel.app`.

```bash
# 1. Health check
curl -s <BASE>/api/health
# → {"service":"JejakSehat API","status":"ok"}

# 2. OpenAPI & Swagger UI
curl -s -o /dev/null -w "%{http_code}\n" <BASE>/api-docs            # 200
curl -s <BASE>/openapi.json | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const s=JSON.parse(d);console.log(s.openapi, Object.keys(s.paths).length, 'paths')})"

# 3. UI chatbot (200 + mengandung JejakSehat Assistant)
curl -s -o /dev/null -w "%{http_code}\n" <BASE>/chat                 # 200
curl -s <BASE>/chat | grep -c "JejakSehat Assistant"

# 4. Endpoint terproteksi tanpa token → 401
curl -s -o /dev/null -w "%{http_code}\n" <BASE>/api/anggota          # 401

# 5. Chatbot publik → 200 rule-based
curl -s -X POST <BASE>/api/chat -H "Content-Type: application/json" \
  -d '{"message":"Tips meredakan demam","session_id":"sesi-verifikasi-001"}'

# 6. Registrasi + login + ambil token (bash)
curl -s -X POST <BASE>/api/auth/register -H "Content-Type: application/json" \
  -d '{"nama":"Verifikasi User","email":"verifikasi@example.com","password":"Verif12345"}'
TOKEN=$(curl -s -X POST <BASE>/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"verifikasi@example.com","password":"Verif12345"}' | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).access_token))")

# 7. CRUD terproteksi
curl -s -X POST <BASE>/api/anggota -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"nama_lengkap":"Anggota Verifikasi","hubungan":"DIRI_SENDIRI"}'
curl -s <BASE>/api/anggota -H "Authorization: Bearer $TOKEN"

# 8. Chatbot personal (dengan token PASIEN)
curl -s -X POST <BASE>/api/chat -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Ringkasan data saya","session_id":"sesi-verifikasi-001"}'
```

Checklist akhir:
- [ ] `/api/health` → `200 {"status":"ok"}`
- [ ] `/api-docs` → Swagger UI tampil, tombol **Authorize** berfungsi
- [ ] `/chat` → UI chatbot tampil, login modal berfungsi, chips muncul, pesan terkirim
- [ ] `/api/anggota` tanpa token → `401`
- [ ] Register → login → CRUD anggota/riwayat/kunjungan/dokumen/faskes berjalan
- [ ] Login admin → `POST /api/faskes` berhasil; login pasien → `403 Akses Admin diperlukan`
- [ ] Chatbot publik & personal menjawab; riwayat chat tersimpan

---

## 7. Troubleshooting

| Gejala | Penyebab umum & solusi |
| --- | --- |
| Deploy/start gagal: `JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET wajib diisi dengan secret yang aman` | Env `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` belum diisi di Vercel, kosong, atau masih berawalan `ganti_`. Isi dengan string acak, lalu **Redeploy**. |
| `500 {"message":"Database initialization failed."}` | `POSTGRES_URL` salah/kosong, password belum URL-encode, project Supabase di-pause, atau SSL ditolak. Cek **Vercel → Project → Logs** untuk detail error, lalu uji connection string dari lokal dengan `NODE_ENV=production POSTGRES_URL="..." npm run seed:admin`. Pastikan memakai host pooler Supabase terbaru (`aws-0-<region>.pooler.supabase.com`). |
| `relation "users" does not exist` / tabel tidak ditemukan | `schema.sql` belum dijalankan di Supabase SQL Editor, atau `POSTGRES_URL` mengarah ke project lain. Jalankan `schema.sql` lalu ulangi request. |
| Error SSL / `self signed certificate` | Kode sudah memakai `rejectUnauthorized: false`; pastikan `NODE_ENV=production` dan `POSTGRES_URL` terisi sehingga cabang production di `config/config.js` yang dipakai. Jangan set `DB_NAME`/`DB_HOST` untuk production. |
| Timeout / error prepared statement di port `6543` | Coba connection string **Session pooler / Direct** (port `5432`), atau tambahkan `?pgbouncer=true` sesuai anjuran Supabase. |
| `/chat` → `404 {"message":"Endpoint tidak ditemukan"}` | Pastikan folder `public/` ikut ter-deploy (ada di `vercel.json` `includeFiles`) dan akses `/chat` (bukan `/api/chat` untuk UI). Redeploy setelah perubahan `vercel.json`. |
| `/api-docs` kosong / gagal memuat Swagger UI | Swagger UI memuat aset dari CDN jsDelivr (`cdn.jsdelivr.net`); pastikan jaringan klien tidak memblokirnya. `/openapi.json` tetap dapat dipakai di Postman/Insomnia. |
| Chatbot menjawab "Database sedang belum siap..." | Koneksi database gagal saat request pertama; cek log Vercel & `POSTGRES_URL`. Chatbot umum tetap berjalan. |
| Rate limit terasa terlalu ketat / tidak konsisten | Batas `CHAT_RATE_LIMIT_MAX` per IP per menit; di serverless hitungan disimpan di memori instance sehingga bisa ter-reset saat cold start. Ini normal untuk demo. |
| Request pertama lambat | Cold start serverless + inisialisasi koneksi database. Request berikutnya pada instance yang sama lebih cepat. |
| `npm run test:db` gagal `permission denied to create database` | Gunakan user PostgreSQL dengan hak `CREATEDB` (mis. `postgres`) atau buat database uji manual. Jangan arahkan `DB_NAME`/`POSTGRES_URL` test ke database production. |
| Project Supabase tidak merespons | Free tier dapat di-pause setelah periode tidak aktif; buka dashboard Supabase untuk mengaktifkan kembali. |

---

## 8. Catatan Commit & Pengumpulan

- Ketentuan tugas meminta **minimal 25 commit bertahap** (tidak sekaligus). Contoh pengelompokan commit yang koheren dengan progress mingguan di README:
  1. Setup project & konfigurasi (`package.json`, `.gitignore`, `.env.example`, `vercel.json`, `.sequelizerc`)
  2. Config database (`config/config.js`, `config/db.js`) + `models/index.js`
  3. Model `user`, `refreshToken`
  4. Model `anggotaKeluarga`, `riwayatKesehatan`
  5. Model `faskes`, `kunjungan`, `dokumenMedis`
  6. Utilitas validasi, token, asyncRoute
  7. Middleware auth, optionalAuth, role, rate limit
  8. Controller auth
  9. Controller anggota & riwayat
  10. Controller kunjungan & dokumen
  11. Controller faskes & route `/api`
  12. Entry point `index.js` + `/api/health`
  13. `schema.sql` PostgreSQL
  14. Generator OpenAPI + `docs/openapi.json` + `docs/swagger.js`
  15. `docs/swagger.js` route & Swagger UI
  16. `chatEngine` (sapaan, darurat, topik kesehatan)
  17. `chatEngine` (panduan API, data personal, faskes)
  18. `llmService` opsional
  19. `chatService` + `chatController` + `routes/chat`
  20. Model `chatMessage` + skema chat
  21. UI `public/chat.html`
  22. UI `public/chat.css`
  23. UI `public/chat.js`
  24. Seeders admin & demo
  25. Unit test validasi & keamanan
  26. Smoke test Swagger & chatbot
  27. Integration test PostgreSQL
  28. Dokumentasi README + docs
  29. Perbaikan hasil pengujian / finalisasi
- Salin URL Vercel, `/api-docs`, dan `/chat` ke README bagian **Identitas & Tautan Pengumpulan**.
- Isi link Google Docs ERD & Use Case di README (template diagram ada di [ERD.md](ERD.md)).
- Pastikan repo GitHub publik/accessible sesuai ketentuan dosen dan tidak memuat kredensial.

---

## 9. Pembaruan / Redeploy

- Setiap `git push` ke branch `main` otomatis memicu deployment production baru di Vercel (jika terhubung via dashboard).
- Setelah menambah/mengubah Environment Variable di Vercel, lakukan **Redeploy** agar nilai baru terbaca.
- Setelah mengubah `scripts/build-openapi.js`, jalankan `npm run docs:build`, commit `docs/openapi.json`, lalu push.
