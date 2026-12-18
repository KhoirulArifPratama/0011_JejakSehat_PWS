const { Op } = require("sequelize");
const db = require("../models");
const {
  validDate,
  cleanString,
  isPositiveInt
} = require("../utils/validation");

const RiwayatKesehatan = db.RiwayatKesehatan;
const AnggotaKeluarga = db.AnggotaKeluarga;

const KATEGORI = ["PENYAKIT", "ALERGI"];
const STATUS = ["AKTIF", "TERKENDALI", "SEMBUH"];

function serializeRiwayat(row) {
  const plain = row.toJSON();

  return {
    id: plain.id,
    anggota_id: plain.anggota_id,
    anggota_nama: row.anggota ? row.anggota.nama_lengkap : plain.anggota_nama ?? null,
    kategori: plain.kategori,
    nama: plain.nama,
    tanggal_mulai: plain.tanggal_mulai,
    status: plain.status,
    tingkat_keparahan: plain.tingkat_keparahan,
    gejala_reaksi: plain.gejala_reaksi,
    catatan: plain.catatan
  };
}

function validateCommonFields(body, { requireAnggota = false } = {}) {
  const { anggota_id, kategori } = body;
  const nama = cleanString(body.nama);

  if (requireAnggota && !anggota_id) {
    return { error: "Anggota, kategori, dan nama wajib diisi" };
  }

  if (!kategori || !nama) {
    return {
      error: requireAnggota
        ? "Anggota, kategori, dan nama wajib diisi"
        : "Kategori dan nama wajib diisi"
    };
  }

  if (!KATEGORI.includes(kategori)) {
    return { error: "Kategori harus PENYAKIT atau ALERGI" };
  }

  if (!validDate(body.tanggal_mulai)) {
    return { error: "Tanggal mulai tidak boleh di masa depan" };
  }

  if (body.status && !STATUS.includes(body.status)) {
    return { error: "Status riwayat tidak valid" };
  }

  if (kategori === "ALERGI" && !body.tingkat_keparahan) {
    return { error: "Tingkat keparahan wajib untuk alergi" };
  }

  return {
    values: {
      kategori,
      nama,
      tanggal_mulai: body.tanggal_mulai || null,
      status: body.status || "AKTIF",
      tingkat_keparahan: body.tingkat_keparahan || null,
      gejala_reaksi: body.gejala_reaksi || null,
      catatan: body.catatan || null
    }
  };
}

async function getAll(req, res) {
  const { anggota_id, kategori } = req.query;
  const q = cleanString(req.query.q || "");
  const where = {};

  if (anggota_id !== undefined && anggota_id !== "") {
    if (!isPositiveInt(anggota_id)) {
      return res.status(422).json({ message: "Parameter anggota_id tidak valid" });
    }
    where.anggota_id = anggota_id;
  }

  if (kategori !== undefined && kategori !== "") {
    if (!KATEGORI.includes(kategori)) {
      return res.status(422).json({ message: "Kategori harus PENYAKIT atau ALERGI" });
    }
    where.kategori = kategori;
  }

  if (q) {
    where.nama = { [Op.iLike]: `%${q}%` };
  }

  const rows = await RiwayatKesehatan.findAll({
    where,
    include: [
      {
        model: AnggotaKeluarga,
        as: "anggota",
        attributes: ["nama_lengkap"],
        required: true,
        where: { user_id: req.user.id }
      }
    ],
    order: [["id", "ASC"]]
  });

  return res.json(rows.map(serializeRiwayat));
}

async function create(req, res) {
  const body = req.body || {};
  const parsed = validateCommonFields(body, { requireAnggota: true });

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const anggota = await AnggotaKeluarga.findOne({
    where: { id: body.anggota_id, user_id: req.user.id }
  });

  if (!anggota) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  const riwayat = await RiwayatKesehatan.create({
    anggota_id: body.anggota_id,
    ...parsed.values
  });

  return res.status(201).json({
    id: riwayat.id,
    anggota_id: riwayat.anggota_id,
    ...parsed.values
  });
}

async function update(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Riwayat tidak ditemukan" });
  }

  const parsed = validateCommonFields(req.body || {});

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const riwayat = await RiwayatKesehatan.findOne({
    where: { id },
    include: [
      {
        model: AnggotaKeluarga,
        as: "anggota",
        attributes: ["id"],
        required: true,
        where: { user_id: req.user.id }
      }
    ]
  });

  if (!riwayat) {
    return res.status(404).json({ message: "Riwayat tidak ditemukan" });
  }

  await riwayat.update(parsed.values);

  return res.json({ message: "Riwayat diperbarui" });
}

async function remove(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Riwayat tidak ditemukan" });
  }

  const riwayat = await RiwayatKesehatan.findOne({
    where: { id },
    include: [
      {
        model: AnggotaKeluarga,
        as: "anggota",
        attributes: [],
        required: true,
        where: { user_id: req.user.id }
      }
    ]
  });

  if (!riwayat) {
    return res.status(404).json({ message: "Riwayat tidak ditemukan" });
  }

  await riwayat.destroy();

  return res.status(204).end();
}

module.exports = {
  getAll,
  create,
  update,
  remove
};
