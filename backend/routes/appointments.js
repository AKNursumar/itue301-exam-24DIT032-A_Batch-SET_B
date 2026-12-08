const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const asyncHandler = require('../utils/asyncHandler');
const computeFee = require('../utils/fee');
const { STATUS_FLOW } = require('../constants');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const makeAppointmentNo = () =>
  'MS' + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, '0');

// GET /api/v1/appointments/doctor (doctor)
router.get('/doctor', authGuard, authorize('doctor'), asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user.id })
    .select('name specialization consultationFee isAvailable');
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'No doctor profile is linked to this account' });
  }

  const appointments = await Appointment.find({ doctorId: doctor._id })
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name email phone');
  res.status(200).json({ success: true, doctor, count: appointments.length, appointments });
}));

// POST /api/v1/appointments  (patient)
router.post('/', authGuard, authorize('patient'), validateAppointment, asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body; // fee from client is ignored

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor does not exist or is not available' });
  }

  const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) {
    return res.status(409).json({ success: false, message: 'This slot is already booked for the selected doctor' });
  }

  const appointment = await Appointment.create({
    appointmentNo: makeAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee: computeFee(doctor.consultationFee, visitType),
  });

  // respond first; reminder work happens in the background listener
  res.status(201).json({ success: true, message: 'Appointment booked', appointment });

  try {
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });
  } catch (err) {
    console.error('emit failed:', err.message);
  }
}));

// GET /api/v1/appointments/my  (patient) - must be declared before /:id routes
router.get('/my', authGuard, authorize('patient'), asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 })
    .populate('doctorId', 'name specialization');
  res.status(200).json({ success: true, count: appointments.length, appointments });
}));

// PATCH /api/v1/appointments/:id/cancel  (owner only)
router.patch('/:id/cancel', authGuard, asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
  if (String(appointment.patientId) !== String(req.user.id)) {
    return res.status(403).json({ success: false, message: 'You can cancel only your own appointment' });
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
  }
  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');
  res.status(200).json({ success: true, appointment });
}));

// PATCH /api/v1/appointments/:id/status  (doctor) forward-only
router.patch('/:id/status', authGuard, authorize('doctor'), asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor || String(appointment.doctorId) !== String(doctor._id)) {
    return res.status(403).json({ success: false, message: 'You can update only your own appointments' });
  }

  const idx = STATUS_FLOW.indexOf(appointment.status);
  if (idx === -1 || idx === STATUS_FLOW.length - 1) {
    return res.status(400).json({ success: false, message: `Cannot move an appointment that is ${appointment.status}` });
  }
  const next = STATUS_FLOW[idx + 1];
  // body.status is optional; if sent it must be exactly the next step (no skipping/backwards)
  if (req.body?.status !== undefined && req.body.status !== next) {
    return res.status(400).json({ success: false, message: `Invalid transition: ${appointment.status} -> ${req.body.status}. Next allowed status is ${next}` });
  }
  appointment.status = next;
  await appointment.save();
  await appointment.populate('patientId', 'name email phone');
  res.status(200).json({ success: true, appointment });
}));

module.exports = router;
