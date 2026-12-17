const jwt = require("jsonwebtoken");

// Middleware proteksi endpoint: wajib header Authorization: Bearer <access_token>.
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Authorization Bearer token wajib diisi"
      });
    }

    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({
        message: "Authorization Bearer token wajib diisi"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    req.user = decoded;

    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Access token tidak valid atau kedaluwarsa"
    });
  }
};

module.exports = authMiddleware;
