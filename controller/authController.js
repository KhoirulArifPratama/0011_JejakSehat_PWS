const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../models");
const {
  validEmail,
  cleanString
} = require("../utils/validation");
const {
  accessToken,
  refreshToken,
  hashToken,
  REFRESH_TOKEN_TTL_MS
} = require("../utils/token");

const User = db.User;
const RefreshToken = db.RefreshToken;

async function register(req, res) {
  const body = req.body || {};
  const nama = cleanString(body.nama);
  const email = cleanString(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (nama.length < 3 || !validEmail(email) || password.length < 8) {
    return res.status(422).json({
      message: "Nama minimal 3 karakter, email valid, dan password minimal 8 karakter"
    });
  }

  const existing = await User.findOne({ where: { email } });

  if (existing) {
    return res.status(409).json({
      message: "Email sudah terdaftar"
    });
  }

  const password_hash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await User.create({
      nama,
      email,
      password_hash,
      role: "PASIEN"
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }
    throw error;
  }

  return res.status(201).json({
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role
  });
}

async function login(req, res) {
  const body = req.body || {};
  const email = cleanString(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!validEmail(email)) {
    return res.status(422).json({ message: "Format email tidak valid" });
  }

  if (password.length < 8) {
    return res.status(422).json({ message: "Password minimal 8 karakter" });
  }

  const user = await User.findOne({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Email atau password salah" });
  }

  const refresh = refreshToken(user);

  await RefreshToken.create({
    user_id: user.id,
    token_hash: hashToken(refresh),
    expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    revoked: false
  });

  return res.json({
    access_token: accessToken(user),
    refresh_token: refresh,
    user: {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role
    }
  });
}

async function refresh(req, res) {
  const token = req.body && req.body.refresh_token;

  if (!token || typeof token !== "string") {
    return res.status(401).json({ message: "Refresh token wajib diisi" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    return res.status(401).json({
      message: "Refresh token kedaluwarsa atau tidak valid"
    });
  }

  const stored = await RefreshToken.findOne({
    where: {
      token_hash: hashToken(token),
      revoked: false
    },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "nama", "email", "role"]
      }
    ]
  });

  if (
    !stored ||
    !stored.user ||
    stored.user_id !== Number(payload.id) ||
    new Date(stored.expires_at).getTime() <= Date.now()
  ) {
    return res.status(401).json({ message: "Refresh token tidak valid" });
  }

  return res.json({
    access_token: accessToken(stored.user)
  });
}

async function logout(req, res) {
  await RefreshToken.update(
    { revoked: true },
    { where: { user_id: req.user.id } }
  );

  return res.json({ message: "Logout berhasil" });
}

async function me(req, res) {
  const user = await User.findByPk(req.user.id, {
    attributes: ["id", "nama", "email", "role"]
  });

  if (!user) {
    return res.status(401).json({ message: "Pengguna tidak ditemukan" });
  }

  return res.json(user);
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me
};
