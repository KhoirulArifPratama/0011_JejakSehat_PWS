const { Op } = require("sequelize");
const db = require("../models");
const {
  validDate,
  cleanString,
  isPositiveInt
} = require("../utils/validation");

const Kunjungan = db.Kunjungan;
const AnggotaKeluarga = db.AnggotaKeluarga;
const Faskes = db.Faskes;
const RiwayatKesehatan = db.RiwayatKesehatan;

function serializeKunjungan(row) {
  const plain = row.toJSON();

  return {
    id: plain.id,
    anggota_id: plain.anggota_id,
    faskes_id: plain.faskes_id,
    riwayat_id: plain.riwayat_id,
    tanggal_kunjungan: plain.tanggal_kunjungan,
    nama_dokter: plain.nama_dokter,
    keluhan: plain.keluhan,
    diagnosis: plain.diagnosis,
    tindakan_terapi: plain.tindakan_terapi,
    catatan: plain.catatan,
    faskes_nama: row.faskes ? row.faskes.nama : plain.faskes?.nama ?? null,
    faskes_alamat: row.faskes ? row.faskes.alamat : plain.faskes?.alamat ?? null
  };
}

function findOwnedKunjungan(id, userId) {
  return Kunjungan.findOne({
    where: { id },
    include: [
      {
        model: AnggotaKeluarga,
        as: "anggota",
        attributes: ["id"],
        required: true,
        where: { user_id: userId }
      }
    ]
  });
}

function parseKunjunganPayload(body = {}, { requireAnggota = false } = {}) {
  const { anggota_id, faskes_id, tanggal_kunjungan, riwayat_id } = body;

  if (
    (requireAnggota && !anggota_id) ||
    !faskes_id ||
    !tanggal_kunjungan ||
    (!body.keluhan && !body.diagnosis)
  ) {
    return {
      error: requireAnggota
        ? "Anggota, faskes, tanggal, dan keluhan/diagnosis wajib diisi"
        : "Faskes, tanggal, dan keluhan/diagnosis wajib diisi"
    };
  }

  if (!validDate(tanggal_kunjungan)) {
    return { error: "Tanggal kunjungan tidak boleh di masa depan" };
  }

  return {
    values: {
      faskes_id,
      riwayat_id: riwayat_id || null,
      tanggal_kunjungan,
      nama_dokter: cleanString(body.nama_dokter) || null,
      keluhan: typeof body.keluhan === "string" && body.keluhan !== "" ? body.keluhan : null,
      diagnosis: typeof body.diagnosis === "string" && body.diagnosis !== "" ? body.diagnosis : null,
      tindakan_terapi:
        typeof body.tindakan_terapi === "string" && body.tindakan_terapi !== ""
          ? body.tindakan_terapi
          : null,
      catatan: typeof body.catatan === "string" && body.catatan !== "" ? body.catatan : null
    }
  };
}

async function validateReferences(values, anggotaId) {
  const faskes = await Faskes.findByPk(values.faskes_id);

  if (!faskes) {
    return "Faskes tidak ditemukan";
  }

  if (values.riwayat_id) {
    const riwayat = await RiwayatKesehatan.findOne({
      where: { id: values.riwayat_id, anggota_id: anggotaId }
    });

    if (!riwayat) {
      return "Riwayat tidak ditemukan";
    }
  }

  return null;
}

async function getAll(req, res) {
  const q = cleanString(req.query.q || "");
  const where = {};

  if (q) {
    const like = `%${q}%`;
    where[Op.or] = [
      { diagnosis: { [Op.iLike]: like } },
      { nama_dokter: { [Op.iLike]: like } },
      { "$faskes.nama$": { [Op.iLike]: like } }
    ];
  }

  const rows = await Kunjungan.findAll({
    where,
    include: [
      {
        model: AnggotaKeluarga,
        as: "anggota",
        attributes: [],
        required: true,
        where: { user_id: req.user.id }
      },
      {
        model: Faskes,
        as: "faskes",
        attributes: ["nama", "alamat"],
        required: true
      }
    ],
    order: [
      ["tanggal_kunjungan", "DESC"],
      ["id", "DESC"]
    ],
    subQuery: false
  });

  return res.json(rows.map(serializeKunjungan));
}

async function create(req, res) {
  const body = req.body || {};
  const parsed = parseKunjunganPayload(body, { requireAnggota: true });

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const anggota = await AnggotaKeluarga.findOne({
    where: { id: body.anggota_id, user_id: req.user.id }
  });

  if (!anggota) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  const referenceError = await validateReferences(parsed.values, anggota.id);

  if (referenceError) {
    return res.status(404).json({ message: referenceError });
  }

  const kunjungan = await Kunjungan.create({
    anggota_id: anggota.id,
    ...parsed.values
  });

  const created = await Kunjungan.findByPk(kunjungan.id, {
    include: [
      {
        model: Faskes,
        as: "faskes",
        attributes: ["nama", "alamat"]
      }
    ]
  });

  return res.status(201).json(serializeKunjungan(created || kunjungan));
}

async function update(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Kunjungan tidak ditemukan" });
  }

  const parsed = parseKunjunganPayload(req.body || {});

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const kunjungan = await findOwnedKunjungan(id, req.user.id);

  if (!kunjungan) {
    return res.status(404).json({ message: "Kunjungan tidak ditemukan" });
  }

  const referenceError = await validateReferences(parsed.values, kunjungan.anggota_id);

  if (referenceError) {
    return res.status(404).json({ message: referenceError });
  }

  await kunjungan.update(parsed.values);

  return res.json({ message: "Kunjungan diperbarui" });
}

async function remove(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Kunjungan tidak ditemukan" });
  }

  const kunjungan = await findOwnedKunjungan(id, req.user.id);

  if (!kunjungan) {
    return res.status(404).json({ message: "Kunjungan tidak ditemukan" });
  }

  await kunjungan.destroy();

  return res.status(204).end();
}

module.exports = {
  getAll,
  create,
  update,
  remove
};
