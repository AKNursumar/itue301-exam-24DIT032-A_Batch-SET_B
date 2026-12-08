const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, required: [true, 'Name is required'], trim: true },
    specialization: { type: String, required: [true, 'Specialization is required'], trim: true },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [100, 'Fee must be at least 100'],
      max: [5000, 'Fee must be at most 5000'],
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'Doctor' }
);

doctorSchema.index({ isAvailable: 1, specialization: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
