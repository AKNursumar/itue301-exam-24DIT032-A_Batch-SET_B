import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { TIME_SLOTS, VISIT_TYPES, computeFee } from '../constants';

const localDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api('/doctors')
      .then((data) => {
        if (active) setDoctors(data.doctors.filter((doctor) => doctor.isAvailable));
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load doctors.');
      })
      .finally(() => {
        if (active) setLoadingDoctors(false);
      });
    return () => { active = false; };
  }, []);

  const selected = doctors.find((doctor) => doctor._id === doctorId);
  const payableFee = selected ? computeFee(selected.consultationFee, visitType) : null;

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const data = await api('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setNotice({ success: true, text: `Your appointment is confirmed. Reference: ${data.appointment.appointmentNo}` });
      setDate('');
    } catch (error) {
      setNotice({ success: false, text: error.message || 'Unable to book this appointment.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctors) {
    return <main className="page"><div className="loading-card"><span className="spinner" /> Finding available specialists…</div></main>;
  }

  return (
    <main className="page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">YOUR NEXT STEP TO FEELING BETTER</p>
          <h1>Book a visit</h1>
          <p className="muted">Choose a specialist and a time that works for you.</p>
        </div>
        <Link className="button button-outline" to="/my-appointments">My appointments <span aria-hidden="true">→</span></Link>
      </header>

      {loadError ? (
        <div className="notice notice-error" role="alert">{loadError} Check that the API and MongoDB are running.</div>
      ) : doctors.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">✦</span><h2>No specialists are available right now</h2><p>Please check back soon.</p></div>
      ) : (
        <div className="booking-layout">
          <section className="content-card">
            <h2>Appointment details</h2>
            <form onSubmit={submit} className="form">
              <label>Choose a specialist
                <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>
                  <option value="">Select a doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>
                      {doctor.name} · {doctor.specialization}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-grid">
                <label>Date
                  <input type="date" min={localDate()} value={date} onChange={(event) => setDate(event.target.value)} required />
                </label>
                <label>Time
                  <select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)}>
                    {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                </label>
                <label className="field-span">Visit type
                  <select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
                    {VISIT_TYPES.map((type) => <option key={type} value={type}>{type === 'video' ? 'Video consultation' : 'In-person visit'}</option>)}
                  </select>
                </label>
              </div>
              {notice && <div className={`notice ${notice.success ? 'notice-success' : 'notice-error'}`} role={notice.success ? 'status' : 'alert'}>{notice.text}</div>}
              <button className="button button-primary" disabled={submitting || !selected}>
                {submitting ? 'Confirming your visit…' : 'Confirm appointment'}
              </button>
            </form>
          </section>

          <aside className="fee-card" aria-live="polite">
            <span className="fee-label">Estimated consultation fee</span>
            <p className="fee-amount">{payableFee === null ? '₹ —' : `₹${payableFee}`}</p>
            <span className="fee-note">No payment is collected at booking.</span>
            <div className="fee-divider" />
            <div className="fee-detail"><span>Specialist</span><strong>{selected?.name || 'Choose a doctor'}</strong></div>
            <div className="fee-detail"><span>Visit type</span><strong>{visitType === 'video' ? 'Video' : 'In person'}</strong></div>
            <p className="fee-note-bottom">Video consultations are offered at a reduced fee. Your doctor’s price is shown before you confirm.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
