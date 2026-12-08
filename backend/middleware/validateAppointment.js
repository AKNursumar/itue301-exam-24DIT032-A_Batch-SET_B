const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../constants');
const { normalizeDate, todayUTC } = require('../utils/date');

// Pure request validation: runs BEFORE any database call
module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot } = req.body || {};
  const visitType = (req.body && req.body.visitType) || 'in-person';
  const errors = [];

  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId) || !/^[a-f\d]{24}$/i.test(doctorId)) {
    errors.push('doctorId must be a valid ObjectId');
  }
  const d = normalizeDate(date);
  if (!d) errors.push('date must be a valid date');
  else if (d < todayUTC()) errors.push('date cannot be in the past');
  if (!TIME_SLOTS.includes(timeSlot)) errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  if (!VISIT_TYPES.includes(visitType)) errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }
  req.body.date = d;
  req.body.visitType = visitType;
  next();
};
