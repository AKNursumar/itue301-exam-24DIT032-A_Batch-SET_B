// Normalise any date input to midnight UTC so same-day bookings compare equal
function normalizeDate(input) {
  if (typeof input !== 'string' || !input.trim()) return null;
  const trimmed = input.trim();
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed) && d.toISOString().slice(0, 10) !== trimmed) {
    return null;
  }
  d.setUTCHours(0, 0, 0, 0);
  return d;
}
function todayUTC() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}
module.exports = { normalizeDate, todayUTC };
