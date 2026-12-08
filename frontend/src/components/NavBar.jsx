import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="nav">
      <Link to="/" className="brand" aria-label="MediSlot home">
        <span className="brand-mark">M</span>
        <span>Medi<span className="brand-accent">Slot</span><small>CARE, MADE SIMPLE</small></span>
      </Link>
      <div className="nav-links">
        {token && role === 'patient' && <Link to="/book">Find a doctor</Link>}
        {token && role === 'patient' && <Link to="/my-appointments">My appointments</Link>}
        {token && role === 'doctor' && <Link to="/doctor">Doctor dashboard</Link>}
      </div>
      {token ? (
        <div className="nav-right">
          <span className="nav-user"><span className="avatar">{user?.name?.slice(0, 1) || 'M'}</span><span>{user?.name}<small>{role}</small></span></span>
          <button className="button button-quiet" onClick={handleLogout}>Sign out</button>
        </div>
      ) : (
        <Link className="button button-outline nav-signin" to="/">Sign in <span aria-hidden="true">↗</span></Link>
      )}
    </nav>
  );
}
