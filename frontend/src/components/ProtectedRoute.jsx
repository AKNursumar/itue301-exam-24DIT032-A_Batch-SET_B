import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> "/". If `role` is given and doesn't match -> "/my-appointments".
export default function ProtectedRoute({ role, children }) {
  const { token, role: userRole } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (role && userRole !== role) {
    return <Navigate to={userRole === 'doctor' ? '/doctor' : userRole === 'patient' ? '/book' : '/'} replace />;
  }
  return children;
}
