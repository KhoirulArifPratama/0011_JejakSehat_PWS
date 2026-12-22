const express = require("express");
const asyncRoute = require("../utils/asyncRoute");
const optionalAuth = require("../middleware/optionalAuth");
const authMiddleware = require("../middleware/authMiddleware");
const createChatRateLimit = require("../middleware/chatRateLimit");
const chatController = require("../controller/chatController");

const router = express.Router();
const chatRateLimit = createChatRateLimit();

// Endpoint publik (token opsional untuk jawaban personal)
router.get("/suggestions", optionalAuth, chatController.getSuggestions);
router.post("/", optionalAuth, chatRateLimit, asyncRoute(chatController.chat));

// Riwayat chat wajib login
router.get("/history", authMiddleware, asyncRoute(chatController.history));
router.delete("/history", authMiddleware, asyncRoute(chatController.clearHistory));

module.exports = router;
