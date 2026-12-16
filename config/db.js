const db = require("../models");

let ready = false;
let connecting = null;

async function connectDatabase() {
  if (ready) return;

  if (!connecting) {
    connecting = (async () => {
      try {
        await db.sequelize.authenticate();
        console.log("Database connected successfully");

        // Tabel dibuat otomatis bila belum ada. Untuk production disarankan
        // menjalankan schema.sql di Supabase SQL Editor lebih dulu.
        await db.sequelize.sync();
        console.log("Database synchronized");

        ready = true;
      } catch (err) {
        console.error("Database connection failed:", err.message);
        throw err;
      } finally {
        connecting = null;
      }
    })();
  }

  await connecting;
}

function isDatabaseReady() {
  return ready;
}

module.exports = {
  connectDatabase,
  isDatabaseReady
};
