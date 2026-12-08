export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
export const VISIT_TYPES = ['in-person', 'video'];
export const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Same rule as the server: video visit = 80% of fee, rounded to nearest rupee
export const computeFee = (consultationFee, visitType) =>
  visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;

export const formatDate = (value) => {
  const d = new Date(value);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
};
