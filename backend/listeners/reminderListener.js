const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ts = () => new Date().toISOString();

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${ts()} - SMS for ${appointmentNo} (${doctorName}, ${new Date(date).toISOString().slice(0, 10)} ${timeSlot})`);
    await delay(2000); // simulated SMS gateway
    console.log(`[REMINDER] done ${ts()} - SMS sent for ${appointmentNo}`);
  } catch (err) {
    console.error(`[REMINDER] failed for ${appointmentNo}:`, err.message);
  }
});

// an 'error' event with no listener would crash the process
appointmentEvents.on('error', (err) => console.error('[REMINDER] emitter error:', err.message));
