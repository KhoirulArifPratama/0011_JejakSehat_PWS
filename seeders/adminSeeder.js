/*
 * Seeder akun ADMIN.
 * Jalankan: npm run seed:admin
 * Env: ADMIN_EMAIL, ADMIN_PASSWORD (lihat .env.example)
 */
require("dotenv").config();

const bcrypt = require("bcryptjs");
const db = require("../models");
const { validEmail, cleanString } = require("../utils/validation");

async function seedAdmin() {
  const email = cleanString(process.env.ADMIN_EMAIL || "admin@jejaksehat.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin12345";
  const nama = cleanString(process.env.ADMIN_NAME || "Admin JejakSehat");

  if (!validEmail(email)) {
    throw new Error("ADMIN_EMAIL tidak valid");
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD minimal 8 karakter");
  }

  await db.sequelize.authenticate();
  await db.sequelize.sync();

  const password_hash = await bcrypt.hash(password, 10);
  const existing = await db.User.findOne({ where: { email } });

  if (existing) {
    await existing.update({ nama, password_hash, role: "ADMIN" });
    console.log(`Akun ADMIN diperbarui: ${email}`);
  } else {
    await db.User.create({ nama, email, password_hash, role: "ADMIN" });
    console.log(`Akun ADMIN dibuat: ${email}`);
  }
}

seedAdmin()
  .then(async () => {
    await db.sequelize.close();
    process.exit(0);
  })
  .catch(async error => {
    console.error("Gagal membuat akun admin:", error.message);
    try {
      await db.sequelize.close();
    } catch (closeError) {
      /* abaikan */
    }
    process.exit(1);
  });
