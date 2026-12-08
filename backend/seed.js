require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  if ((await Doctor.countDocuments()) === 0) {
    await Doctor.insertMany([
      { name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
      { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
      { name: 'Dr. Priya Nair', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
      { name: 'Dr. Kabir Joshi', specialization: 'Orthopedics', consultationFee: 700, isAvailable: false },
    ]);
    console.log('Seeded doctors');
  }

  // doctor login is created directly in the DB (register always makes patients)
  const seedUsers = [
    { name: 'Dr. Login', email: 'doctor@medislot.test', password: 'Doctor@123', phone: '9999999999', role: 'doctor' },
    { name: 'Demo Patient', email: 'patient@medislot.test', password: 'Patient@123', phone: '8888888888', role: 'patient' },
  ];
  for (const u of seedUsers) {
    if (!(await User.findOne({ email: u.email }))) {
      await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
      console.log('Created user', u.email);
    }
  }

  const doctorUser = await User.findOne({ email: 'doctor@medislot.test' });
  const doctorProfile = await Doctor.findOne({ userId: doctorUser._id });
  if (!doctorProfile) {
    const firstDoctor = await Doctor.findOne().sort({ name: 1 });
    if (firstDoctor) {
      firstDoctor.userId = doctorUser._id;
      await firstDoctor.save();
    }
  }

  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
