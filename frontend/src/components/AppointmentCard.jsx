import { formatDate } from '../constants';

export default function AppointmentCard({
  id, appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel, cancelling,
}) {
  return (
    <article className="appointment-card">
      <span className="appointment-number">APPOINTMENT #{appointmentNo}</span>
      <div className="card-title-row">
        <h2>{doctorName}</h2>
        <span className={`status-badge status-${status}`}>{status.replaceAll('-', ' ')}</span>
      </div>
      <p className="appointment-detail"><span className="detail-icon" aria-hidden="true">▦</span>{formatDate(date)} at {timeSlot}</p>
      <p className="appointment-detail"><span className="detail-icon" aria-hidden="true">{visitType === 'video' ? '◉' : '＋'}</span>{visitType === 'video' ? 'Video consultation' : 'In-person visit'}</p>
      <div className="appointment-footer">
        <span className="appointment-fee">₹{fee}</span>
        {status === 'booked' && (
          <button className="text-button" disabled={cancelling} onClick={() => onCancel(id)}>
            {cancelling ? 'Cancelling…' : 'Cancel visit'}
          </button>
        )}
      </div>
    </article>
  );
}
