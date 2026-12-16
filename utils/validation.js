// Aturan validasi murni agar mudah diuji tanpa koneksi database.
// Diadaptasi dari backend JejakSehat (src/validation.js) tanpa mengubah perilakunya.

const validDate = value => {
  if (!value) return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date <= new Date();
};

const validPhone = value => !value || /^[0-9 +\-]+$/.test(value);

const validEmail = value =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const cleanString = value => (typeof value === "string" ? value.trim() : "");

const isNonEmptyString = value => typeof value === "string" && value.trim().length > 0;

const isPositiveInt = value => /^\d+$/.test(String(value)) && Number(value) > 0;

module.exports = {
  validDate,
  validPhone,
  validEmail,
  cleanString,
  isNonEmptyString,
  isPositiveInt
};
