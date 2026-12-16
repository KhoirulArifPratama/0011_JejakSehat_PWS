const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "7d";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function assertSecrets() {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (
    !accessSecret ||
    !refreshSecret ||
    accessSecret.startsWith("ganti_") ||
    refreshSecret.startsWith("ganti_")
  ) {
    throw new Error("JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET wajib diisi dengan secret yang aman");
  }
}

const hashToken = token => crypto.createHash("sha256").update(token).digest("hex");

const accessToken = user =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );

const refreshToken = user =>
  jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_TTL }
  );

module.exports = {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  REFRESH_TOKEN_TTL_MS,
  assertSecrets,
  hashToken,
  accessToken,
  refreshToken
};
