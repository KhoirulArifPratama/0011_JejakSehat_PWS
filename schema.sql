-- ============================================================
-- JejakSehat API - Skema PostgreSQL (Supabase / Postgres lokal)
-- Jalankan di Supabase SQL Editor, lalu cukup `npm start`.
-- Server juga dapat membuat tabel otomatis lewat sequelize.sync().
-- ============================================================

-- 1. Pengguna (role PASIEN / ADMIN)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'PASIEN' CHECK (role IN ('PASIEN', 'ADMIN')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Refresh token (disimpan sebagai hash SHA-256, dapat dicabut)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ  NOT NULL,
  revoked    BOOLEAN      NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS refresh_tokens_token_hash ON refresh_tokens (token_hash);

-- 3. Anggota keluarga milik pasien
CREATE TABLE IF NOT EXISTS anggota_keluarga (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nama_lengkap   VARCHAR(100) NOT NULL,
  hubungan       VARCHAR(30)  NOT NULL,
  tanggal_lahir  DATE,
  jenis_kelamin  VARCHAR(1)   CHECK (jenis_kelamin IN ('L', 'P')),
  golongan_darah VARCHAR(10),
  tinggi_cm      SMALLINT,
  berat_kg       NUMERIC(5, 2),
  catatan        TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS anggota_keluarga_user_id ON anggota_keluarga (user_id);

-- 4. Fasilitas kesehatan (dikelola ADMIN, dapat dilihat semua role)
CREATE TABLE IF NOT EXISTS faskes (
  id      SERIAL PRIMARY KEY,
  nama    VARCHAR(150) NOT NULL,
  jenis   VARCHAR(30)  NOT NULL,
  alamat  VARCHAR(255),
  kota    VARCHAR(80),
  telepon VARCHAR(20),
  CONSTRAINT faskes_nama_kota_unique UNIQUE (nama, kota)
);

-- 5. Riwayat penyakit / alergi anggota keluarga
CREATE TABLE IF NOT EXISTS riwayat_kesehatan (
  id                SERIAL PRIMARY KEY,
  anggota_id        INTEGER      NOT NULL REFERENCES anggota_keluarga(id) ON DELETE CASCADE,
  kategori          VARCHAR(10)  NOT NULL CHECK (kategori IN ('PENYAKIT', 'ALERGI')),
  nama              VARCHAR(100) NOT NULL,
  tanggal_mulai     DATE,
  status            VARCHAR(15)  NOT NULL DEFAULT 'AKTIF' CHECK (status IN ('AKTIF', 'TERKENDALI', 'SEMBUH')),
  tingkat_keparahan VARCHAR(20),
  gejala_reaksi     TEXT,
  catatan           TEXT
);
CREATE INDEX IF NOT EXISTS riwayat_kesehatan_anggota_id ON riwayat_kesehatan (anggota_id);

-- 6. Kunjungan ke faskes
CREATE TABLE IF NOT EXISTS kunjungan (
  id                SERIAL PRIMARY KEY,
  anggota_id        INTEGER     NOT NULL REFERENCES anggota_keluarga(id) ON DELETE CASCADE,
  faskes_id         INTEGER     NOT NULL REFERENCES faskes(id) ON DELETE RESTRICT,
  riwayat_id        INTEGER     REFERENCES riwayat_kesehatan(id) ON DELETE SET NULL,
  tanggal_kunjungan DATE        NOT NULL,
  nama_dokter       VARCHAR(100),
  keluhan           TEXT,
  diagnosis         TEXT,
  tindakan_terapi   TEXT,
  catatan           TEXT
);
CREATE INDEX IF NOT EXISTS kunjungan_anggota_id ON kunjungan (anggota_id);
CREATE INDEX IF NOT EXISTS kunjungan_faskes_id ON kunjungan (faskes_id);

-- 7. Metadata dokumen medis (berkas gambar disimpan di perangkat Android)
CREATE TABLE IF NOT EXISTS dokumen_medis (
  id               SERIAL PRIMARY KEY,
  kunjungan_id     INTEGER      NOT NULL REFERENCES kunjungan(id) ON DELETE CASCADE,
  judul            VARCHAR(150) NOT NULL,
  jenis            VARCHAR(30)  NOT NULL,
  nama_berkas      VARCHAR(255) NOT NULL,
  mime_type        VARCHAR(50)  NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png')),
  ukuran_kb        INTEGER      NOT NULL CHECK (ukuran_kb > 0 AND ukuran_kb <= 5120),
  tanggal_dokumen  DATE,
  catatan          TEXT
);
CREATE INDEX IF NOT EXISTS dokumen_medis_kunjungan_id ON dokumen_medis (kunjungan_id);

-- 8. Riwayat percakapan chatbot (bonus)
CREATE TABLE IF NOT EXISTS chat_messages (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     REFERENCES users(id) ON DELETE SET NULL,
  session_id VARCHAR(64) NOT NULL,
  role       VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
  message    TEXT        NOT NULL,
  intent     VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_messages_user_session ON chat_messages (user_id, session_id);
