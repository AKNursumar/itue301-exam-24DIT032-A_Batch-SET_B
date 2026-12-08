import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import { STATUSES, VISIT_TYPES } from '../constants';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [cancellingId, setCancellingId] = useState('');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api('/appointments/my', { token });
      setAppointments(data.appointments);
    } catch (requestError) {
      if (requestError.status === 401) logout();
      else setError('Unable to load your appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleCancel = async (appointmentNo) => {
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!appointment || !window.confirm(`Cancel appointment ${appointment.appointmentNo}?`)) return;
    setCancellingId(appointment._id);
    setError('');
    try {
      const data = await api(`/appointments/${appointment._id}/cancel`, { method: 'PATCH', token });
      setAppointments((current) => current.map((item) => item._id === appointment._id ? { ...item, ...data.appointment } : item));
    } catch (requestError) {
      if (requestError.status === 401) logout();
      else setError(requestError.message || 'Unable to cancel this appointment.');
    } finally {
      setCancellingId('');
    }
  };

  const visible = appointments.filter((appointment) =>
    (status === 'All' || appointment.status === status) &&
    (type === 'All' || appointment.visitType === type)
  );

  return (
    <main className="page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">YOUR CARE, ALL IN ONE PLACE</p>
          <h1>My appointments</h1>
          <p className="muted">Review, filter, or manage your upcoming visits.</p>
        </div>
        <Link className="button button-primary" to="/book">＋ Book a visit</Link>
      </header>

      <div className="filters" aria-label="Filter appointments">
        <label className="filter-control">Status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option>All</option>
            {STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll('-', ' ')}</option>)}
          </select>
        </label>
        <label className="filter-control">Visit type
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option>All</option>
            {VISIT_TYPES.map((item) => <option key={item} value={item}>{item === 'video' ? 'Video consultation' : 'In-person visit'}</option>)}
          </select>
        </label>
        {!loading && <span className="filter-count">{visible.length} {visible.length === 1 ? 'appointment' : 'appointments'}</span>}
      </div>

      {error && <div className="notice notice-error" role="alert">{error} <button className="text-button" onClick={loadAppointments}>Try again</button></div>}
      {loading ? (
        <div className="loading-card"><span className="spinner" /> Loading your appointments…</div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">✦</span>
          <h2>{appointments.length ? 'No visits match these filters' : 'Your care journey starts here'}</h2>
          <p>{appointments.length ? 'Try another status or visit type.' : 'Book an appointment with one of our specialists.'}</p>
          {!appointments.length && <Link className="button button-primary" to="/book" style={{ marginTop: 19 }}>Find a specialist</Link>}
        </div>
      ) : (
        <section className="appointment-grid" aria-label="Your appointments">
          {visible.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name || 'Your specialist'}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={handleCancel}
              cancelling={cancellingId === appointment._id}
            />
          ))}
        </section>
      )}
    </main>
  );
}
