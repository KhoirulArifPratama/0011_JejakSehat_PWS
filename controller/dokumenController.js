const { Op } = require("sequelize");
const db = require("../models");
const {
  validDate,
  cleanString,
  isPositiveInt
} = require("../utils/validation");

const DokumenMedis = db.DokumenMedis;
const Kunjungan = db.Kunjungan;
const AnggotaKeluarga = db.AnggotaKeluarga;

const MIME_TYPES = ["image/jpeg", "image/png"];
const MAX_SIZE_KB = 5120;

function serializeDokumen(row) {
  const plain = row.toJSON();

  return {
    id: plain.id,
    kunjungan_id: plain.kunjungan_id,
    judul: plain.judul,
    jenis: plain.jenis,
    nama_berkas: plain.nama_berkas,
    mime_type: plain.mime_type,
    ukuran_kb: plain.ukuran_kb,
    tanggal_dokumen: plain.tanggal_dokumen,
    catatan: plain.catatan
  };
}

function findOwnedDokumen(id, userId) {
  return DokumenMedis.findOne({
    where: { id },
    include: [
      {
        model: Kunjungan,
        as: "kunjungan",
        attributes: ["id"],
        required: true,
        include: [
          {
            model: AnggotaKeluarga,
            as: "anggota",
            attributes: [],
            required: true,
            where: { user_id: userId }
          }
        ]
      }
    ]
  });
}

async function getAll(req, res) {
  const q = cleanString(req.query.q || "");

  const rows = await DokumenMedis.findAll({
    where: q ? { judul: { [Op.iLike]: `%${q}%` } } : {},
    include: [
      {
        model: Kunjungan,
        as: "kunjungan",
        attributes: [],
        required: true,
        include: [
          {
            model: AnggotaKeluarga,
            as: "anggota",
            attributes: [],
            required: true,
            where: { user_id: req.user.id }
          }
        ]
      }
    ],
    order: [["id", "ASC"]]
  });

  return res.json(rows.map(serializeDokumen));
}

async function create(req, res) {
  const body = req.body || {};
  const {
    kunjungan_id,
    judul,
    jenis,
    nama_berkas,
    mime_type,
    ukuran_kb
  } = body;

  if (!kunjungan_id || !judul || !jenis || !nama_berkas || !mime_type || !ukuran_kb) {
    return res.status(422).json({ message: "Metadata dokumen belum lengkap" });
  }

  if (!MIME_TYPES.includes(mime_type) || Number(ukuran_kb) > MAX_SIZE_KB) {
    return res.status(422).json({
      message: "Dokumen harus JPG/PNG dan maksimal 5 MB"
    });
  }

  if (!Number.isInteger(Number(ukuran_kb)) || Number(ukuran_kb) <= 0) {
    return res.status(422).json({ message: "Ukuran dokumen tidak valid" });
  }

  if (!validDate(body.tanggal_dokumen)) {
    return res.status(422).json({ message: "Tanggal dokumen tidak boleh di masa depan" });
  }

  const kunjungan = await Kunjungan.findOne({
    where: { id: kunjungan_id },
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

  if (!kunjungan) {
    return res.status(404).json({ message: "Kunjungan tidak ditemukan" });
  }

  const values = {
    kunjungan_id: kunjungan.id,
    judul: cleanString(judul),
    jenis: cleanString(jenis),
    nama_berkas: cleanString(nama_berkas),
    mime_type,
    ukuran_kb: Number(ukuran_kb),
    tanggal_dokumen: body.tanggal_dokumen || null,
    catatan: typeof body.catatan === "string" && body.catatan !== "" ? body.catatan : null
  };

  const dokumen = await DokumenMedis.create(values);

  return res.status(201).json({
    id: dokumen.id,
    ...values
  });
}

async function update(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Dokumen tidak ditemukan" });
  }

  const body = req.body || {};
  const judul = cleanString(body.judul);
  const jenis = cleanString(body.jenis);

  if (!judul || !jenis) {
    return res.status(422).json({ message: "Judul dan jenis dokumen wajib diisi" });
  }

  if (!validDate(body.tanggal_dokumen)) {
    return res.status(422).json({ message: "Tanggal dokumen tidak boleh di masa depan" });
  }

  const dokumen = await findOwnedDokumen(id, req.user.id);

  if (!dokumen) {
    return res.status(404).json({ message: "Dokumen tidak ditemukan" });
  }

  await dokumen.update({
    judul,
    jenis,
    tanggal_dokumen: body.tanggal_dokumen || null,
    catatan: typeof body.catatan === "string" && body.catatan !== "" ? body.catatan : null
  });

  return res.json({ message: "Dokumen diperbarui" });
}

async function remove(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Dokumen tidak ditemukan" });
  }

  const dokumen = await findOwnedDokumen(id, req.user.id);

  if (!dokumen) {
    return res.status(404).json({ message: "Dokumen tidak ditemukan" });
  }

  await dokumen.destroy();

  return res.status(204).end();
}

module.exports = {
  getAll,
  create,
  update,
  remove
};
