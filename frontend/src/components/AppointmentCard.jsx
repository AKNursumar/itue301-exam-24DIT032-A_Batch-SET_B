import { formatDate } from '../constants';

const STATUS_COLORS = {
  booked: { bg: '#e8f1ff', color: '#1d4ed8' },
  'checked-in': { bg: '#e6f7f5', color: '#0f766e' },
  'in-consultation': { bg: '#fff3e0', color: '#c2410c' },
  completed: { bg: '#e8f7ed', color: '#15803d' },
  cancelled: { bg: '#f1f2f5', color: '#6b7280' },
};

export default function AppointmentCard({
  appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel, cancelling,
}) {
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <article className="appointment-card">
      <span className="appointment-number">APPOINTMENT #{appointmentNo}</span>
      <div className="card-title-row">
        <h2>{doctorName}</h2>
        <span
          className={`status-badge status-${status}`}
          style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.color }}
        >
          {status.replaceAll('-', ' ')}
        </span>
      </div>
      <p className="appointment-detail"><span className="detail-icon" aria-hidden="true">▦</span>{formatDate(date)} at {timeSlot}</p>
      <p className="appointment-detail">
        <span className="detail-icon" aria-hidden="true">{visitType === 'video' ? '◉' : '＋'}</span>
        <span>{visitType === 'video' ? 'Video consultation' : 'In-person visit'}</span>
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </p>
      <div className="appointment-footer">
        <span className="appointment-fee">₹{fee}</span>
        {status === 'booked' && (
          <button className="text-button" disabled={cancelling} onClick={() => onCancel(appointmentNo)}>
            {cancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
