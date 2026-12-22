const crypto = require("node:crypto");
const db = require("../models");
const { isDatabaseReady } = require("../config/db");
const chatEngine = require("../services/chatEngine");
const chatService = require("../services/chatService");

const ChatMessage = db.ChatMessage;

const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_MESSAGE_LENGTH = 500;

function getSuggestions(req, res) {
  return res.json({
    suggestions: chatEngine.getSuggestions(req.user || null)
  });
}

async function chat(req, res) {
  const body = req.body || {};
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return res.status(422).json({
      message: `Pesan wajib diisi (1-${MAX_MESSAGE_LENGTH} karakter)`
    });
  }

  let sessionId = body.session_id;

  if (sessionId !== undefined && sessionId !== null && sessionId !== "") {
    if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) {
      return res.status(422).json({
        message: "session_id tidak valid (8-64 karakter huruf, angka, - atau _)"
      });
    }
  } else {
    sessionId = crypto.randomUUID();
  }

  const result = await chatService.handleMessage({
    message,
    sessionId,
    user: req.user || null
  });

  return res.json(result);
}

async function history(req, res) {
  if (!isDatabaseReady()) {
    return res.status(503).json({ message: "Database belum siap" });
  }

  const where = { user_id: req.user.id };
  const sessionId = req.query.session_id;

  if (sessionId !== undefined && sessionId !== "") {
    if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) {
      return res.status(422).json({ message: "session_id tidak valid" });
    }
    where.session_id = sessionId;
  }

  const rows = await ChatMessage.findAll({
    where,
    order: [
      ["created_at", "ASC"],
      ["id", "ASC"]
    ],
    limit: 100
  });

  return res.json({
    messages: rows.map(row => ({
      id: row.id,
      session_id: row.session_id,
      role: row.role,
      message: row.message,
      intent: row.intent,
      created_at: row.created_at
    }))
  });
}

async function clearHistory(req, res) {
  if (!isDatabaseReady()) {
    return res.status(503).json({ message: "Database belum siap" });
  }

  const where = { user_id: req.user.id };

  if (req.query.session_id) {
    if (
      typeof req.query.session_id !== "string" ||
      !SESSION_ID_PATTERN.test(req.query.session_id)
    ) {
      return res.status(422).json({ message: "session_id tidak valid" });
    }
    where.session_id = req.query.session_id;
  }

  await ChatMessage.destroy({ where });

  return res.json({ message: "Riwayat chat dihapus" });
}

module.exports = {
  getSuggestions,
  chat,
  history,
  clearHistory
};
