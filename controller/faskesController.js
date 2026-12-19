const { Op, fn, col, where: sqlWhere } = require("sequelize");
const db = require("../models");
const {
  validPhone,
  cleanString,
  isPositiveInt
} = require("../utils/validation");

const Faskes = db.Faskes;
const Kunjungan = db.Kunjungan;

function parseFaskesPayload(body = {}) {
  const nama = cleanString(body.nama);
  const jenis = cleanString(body.jenis);
  const telepon = body.telepon ? cleanString(body.telepon) : null;

  if (!nama || !jenis) {
    return { error: "Nama dan jenis wajib diisi" };
  }

  if (!validPhone(telepon)) {
    return { error: "Format telepon tidak valid" };
  }

  return {
    values: {
      nama,
      jenis,
      alamat: cleanString(body.alamat) || null,
      kota: cleanString(body.kota) || null,
      telepon: telepon || null
    }
  };
}

async function findDuplicate(nama, kota, excludeId = null) {
  const conditions = [
    sqlWhere(fn("LOWER", col("nama")), nama.toLowerCase()),
    sqlWhere(fn("LOWER", fn("COALESCE", col("kota"), "")), (kota || "").toLowerCase())
  ];

  if (excludeId) {
    conditions.push({ id: { [Op.ne]: excludeId } });
  }

  return Faskes.findOne({ where: { [Op.and]: conditions } });
}

async function getAll(req, res) {
  const q = cleanString(req.query.q || "");
  const jenis = cleanString(req.query.jenis || "");
  const where = {};

  if (q) {
    const like = `%${q}%`;
    where[Op.or] = [
      { nama: { [Op.iLike]: like } },
      { kota: { [Op.iLike]: like } }
    ];
  }

  if (jenis) {
    where.jenis = jenis;
  }

  const rows = await Faskes.findAll({
    where,
    order: [["id", "ASC"]]
  });

  return res.json(rows);
}

async function create(req, res) {
  const parsed = parseFaskesPayload(req.body);

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const dupe = await findDuplicate(parsed.values.nama, parsed.values.kota);

  if (dupe) {
    return res.status(409).json({
      message: "Faskes dengan nama dan kota tersebut sudah terdaftar"
    });
  }

  const faskes = await Faskes.create(parsed.values);

  return res.status(201).json({
    id: faskes.id,
    ...parsed.values
  });
}

async function update(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Faskes tidak ditemukan" });
  }

  const parsed = parseFaskesPayload(req.body);

  if (parsed.error) {
    return res.status(422).json({ message: parsed.error });
  }

  const faskes = await Faskes.findByPk(id);

  if (!faskes) {
    return res.status(404).json({ message: "Faskes tidak ditemukan" });
  }

  const dupe = await findDuplicate(parsed.values.nama, parsed.values.kota, id);

  if (dupe) {
    return res.status(409).json({
      message: "Faskes dengan nama dan kota tersebut sudah terdaftar"
    });
  }

  await faskes.update(parsed.values);

  return res.json({ message: "Faskes diperbarui" });
}

async function remove(req, res) {
  const { id } = req.params;

  if (!isPositiveInt(id)) {
    return res.status(404).json({ message: "Faskes tidak ditemukan" });
  }

  const faskes = await Faskes.findByPk(id);

  if (!faskes) {
    return res.status(404).json({ message: "Faskes tidak ditemukan" });
  }

  const used = await Kunjungan.count({ where: { faskes_id: id } });

  if (used > 0) {
    return res.status(409).json({
      message: "Faskes masih digunakan oleh kunjungan"
    });
  }

  await faskes.destroy();

  return res.status(204).end();
}

module.exports = {
  getAll,
  create,
  update,
  remove
};
