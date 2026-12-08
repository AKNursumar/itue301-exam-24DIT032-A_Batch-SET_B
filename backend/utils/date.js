// Normalise any date input to midnight UTC so same-day bookings compare equal
function normalizeDate(input) {
  if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== input) return null;
  d.setUTCHours(0, 0, 0, 0);
  return d;
}
function todayUTC() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}
module.exports = { normalizeDate, todayUTC };
