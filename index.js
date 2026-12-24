require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const { connectDatabase } = require("./config/db");
const { assertSecrets } = require("./utils/token");

// Gagal cepat bila secret JWT belum diisi dengan benar.
assertSecrets();

const app = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Dokumentasi, aset UI chatbot, dan health check dapat diakses tanpa login
// dan tanpa menunggu koneksi database.
app.use(require("./docs/swagger"));
app.use(express.static(path.join(__dirname, "public"), { index: false }));
app.get(["/chat", "/chat/", "/chatbot"], (req, res) => {
  res.sendFile(path.join(__dirname, "public", "chat.html"));
});

app.get("/", (req, res) => {
  res.json({
    service: "JejakSehat API",
    status: "ok",
    message: "Backend aktif",
    health: "/api/health",
    docs: "/api-docs",
    chatbot: "/chat"
  });
});

app.get("/api/health", (req, res) => {
  res.json({ service: "JejakSehat API", status: "ok" });
});

// Chatbot ditempatkan sebelum middleware database agar pertanyaan umum tetap
// terjawab walau database belum siap. Jawaban personal memakai data bila tersedia.
app.use("/api/chat", require("./routes/chat"));

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }

      await databasePromise;
      databaseReady = true;
    }

    next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);

    databasePromise = null;

    return res.status(500).json({
      message: "Database initialization failed."
    });
  }
});

app.use("/api", require("./routes/api"));

app.use((req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan" });
});

// Error handler terpusat: detail error hanya dicatat di server.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Format JSON tidak valid" });
  }

  console.error(err);

  return res.status(500).json({ message: "Terjadi kesalahan server" });
});

// Server lokal. Di Vercel, app diekspor sebagai serverless function.
if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;

  app.listen(port, () => {
    console.log(`JejakSehat API berjalan di http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
    console.log(`Chatbot UI: http://localhost:${port}/chat`);
  });
}

module.exports = app;
