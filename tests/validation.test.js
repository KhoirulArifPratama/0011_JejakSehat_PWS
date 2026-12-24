const test = require("node:test");
const assert = require("node:assert/strict");

// Modul murni: tidak memerlukan database maupun jaringan.
const {
  validDate,
  validPhone,
  validEmail,
  cleanString,
  isNonEmptyString,
  isPositiveInt
} = require("../utils/validation");

const day = 24 * 60 * 60 * 1000;
const iso = ms => new Date(ms).toISOString().slice(0, 10);

test("validDate menerima tanggal kosong, masa lalu, dan hari ini", () => {
  assert.equal(validDate(""), true);
  assert.equal(validDate(null), true);
  assert.equal(validDate(undefined), true);
  assert.equal(validDate("2020-02-29"), true);
  assert.equal(validDate(iso(Date.now())), true);
});

test("validDate menolak format salah, tanggal mustahil, dan masa depan", () => {
  assert.equal(validDate("2024-1-1"), false);
  assert.equal(validDate("01-01-2024"), false);
  assert.equal(validDate("2024-02-30"), false);
  assert.equal(validDate("bukan tanggal"), false);
  assert.equal(validDate(20240101), false);
  assert.equal(validDate(iso(Date.now() + day)), false);
});

test("validPhone menerima angka dengan spasi, plus, dan strip", () => {
  assert.equal(validPhone(""), true);
  assert.equal(validPhone(undefined), true);
  assert.equal(validPhone("08123456789"), true);
  assert.equal(validPhone("+62 812-3456-789"), true);
});

test("validPhone menolak karakter selain angka dan pemisah", () => {
  assert.equal(validPhone("0812abc"), false);
  assert.equal(validPhone("(021) 555"), false);
});

test("validEmail menerima email wajar", () => {
  assert.equal(validEmail("pasien@jejaksehat.local"), true);
  assert.equal(validEmail("  Admin@JejakSehat.ID  "), true);
});

test("validEmail menolak format tanpa domain atau bukan string", () => {
  assert.equal(validEmail("pasien"), false);
  assert.equal(validEmail("pasien@"), false);
  assert.equal(validEmail("pasien@localhost"), false);
  assert.equal(validEmail("a b@c.d"), false);
  assert.equal(validEmail(null), false);
});

test("cleanString merapikan spasi dan menolak nilai non-string", () => {
  assert.equal(cleanString("  Budi  "), "Budi");
  assert.equal(cleanString(null), "");
  assert.equal(cleanString(123), "");
  assert.equal(cleanString(undefined), "");
});

test("isNonEmptyString memeriksa string berisi", () => {
  assert.equal(isNonEmptyString("a"), true);
  assert.equal(isNonEmptyString("   "), false);
  assert.equal(isNonEmptyString(null), false);
});

test("isPositiveInt hanya menerima bilangan bulat positif", () => {
  assert.equal(isPositiveInt(1), true);
  assert.equal(isPositiveInt("12"), true);
  assert.equal(isPositiveInt(0), false);
  assert.equal(isPositiveInt(-3), false);
  assert.equal(isPositiveInt("1.5"), false);
  assert.equal(isPositiveInt("abc"), false);
  assert.equal(isPositiveInt("1 OR 1=1"), false);
});
