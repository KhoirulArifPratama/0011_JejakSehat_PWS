const { Op } = require("sequelize");
const db = require("../models");
const { isDatabaseReady } = require("../config/db");
const chatEngine = require("./chatEngine");
const llmService = require("./llmService");

const AnggotaKeluarga = db.AnggotaKeluarga;
const RiwayatKesehatan = db.RiwayatKesehatan;
const Kunjungan = db.Kunjungan;
const Faskes = db.Faskes;
const ChatMessage = db.ChatMessage;

async function loadSummaryData(userId) {
  const [anggota, riwayat, kunjungan] = await Promise.all([
    AnggotaKeluarga.findAll({
      where: { user_id: userId },
      attributes: ["id", "nama_lengkap", "hubungan"],
      order: [["id", "ASC"]]
    }),
    RiwayatKesehatan.findAll({
      include: [
        {
          model: AnggotaKeluarga,
          as: "anggota",
          attributes: [],
          required: true,
          where: { user_id: userId }
        }
      ],
      attributes: ["id", "kategori", "nama", "status"],
      order: [["id", "ASC"]]
    }),
    Kunjungan.findAll({
      include: [
        {
          model: AnggotaKeluarga,
          as: "anggota",
          attributes: [],
          required: true,
          where: { user_id: userId }
        },
        {
          model: Faskes,
          as: "faskes",
          attributes: ["nama", "kota"],
          required: true
        }
      ],
      attributes: [
        "id",
        "anggota_id",
        "tanggal_kunjungan",
        "diagnosis",
        "keluhan"
      ],
      order: [
        ["tanggal_kunjungan", "DESC"],
        ["id", "DESC"]
      ],
      limit: 5
    })
  ]);

  return { anggota, riwayat, kunjungan };
}

async function loadFaskes(keyword) {
  const q = String(keyword || "").trim();
  const where = q
    ? {
        [Op.or]: [
          { nama: { [Op.iLike]: `%${q}%` } },
          { kota: { [Op.iLike]: `%${q}%` } },
          { jenis: { [Op.iLike]: `%${q}%` } }
        ]
      }
    : {};

  return Faskes.findAll({
    where,
    order: [["nama", "ASC"]],
    limit: 10
  });
}

async function persistMessages(entries) {
  if (!isDatabaseReady()) return;

  try {
    await ChatMessage.bulkCreate(entries);
  } catch (error) {
    console.warn("Gagal menyimpan riwayat chat:", error.message);
  }
}

async function resolveDataReply(base, { message, user }) {
  if (!isDatabaseReady()) {
    return {
      ...base,
      reply:
        "Database sedang belum siap, jadi saya belum bisa membaca data Anda. Coba lagi beberapa saat lagi atau buka menu di aplikasi.",
      source: "rule"
    };
  }

  try {
    if (base.needsData === "summary") {
      const data = await loadSummaryData(user.id);
      // Payload JWT hanya berisi id & role, jadi nama pengguna diambil dari database.
      const profile =
        (await db.User.findByPk(user.id, {
          attributes: ["id", "nama", "email", "role"]
        })) || user;

      return { ...chatEngine.formatSummaryReply({ user: profile, data }), source: "rule" };
    }

    if (base.needsData === "faskes_search") {
      const rows = await loadFaskes(base.faskesQuery);
      return { ...chatEngine.formatFaskesReply(base.faskesQuery, rows), source: "rule" };
    }
  } catch (error) {
    console.error("Gagal memuat data chatbot:", error.message);
    return {
      ...base,
      reply:
        "Maaf, saya gagal membaca data Anda saat ini. Silakan coba lagi beberapa saat lagi.",
      source: "rule"
    };
  }

  return base;
}

/**
 * Menangani satu pesan pengguna: deteksi intent -> jawab -> simpan riwayat (best effort).
 */
async function handleMessage({ message, sessionId, user = null }) {
  const startedAt = new Date();
  const ruleResult = chatEngine.createReply({ message, user });
  let result;

  if (ruleResult.needsData) {
    result = await resolveDataReply(ruleResult, { message, user });
  } else if (ruleResult.intent === "fallback" && llmService.isEnabled()) {
    const llmReply = await llmService.askLlm({ message, user });

    if (llmReply) {
      result = {
        intent: "llm_general",
        reply: llmReply,
        suggestions: chatEngine.getSuggestions(user),
        source: "llm"
      };
    } else {
      result = { ...ruleResult, source: "rule" };
    }
  } else {
    result = { ...ruleResult, source: "rule" };
  }

  const reply = result.reply || chatEngine.createReply({ message: "halo", user }).reply;

  await persistMessages([
    {
      user_id: user ? user.id : null,
      session_id: sessionId,
      role: "user",
      message,
      intent: result.intent
    },
    {
      user_id: user ? user.id : null,
      session_id: sessionId,
      role: "assistant",
      message: reply,
      intent: result.intent
    }
  ]);

  return {
    reply,
    intent: result.intent,
    suggestions: result.suggestions || chatEngine.getSuggestions(user),
    source: result.source || "rule",
    session_id: sessionId,
    created_at: startedAt.toISOString()
  };
}

module.exports = {
  handleMessage
};
