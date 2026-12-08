require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
require('./listeners/reminderListener'); // register the listener once at start

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set in backend/.env');
  process.exit(1);
}

connectDB()
  .then(() => app.listen(PORT, () => console.log(`MediSlot API running on port ${PORT}`)))
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
