/*
 * Seeder data demo (opsional, untuk mencoba API & chatbot dengan cepat).
 * Jalankan: npm run seed:demo
 *
 * Akun yang dibuat:
 *   Admin : admin@jejaksehat.local  / Admin12345
 *   Pasien: budi@jejaksehat.local   / Budi12345  (data keluarga contoh)
 *
 * Aman dijalankan berulang kali (idempoten).
 */
require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("../models");

const ADMIN = {
  nama: "Admin JejakSehat",
  email: process.env.DEMO_ADMIN_EMAIL || "admin@jejaksehat.local",
  password: process.env.DEMO_ADMIN_PASSWORD || "Admin12345",
  role: "ADMIN"
};

const PASIEN = {
  nama: "Budi Sehat",
  email: process.env.DEMO_PASIEN_EMAIL || "budi@jejaksehat.local",
  password: process.env.DEMO_PASIEN_PASSWORD || "Budi12345",
  role: "PASIEN"
};

const FASKES = [
  { nama: "Puskesmas Dago", jenis: "PUSKESMAS", alamat: "Jl. Ir. H. Juanda No. 1", kota: "Bandung", telepon: "022-2501234" },
  { nama: "RSUD Hasan Sadikin", jenis: "RUMAH_SAKIT", alamat: "Jl. Pasteur No. 38", kota: "Bandung", telepon: "022-2032020" },
  { nama: "Klinik Kimia Farma Blok M", jenis: "KLINIK", alamat: "Jl. Melawai Raya No. 6", kota: "Jakarta", telepon: "021-7244444" },
  { nama: "Puskesmas Tebet", jenis: "PUSKESMAS", alamat: "Jl. Tebet Barat Dalam No. 1", kota: "Jakarta", telepon: "021-8293456" },
  { nama: "RSUD Dr. Soetomo", jenis: "RUMAH_SAKIT", alamat: "Jl. Mayjen Prof. Dr. Moestopo No. 6-8", kota: "Surabaya", telepon: "031-5501234" },
  { nama: "Laboratorium Prodia Kedoya", jenis: "LABORATORIUM", alamat: "Jl. Kembangan Raya No. 2", kota: "Jakarta", telepon: "021-5830123" }
];

async function ensureUser({ nama, email, password, role }) {
  const password_hash = await bcrypt.hash(password, 10);
  const [user, created] = await db.User.findOrCreate({
    where: { email },
    defaults: { nama, email, password_hash, role }
  });

  if (!created) {
    await user.update({ nama, password_hash, role });
  }

  return user;
}

async function seedDemo() {
  await db.sequelize.authenticate();
  await db.sequelize.sync();

  await ensureUser(ADMIN);
  const pasien = await ensureUser(PASIEN);

  for (const item of FASKES) {
    const existing = await db.Faskes.findOne({
      where: { nama: item.nama, kota: item.kota }
    });

    if (!existing) {
      await db.Faskes.create(item);
    }
  }

  const dago = await db.Faskes.findOne({ where: { nama: "Puskesmas Dago", kota: "Bandung" } });
  const hasan = await db.Faskes.findOne({ where: { nama: "RSUD Hasan Sadikin", kota: "Bandung" } });

  let anggota = await db.AnggotaKeluarga.findOne({
    where: { user_id: pasien.id, nama_lengkap: "Siti Sehat" }
  });

  if (!anggota) {
    anggota = await db.AnggotaKeluarga.create({
      user_id: pasien.id,
      nama_lengkap: "Siti Sehat",
      hubungan: "ANAK",
      tanggal_lahir: "2015-05-12",
      jenis_kelamin: "P",
      golongan_darah: "O",
      tinggi_cm: 128,
      berat_kg: 27.5,
      catatan: "Alergi debu rumah"
    });
  }

  let alergi = await db.RiwayatKesehatan.findOne({
    where: { anggota_id: anggota.id, nama: "Debu rumah" }
  });

  if (!alergi) {
    alergi = await db.RiwayatKesehatan.create({
      anggota_id: anggota.id,
      kategori: "ALERGI",
      nama: "Debu rumah",
      tanggal_mulai: "2022-03-01",
      status: "AKTIF",
      tingkat_keparahan: "RINGAN",
      gejala_reaksi: "Bersin dan mata gatal saat bersih-bersih",
      catatan: "Gunakan masker saat membersihkan kamar"
    });
  }

  if (!(await db.RiwayatKesehatan.findOne({ where: { anggota_id: anggota.id, nama: "Demam tifoid" } }))) {
    await db.RiwayatKesehatan.create({
      anggota_id: anggota.id,
      kategori: "PENYAKIT",
      nama: "Demam tifoid",
      tanggal_mulai: "2024-02-10",
      status: "SEMBUH",
      catatan: "Dirawat 5 hari, kontrol setelah 1 minggu"
    });
  }

  let kunjungan = await db.Kunjungan.findOne({
    where: { anggota_id: anggota.id, tanggal_kunjungan: "2026-01-12" }
  });

  if (!kunjungan && dago) {
    kunjungan = await db.Kunjungan.create({
      anggota_id: anggota.id,
      faskes_id: dago.id,
      riwayat_id: alergi.id,
      tanggal_kunjungan: "2026-01-12",
      nama_dokter: "dr. Ani Lestari",
      keluhan: "Bersin-bersin dan hidung tersumbat sejak 2 hari",
      diagnosis: "Rinitis alergi ringan",
      tindakan_terapi: "Antihistamin 1x sehari, hindari pemicu debu",
      catatan: "Kontrol 1 minggu bila tidak membaik"
    });
  }

  if (!kunjungan && hasan) {
    kunjungan = await db.Kunjungan.create({
      anggota_id: anggota.id,
      faskes_id: hasan.id,
      tanggal_kunjungan: "2026-01-12",
      nama_dokter: "dr. Ani Lestari",
      keluhan: "Bersin-bersin sejak 2 hari",
      diagnosis: "Rinitis alergi ringan"
    });
  }

  if (kunjungan) {
    const dokumen = await db.DokumenMedis.findOne({
      where: { kunjungan_id: kunjungan.id, judul: "Hasil Pemeriksaan Darah" }
    });

    if (!dokumen) {
      await db.DokumenMedis.create({
        kunjungan_id: kunjungan.id,
        judul: "Hasil Pemeriksaan Darah",
        jenis: "HASIL_LAB",
        nama_berkas: "hasil_lab_siti_2026.jpg",
        mime_type: "image/jpeg",
        ukuran_kb: 860,
        tanggal_dokumen: "2026-01-12",
        catatan: "Hemoglobin dan leukosit dalam batas normal"
      });
    }
  }

  console.log("Data demo siap:");
  console.log(`  ADMIN : ${ADMIN.email} / ${ADMIN.password}`);
  console.log(`  PASIEN: ${PASIEN.email} / ${PASIEN.password}`);
  console.log(`  Faskes: ${FASKES.length} contoh di Bandung, Jakarta, Surabaya`);
}

seedDemo()
  .then(async () => {
    await db.sequelize.close();
    process.exit(0);
  })
  .catch(async error => {
    console.error("Gagal membuat data demo:", error.message);
    try {
      await db.sequelize.close();
    } catch (closeError) {
      /* abaikan */
    }
    process.exit(1);
  });
