const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "ADMIN") return next();

  return res.status(403).json({
    message: "Akses Admin diperlukan"
  });
};

const patientOnly = (req, res, next) => {
  if (req.user && req.user.role === "PASIEN") return next();

  return res.status(403).json({
    message: "Akses data medis hanya untuk pasien"
  });
};

module.exports = {
  adminOnly,
  patientOnly
};
