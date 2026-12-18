const { Op } = require("sequelize");
const db = require("../models");
const {
  validDate,
  cleanString,
  isPositiveInt
} = require("../utils/validation");

const AnggotaKeluarga = db.AnggotaKeluarga;

function parseAnggotaPayload(body = {}) {
  const namaLengkap = cleanString(body.nama_lengkap);
  const hubungan = cleanString(body.hubungan);

  if (namaLengkap.length < 2 || !hubungan) {
    return { error: "Nama dan hubungan wajib diisi" };
  }

  if (!validDate(body.tanggal_lahir)) {
    return { error: "Tanggal lahir tidak boleh di masa depan" };
  }

  if (
    body.tinggi_cm != null &&
    body.tinggi_cm !== "" &&
    (!Number.isInteger(Number(body.tinggi_cm)) ||
      Number(body.tinggi_cm) < 30 ||
      Number(body.tinggi_cm) > 250)
  ) {
    return { error: "Tinggi harus 30 sampai 250 cm" };
  }

  if (
    body.berat_kg != null &&
    body.berat_kg !== "" &&
    (!Number.isFinite(Number(body.berat_kg)) ||
      Number(body.berat_kg) < 1 ||
      Number(body.berat_kg) > 300)
  ) {
    return { error: "Berat harus 1 sampai 300 kg" };
  }

  const jenisKelamin = body.jenis_kelamin || null;
  if (jenisKelamin && !["L", "P"].includes(jenisKelamin)) {
    return { error: "Jenis kelamin harus L atau P" };
  }

  const tinggi =
    body.tinggi_cm == null || body.tinggi_cm === "" ? null : Number(body.tinggi_cm);
  const berat =
    body.berat_kg == null || body.berat_kg === "" ? null : Number(body.berat_kg);

  return {
    values: {
      nama_lengkap: namaLengkap,
      hubungan,
      tanggal_lahir: body.tanggal_lahir || null,
      jenis_kelamin: jenisKelamin,
      golongan_darah: cleanString(body.golongan_darah) || null,
      tinggi_cm: tinggi,
      berat_kg: berat,
      catatan: typeof body.catatan === "string" && body.catatan !== "" ? body.catatan : null
    }
  };
}

async function getAll(req, res) {
  const q = cleanString(req.query.q || "");

  const anggota = await AnggotaKeluarga.findAll({
    where: {
      user_id: req.user.id,
      nama_lengkap: { [Op.iLike]: `%${q}%` }
    },
    order: [["id", "ASC"]]
  });

  return res.json(anggota);
}

async function create(req, res) {
  const parsed = parseAnggotaPayload(req.body);

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const anggota = await AnggotaKeluarga.create({
    user_id: req.user.id,
    ...parsed.values
  });

  return res.status(201).json({
    id: anggota.id,
    ...parsed.values
  });
}

async function update(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  const parsed = parseAnggotaPayload(req.body);

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const [affected] = await AnggotaKeluarga.update(parsed.values, {
    where: { id, user_id: req.user.id }
  });

  if (!affected) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  return res.json({ message: "Anggota diperbarui" });
}

async function remove(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  const deleted = await AnggotaKeluarga.destroy({
    where: { id, user_id: req.user.id }
  });

  if (!deleted) {
    return res.status(404).json({ message: "Anggota tidak ditemukan" });
  }

  return res.status(204).end();
}

module.exports = {
  getAll,
  create,
  update,
  remove
};
