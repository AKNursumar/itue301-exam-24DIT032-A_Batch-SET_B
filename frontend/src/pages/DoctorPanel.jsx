import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../constants';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');
  const [savingAvailability, setSavingAvailability] = useState(false);

  const loadAppointments = useCallback(async () => {
    setError('');
    try {
      const data = await api('/appointments/doctor', { token });
      setAppointments(data.appointments);
      setDoctor(data.doctor);
    } catch (err) {
      if (err.status === 401) logout();
      else setError(err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const advanceAppointment = async (appointment) => {
    setSavingId(appointment._id);
    setError('');
    try {
      const data = await api(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: NEXT_STATUS[appointment.status] },
      });
      setAppointments((current) => current.map((item) =>
        item._id === appointment._id ? data.appointment : item
      ));
    } catch (err) {
      if (err.status === 401) logout();
      else setError(err.message || 'Unable to update appointment.');
    } finally {
      setSavingId('');
    }
  };

  const toggleAvailability = async () => {
    if (!doctor) return;
    setSavingAvailability(true);
    setError('');
    try {
      const data = await api(`/doctors/${doctor._id}`, {
        method: 'PATCH',
        token,
        body: { isAvailable: !doctor.isAvailable },
      });
      setDoctor(data.doctor);
    } catch (err) {
      if (err.status === 401) logout();
      else setError(err.message || 'Unable to update your availability.');
    } finally {
      setSavingAvailability(false);
    }
  };

  const activeCount = appointments.filter((appointment) =>
    !['completed', 'cancelled'].includes(appointment.status)
  ).length;

  return (
    <main className="page dashboard-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">CLINIC WORKSPACE</p>
          <h1>Doctor dashboard</h1>
          <p className="muted">Your schedule and patient visits, all in one place.</p>
        </div>
        <div className="doctor-controls">
          <div className="heading-stat"><span className="stat-icon">✦</span><span><strong>{activeCount}</strong><small>upcoming visits</small></span></div>
          {doctor && (
            <button
              className={`availability-toggle ${doctor.isAvailable ? 'is-available' : ''}`}
              aria-pressed={doctor.isAvailable}
              disabled={savingAvailability}
              onClick={toggleAvailability}
            >
              <span className="availability-dot" />
              <span><strong>{savingAvailability ? 'Updating…' : doctor.isAvailable ? 'Available' : 'Unavailable'}</strong><small>Accepting bookings</small></span>
            </button>
          )}
        </div>
      </section>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {loading ? (
        <div className="loading-card"><span className="spinner" /> Loading your schedule…</div>
      ) : appointments.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">☼</span><h2>Your schedule is clear</h2><p>New patient appointments will appear here.</p></div>
      ) : (
        <section className="appointment-list" aria-label="Patient appointments">
          {appointments.map((appointment) => {
            const nextStatus = NEXT_STATUS[appointment.status];
            return (
              <article className="doctor-appointment card" key={appointment._id}>
                <div className="appointment-date-block">
                  <span>{formatDate(appointment.date)}</span>
                  <strong>{appointment.timeSlot}</strong>
                </div>
                <div className="doctor-appointment-info">
                  <div className="card-title-row">
                    <h2>{appointment.patientId?.name || 'Patient'}</h2>
                    <span className={`status-badge status-${appointment.status}`}>{appointment.status.replaceAll('-', ' ')}</span>
                  </div>
                  <p>{appointment.patientId?.email || 'Patient details unavailable'}{appointment.patientId?.phone ? ` · ${appointment.patientId.phone}` : ''}</p>
                  <div className="appointment-meta"><span>{appointment.visitType === 'video' ? 'Video visit' : 'In-person visit'}</span><span>₹{appointment.fee}</span><span>#{appointment.appointmentNo}</span></div>
                </div>
                {nextStatus && (
                  <button
                    className="button button-primary"
                    disabled={savingId === appointment._id}
                    onClick={() => advanceAppointment(appointment)}
                  >
                    {savingId === appointment._id ? 'Saving…' : `Move to ${nextStatus.replaceAll('-', ' ')}`}
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
