const express = require("express");
const router = express.Router();
const asyncRoute = require("../utils/asyncRoute");
const authMiddleware = require("../middleware/authMiddleware");
const { adminOnly, patientOnly } = require("../middleware/roleMiddleware");

const authController = require("../controller/authController");
const anggotaController = require("../controller/anggotaController");
const riwayatController = require("../controller/riwayatController");
const kunjunganController = require("../controller/kunjunganController");
const dokumenController = require("../controller/dokumenController");
const faskesController = require("../controller/faskesController");

// Autentikasi
router.post("/auth/register", asyncRoute(authController.register));
router.post("/auth/login", asyncRoute(authController.login));
router.post("/auth/refresh", asyncRoute(authController.refresh));
router.post("/auth/logout", authMiddleware, asyncRoute(authController.logout));
router.get("/auth/me", authMiddleware, asyncRoute(authController.me));

// Data medis (khusus PASIEN, dibatasi kepemilikan user_id)
router.get("/anggota", authMiddleware, patientOnly, asyncRoute(anggotaController.getAll));
router.post("/anggota", authMiddleware, patientOnly, asyncRoute(anggotaController.create));
router.put("/anggota/:id", authMiddleware, patientOnly, asyncRoute(anggotaController.update));
router.delete("/anggota/:id", authMiddleware, patientOnly, asyncRoute(anggotaController.remove));

router.get("/riwayat", authMiddleware, patientOnly, asyncRoute(riwayatController.getAll));
router.post("/riwayat", authMiddleware, patientOnly, asyncRoute(riwayatController.create));
router.put("/riwayat/:id", authMiddleware, patientOnly, asyncRoute(riwayatController.update));
router.delete("/riwayat/:id", authMiddleware, patientOnly, asyncRoute(riwayatController.remove));

router.get("/kunjungan", authMiddleware, patientOnly, asyncRoute(kunjunganController.getAll));
router.post("/kunjungan", authMiddleware, patientOnly, asyncRoute(kunjunganController.create));
router.put("/kunjungan/:id", authMiddleware, patientOnly, asyncRoute(kunjunganController.update));
router.delete("/kunjungan/:id", authMiddleware, patientOnly, asyncRoute(kunjunganController.remove));

router.get("/dokumen", authMiddleware, patientOnly, asyncRoute(dokumenController.getAll));
router.post("/dokumen", authMiddleware, patientOnly, asyncRoute(dokumenController.create));
router.put("/dokumen/:id", authMiddleware, patientOnly, asyncRoute(dokumenController.update));
router.delete("/dokumen/:id", authMiddleware, patientOnly, asyncRoute(dokumenController.remove));

// Faskes: semua role boleh melihat, hanya ADMIN yang boleh mengubah
router.get("/faskes", authMiddleware, asyncRoute(faskesController.getAll));
router.post("/faskes", authMiddleware, adminOnly, asyncRoute(faskesController.create));
router.put("/faskes/:id", authMiddleware, adminOnly, asyncRoute(faskesController.update));
router.delete("/faskes/:id", authMiddleware, adminOnly, asyncRoute(faskesController.remove));

module.exports = router;
