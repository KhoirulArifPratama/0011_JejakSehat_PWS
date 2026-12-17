const jwt = require("jsonwebtoken");

// Dipakai endpoint chatbot: token bersifat opsional.
// Token valid mengisi req.user, token tidak ada/tidak valid tetap lanjut sebagai tamu.
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const [scheme, token] = authHeader.split(" ");

    if (scheme === "Bearer" && token) {
      try {
        req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      } catch (error) {
        req.user = null;
      }
    }
  }

  return next();
};

module.exports = optionalAuth;
