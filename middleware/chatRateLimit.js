// Rate limit sederhana in-memory untuk endpoint chatbot.
// Cukup untuk demo satu instance; di serverless hitungan dapat di-reset saat cold start.
function createChatRateLimit(options = {}) {
  const windowMs = options.windowMs || 60 * 1000;
  const max = options.max || Number(process.env.CHAT_RATE_LIMIT_MAX || 30);
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        message: "Terlalu banyak pesan. Coba lagi sebentar lagi."
      });
    }

    return next();
  };
}

module.exports = createChatRateLimit;
