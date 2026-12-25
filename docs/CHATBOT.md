# JejakSehat Assistant — Dokumentasi Chatbot (Fitur Bonus)

Chatbot **JejakSehat Assistant** adalah fitur bonus berupa:
1. **Backend chatbot** (`POST /api/chat`, `/api/chat/suggestions`, `/api/chat/history`) berbasis mesin aturan berbahasa Indonesia yang **tetap berjalan tanpa API key** dan tanpa bergantung pada koneksi LLM.
2. **Tampilan chatbot (UI)** responsif di `GET /chat` dengan nuansa hijau–teal khas layanan kesehatan.

---

## 1. Komponen

| File | Peran |
| --- | --- |
| `services/chatEngine.js` | Modul murni (tanpa DB/jaringan): normalisasi teks, deteksi intent, basis pengetahuan kesehatan, panduan API, deteksi darurat, format jawaban ringkasan data & daftar faskes. |
| `services/chatService.js` | Orkestrasi: panggil mesin aturan → jika butuh data, baca database milik pengguna → fallback LLM (opsional) → simpan percakapan ke `chat_messages` (best effort). |
| `services/llmService.js` | Integrasi LLM OpenAI-compatible opsional dengan timeout 15 detik; gagal/kosong → otomatis kembali ke rule-based. |
| `controller/chatController.js` | Validasi request, batas riwayat, endpoint saran/chat/riwayat. |
| `routes/chat.js` | Routing `/api/chat` dengan `optionalAuth` untuk endpoint publik dan `authMiddleware` untuk riwayat. |
| `middleware/optionalAuth.js` | Membaca Bearer token bila ada; token tidak valid tidak menggagalkan request (diperlakukan sebagai tamu). |
| `middleware/chatRateLimit.js` | Rate limit in-memory per IP (`CHAT_RATE_LIMIT_MAX`, default 30/menit) → `429` + header `Retry-After`. |
| `models/chatMessage.js` | Model tabel `chat_messages`. |
| `public/chat.html`, `chat.css`, `chat.js` | UI chatbot. |

Chatbot dipasang **sebelum** middleware inisialisasi database di `index.js`, sehingga sapaan, tips kesehatan, dan panduan API tetap terjawab meskipun database sedang belum siap. Jawaban yang membutuhkan data (ringkasan, faskes, riwayat) memberi tahu pengguna bila database belum siap.

---

## 2. Tampilan Chatbot (UI) — `/chat`

Buka `http://localhost:3000/chat` (lokal) atau `https://<domain-vercel>/chat` (online).

Fitur UI:
- **Desain responsif** hijau–teal: panel samping berisi brand & kemampuan chatbot (desktop), header status, area percakapan, dan komposer pesan. Di layar kecil panel samping disembunyikan dan chat memenuhi layar.
- **Saran pertanyaan cepat (quick chips)** dari `GET /api/chat/suggestions`; berubah otomatis setelah login (menyertakan pertanyaan personal) dan setelah setiap balasan chatbot.
- **Indikator mengetik** (titik animasi) saat menunggu balasan server.
- **Render markdown aman**: teks di-escape terlebih dahulu, lalu `**tebal**` dan `` `kode` `` dirender; baris baru dipertahankan.
- **Mode tamu**: langsung bisa bertanya tanpa login. Status di header: *"Mode tamu — login untuk jawaban data pribadi"*.
- **Login modal**: tombol **Masuk** → email & password → `POST /api/auth/login`; token disimpan di `localStorage` (`jejaksehat_access_token`, `jejaksehat_refresh_token`, `jejaksehat_user`). Status berubah menjadi *"Masuk sebagai <nama> (Pasien/Admin)"*.
- **Auto-refresh token**: bila request mengembalikan `401` dan masih ada refresh token, UI otomatis memanggil `POST /api/auth/refresh` lalu mengulang request sekali; bila gagal, sesi dibersihkan.
- **Tombol Keluar**: memanggil `POST /api/auth/logout` dan kembali ke mode tamu.
- **Tombol Bersihkan**: menghapus percakapan di layar (`localStorage`) dan, bila login, menghapus riwayat sesi saat ini di server (`DELETE /api/chat/history?session_id=...`).
- **Sesi & riwayat lokal**: `session_id` acak berformat `sesi-<hex>` disimpan di `localStorage`; 100 pesan terakhir disimpan agar percakapan bertahan saat halaman dimuat ulang.
- **Tautan ke Swagger** (`/api-docs`) dan catatan disclaimer medis di bawah komposer.
- **Aksesibilitas**: `aria-live`, label tombol, fokus input, dukungan `prefers-reduced-motion`, kirim dengan `Enter` (baris baru dengan `Shift+Enter`).

> UI hanya memakai API yang sama dengan aplikasi Android (`/api/auth/*`, `/api/chat*`), tanpa framework tambahan (vanilla HTML/CSS/JS).

---

## 3. Endpoint Chatbot

| Method & Path | Akses | Fungsi |
| --- | --- | --- |
| `POST /api/chat` | Publik (Bearer opsional) | Kirim pesan, terima balasan |
| `GET /api/chat/suggestions` | Publik (Bearer opsional) | Saran pertanyaan |
| `GET /api/chat/history?session_id=` | Bearer | Riwayat chat pengguna (maks. 100) |
| `DELETE /api/chat/history?session_id=` | Bearer | Hapus riwayat pengguna / sesi tertentu |

### Request `POST /api/chat`

```json
{
  "message": "Ringkasan data saya",
  "session_id": "sesi-contoh-001"
}
```

| Field | Aturan |
| --- | --- |
| `message` | Wajib, string 1–500 karakter setelah trim |
| `session_id` | Opsional, 8–64 karakter `[A-Za-z0-9_-]`; jika kosong dibuat UUID |

### Response `200`

```json
{
  "reply": "Halo, **Budi Sehat**! Berikut ringkasan data JejakSehat Anda: ...",
  "intent": "personal_summary",
  "suggestions": ["Riwayat alergi saya", "Kunjungan terakhir saya", "Cari faskes di Bandung", "Cara menambah anggota keluarga"],
  "source": "rule",
  "session_id": "sesi-contoh-001",
  "created_at": "2026-12-26T08:00:00.000Z"
}
```

- `intent` — hasil klasifikasi intent (lihat tabel di bawah).
- `source` — `rule` atau `llm`.
- `suggestions` — pertanyaan lanjutan yang relevan (dipakai UI sebagai chips).

### Kode status

| Status | Kondisi |
| --- | --- |
| `200` | Balasan berhasil dibuat (mesin aturan atau LLM) |
| `422` | `Pesan wajib diisi (1-500 karakter)` atau `session_id tidak valid (8-64 karakter huruf, angka, - atau _)` |
| `429` | Melebihi `CHAT_RATE_LIMIT_MAX` per menit per IP — `Terlalu banyak pesan. Coba lagi sebentar lagi.` |
| `400` | JSON rusak — `Format JSON tidak valid` |
| `503` | `Database belum siap` (khusus endpoint riwayat) |
| `401` | Endpoint riwayat tanpa/dengan token tidak valid |

---

## 4. Daftar Intent & Kemampuan

| Intent | Contoh Pertanyaan | Sumber Jawaban | Catatan |
| --- | --- | --- | --- |
| `greeting` | "Halo", "Selamat pagi" | Rule | Saran personal bila login |
| `thanks` | "Terima kasih" | Rule | — |
| `goodbye` | "Sampai jumpa" | Rule | — |
| `about` | "Apa itu JejakSehat?" | Rule | Ringkasan fitur aplikasi |
| `emergency` | "nyeri dada", "sesak napas", "kejang", "muntah darah", "ingin bunuh diri" | Rule | Arahan segera hubungi **119 / IGD**; selalu diprioritaskan |
| `health_demam` | "tips meredakan demam" | Rule | Plus disclaimer edukasi |
| `health_batuk_pilek` | "batuk pilek", "flu" | Rule | |
| `health_sakit_kepala` | "sakit kepala", "migrain" | Rule | |
| `health_alergi` | "alergi", "biduran", "gatal" | Rule | |
| `health_maag` | "maag", "asam lambung", "nyeri ulu hati" | Rule | |
| `health_diare` | "diare", "mencret" | Rule | |
| `health_hipertensi` | "hipertensi", "tekanan darah tinggi" | Rule | |
| `health_diabetes` | "diabetes", "gula darah tinggi" | Rule | Frasa spesifik diberi bobot lebih besar |
| `health_kolesterol` | "kolesterol", "trigliserida" | Rule | |
| `health_anemia` | "anemia", "kurang darah" | Rule | |
| `health_asma` | "asma", "sesak", "mengi" | Rule | Nyeri dada/sesak berat terdeteksi `emergency` lebih dulu |
| `health_tidur_stres` | "insomnia", "stres", "cemas" | Rule | Termasuk arahan bantuan krisis |
| `health_pola_makan` | "pola makan", "diet", "gizi" | Rule | |
| `health_olahraga` | "olahraga", "senam", "workout" | Rule | |
| `health_pertolongan_luka` | "luka", "luka bakar", "keseleo" | Rule | |
| `health_anak_imunisasi` | "imunisasi", "anak", "bayi" | Rule | |
| `health_kehamilan` | "hamil", "kehamilan" | Rule | |
| `health_obat` | "antibiotik", "resep", "efek samping obat" | Rule | |
| `health_kesehatan_gigi` | "sakit gigi", "gusi" | Rule | |
| `health_kesehatan_mata` | "mata lelah", "penglihatan kabur" | Rule | |
| `health_kesehatan_kulit` | "jerawat", "eksim", "panu" | Rule | |
| `app_help_register` | "cara daftar akun" | Rule | `POST /api/auth/register` |
| `app_help_login` | "cara login" | Rule | |
| `app_help_anggota` | "cara menambah anggota keluarga" | Rule | |
| `app_help_riwayat` | "cara mencatat riwayat kesehatan" | Rule | |
| `app_help_kunjungan` | "cara mencatat kunjungan" | Rule | |
| `app_help_dokumen` | "tambah dokumen medis" | Rule | |
| `app_help_faskes_admin` | "cara menambah faskes", "role admin" | Rule | |
| `app_help_swagger` | "dokumentasi API", "swagger" | Rule | |
| `app_help_token` | "refresh token", "logout" | Rule | |
| `app_help_general` | "cara ..." yang tidak spesifik | Rule | Daftar topik bantuan |
| `faskes_search` | "Cari faskes di Bandung", "rekomendasi puskesmas di Jakarta" | Rule + **DB** | Butuh login; mencari `nama`/`kota`/`jenis` faskes, maks. 5 ditampilkan |
| `personal_summary` | "Ringkasan data saya", "riwayat alergi saya", "kunjungan terakhir saya" | Rule + **DB** | Hanya PASIEN pemilik data |
| `login_required` | Pertanyaan personal/faskes tanpa token | Rule | Mengarahkan login |
| `admin_restricted` | Pertanyaan data medis dengan token ADMIN | Rule | Admin tidak diberi data medis |
| `fallback` | "harga tiket konser tahun ini" | Rule atau LLM | Jika `CHAT_LLM_*` aktif → `llm_general` |
| `llm_general` | Pertanyaan umum di luar basis aturan | LLM | Hanya bila LLM diaktifkan dan berhasil |

Disclaimer yang ditambahkan pada setiap jawaban topik kesehatan:
> ℹ️ Informasi ini bersifat edukasi, bukan diagnosis medis. Jika keluhan berat atau berlanjut, segera konsultasikan ke dokter/faskes terdekat.

---

## 5. Data Personal & Keamanan

- **Identitas pengguna** diambil dari JWT terverifikasi (`req.user.id`, `req.user.role`), bukan dari input pengguna.
- **Hanya role PASIEN** yang dapat memperoleh ringkasan/riwayat/kunjungan; role ADMIN mendapat balasan `admin_restricted`.
- Semua query data personal dibatasi `user_id = req.user.id` (anggota, riwayat, kunjungan) melalui asosiasi Sequelize, sehingga pasien tidak dapat membaca data pasien lain lewat chatbot.
- Nama pasien untuk sapaan ringkasan diambil dari database (`users.nama`) karena payload access token hanya berisi `{ id, role }`.
- **Riwayat chat**:
  - Tamu disimpan dengan `user_id = NULL` dan **tidak** dapat dibaca lewat `GET /api/chat/history` (endpoint selalu memfilter `user_id = req.user.id`).
  - Pengguna login hanya melihat/menghapus riwayatnya sendiri.
  - Penyimpanan bersifat *best effort*: kegagalan database tidak menggagalkan jawaban chatbot.
- **Token tidak valid** pada endpoint chat tidak menghasilkan 401; request dilayani sebagai tamu agar pengalaman UI tetap mulus.
- **Rate limit** per IP mencegah penyalahgunaan; respons `429` menyertakan `Retry-After`.
- **LLM opsional** hanya menerima pesan pengguna saat intent `fallback`; data medis pengguna tidak dikirim ke LLM. Prompt sistem melarang diagnosis/resep dan mengarahkan ke 119/IGD untuk darurat. Jika ragu, jangan aktifkan LLM (chatbot tetap berfungsi penuh secara rule-based).

---

## 6. Integrasi LLM Opsional

Tambahkan ke `.env` (lokal) atau Environment Variables Vercel:

```env
CHAT_LLM_API_URL=https://api.openai.com/v1/chat/completions
CHAT_LLM_API_KEY=sk-xxxxxxxxxxxxxxxx
CHAT_LLM_MODEL=gpt-4o-mini
```

Perilaku (`services/llmService.js`):
- Aktif hanya jika `CHAT_LLM_API_URL` **dan** `CHAT_LLM_API_KEY` terisi.
- Dipanggil **hanya** ketika mesin aturan mengembalikan `fallback` (pertanyaan tidak dikenali). Topik kesehatan, panduan API, data personal, faskes, dan darurat selalu dijawab mesin aturan.
- Request `POST` OpenAI-compatible dengan `model`, `messages` (system + user), `temperature: 0.4`, `max_tokens: 350`, timeout 15 detik (AbortController).
- Jika respons gagal, kosong, timeout, atau error jaringan → `llmService.askLlm` mengembalikan `null` dan chatbot memakai `fallback` rule-based (`source: "rule"`).
- Jawaban LLM sukses dikembalikan dengan `source: "llm"`, `intent: "llm_general"`.
- Untuk provider lain yang kompatibel (Groq, OpenRouter, Together, Ollama, dsb.) cukup ganti `CHAT_LLM_API_URL`, `CHAT_LLM_API_KEY`, dan `CHAT_LLM_MODEL`.

Tanpa konfigurasi LLM, seluruh fitur chatbot tetap berjalan 100% lokal tanpa biaya API.

---

## 7. Contoh Percakapan

**Tamu**
```text
User : Halo
Bot  : Halo! 👋 Saya JejakSehat Assistant. ...
       Saran: Apa itu JejakSehat? · Tips meredakan demam · Cara menambah anggota keluarga · Ringkasan data saya · Cari faskes di Bandung

User : Cari faskes di Bandung
Bot  : 🔐 Untuk melihat data pribadi Anda (ringkasan, riwayat, kunjungan, atau mencari faskes), silakan masuk terlebih dahulu. ...

User : Tips meredakan demam?
Bot  : 🌡️ Demam
       • Istirahat cukup dan perbanyak cairan ...
       ℹ️ Informasi ini bersifat edukasi, bukan diagnosis medis. ...
```

**Pasien login (Budi)**
```text
User : Ringkasan data saya
Bot  : Halo, **Budi Sehat**! Berikut ringkasan data JejakSehat Anda:
       • Anggota keluarga: **1 orang** (Siti Sehat)
       • Riwayat kesehatan: **2 data** — 1 penyakit, 1 alergi (Debu rumah)
       • Kunjungan tercatat: **1 kunjungan**
       • Kunjungan terakhir: **2026-01-12** di Puskesmas Dago — Rinitis alergi ringan
       Mau lihat detail lain? Tanyakan "riwayat alergi saya" atau "kunjungan terakhir saya".

User : Cari faskes di Bandung
Bot  : Berikut faskes yang cocok dengan **"Bandung"**:
       1. **Puskesmas Dago** (puskesmas)
          Jl. Ir. H. Juanda No. 1, Bandung • Telp: 022-2501234
       2. **RSUD Hasan Sadikin** (rumah sakit)
          ...
```

**Admin login**
```text
User : Ringkasan data saya
Bot  : 🛡️ Akun **ADMIN** hanya dapat mengelola data faskes dan tidak memiliki akses ke data medis pasien. ...
       Saran: Cari faskes di Bandung · Cara menambah faskes · Apa itu JejakSehat?
```

**Darurat**
```text
User : nyeri dada menjalar ke lengan
Bot  : 🚨 Perhatian: ini bisa merupakan kondisi darurat medis.
       Segera hubungi **119** (layanan darurat) atau langsung menuju IGD rumah sakit terdekat. ...
```

---

## 8. Pengujian Chatbot

- `tests/chatbot.test.js` — unit test mesin aturan (sapaan, darurat, topik kesehatan, panduan API, login required, admin restricted, ekstraksi kata kunci faskes, format ringkasan & daftar faskes, fallback, LLM nonaktif, `chatService` tanpa database).
- `tests/swagger.test.js` — smoke test HTTP `POST /api/chat` dan `/api/chat/suggestions` tanpa database (rule-based).
- `tests/integration.test.js` skenario G — chat dengan database nyata: faskes dari DB, ringkasan data pribadi, admin restricted, riwayat chat tersimpan/terhapus, validasi, isolasi antar pengguna.
- `tests/security.test.js` — rate limiter chatbot (`429` + `Retry-After`).

Jalankan: `npm test` lalu `npm run test:db` (butuh PostgreSQL lokal).

---

## 9. Keterbatasan & Rencana Pengembangan

- Mesin aturan berbasis kata kunci/frasa; pertanyaan yang tidak dikenali akan mendapat jawaban `fallback` (atau LLM bila diaktifkan).
- Chatbot tidak memberikan diagnosis/resep; selalu mengarahkan ke tenaga kesehatan untuk keluhan berat.
- Rate limit in-memory per instance serverless (dapat di-reset saat cold start); untuk skala besar gunakan penyimpanan bersama (Redis/Upstash).
- Riwayat chat tamu disimpan tanpa identitas dan tidak dapat diakses melalui API.
- Pengembangan lanjutan yang mungkin: konteks percakapan multi-turn untuk LLM, rekomendasi faskes berdasarkan jarak, pengingat jadwal kunjungan/obat.
