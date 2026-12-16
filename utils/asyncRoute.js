// Membungkus handler async agar rejection diteruskan ke error handler Express.
const asyncRoute = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncRoute;
