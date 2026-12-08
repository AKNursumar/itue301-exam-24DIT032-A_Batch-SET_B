// Fee rule: doctor's consultationFee, or 80% of it for a video visit (nearest rupee)
module.exports = function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
};
