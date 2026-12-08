const express = require('express');
const Doctor = require('../models/Doctor');
const cache = require('../cache/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors  (public, cached 60s)
router.get('/', asyncHandler(async (req, res) => {
  const cached = cache.get(CACHE_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json(cached);
  }
  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  const payload = { success: true, count: doctors.length, doctors };
  cache.set(CACHE_KEY, payload);
  res.set('X-Cache', 'MISS');
  res.status(200).json(payload);
}));

// PATCH /api/v1/doctors/:id  (doctor) toggle isAvailable, then invalidate cache
router.patch('/:id', authGuard, authorize('doctor'), asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ _id: req.params.id, userId: req.user.id });
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
  doctor.isAvailable =
    typeof req.body?.isAvailable === 'boolean' ? req.body.isAvailable : !doctor.isAvailable;
  await doctor.save();
  cache.del(CACHE_KEY);
  res.status(200).json({ success: true, doctor });
}));

module.exports = router;
