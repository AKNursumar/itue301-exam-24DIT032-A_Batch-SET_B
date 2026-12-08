import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

export default function App() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/book" element={<ProtectedRoute role="patient"><BookAppointmentPage /></ProtectedRoute>} />
        <Route path="/my-appointments" element={<ProtectedRoute role="patient"><MyAppointmentsPage /></ProtectedRoute>} />
        <Route
          path="/doctor"
          element={
            <ProtectedRoute role="doctor">
              <Suspense fallback={<div className="page"><div className="loading-card"><span className="spinner" /> Loading doctor tools…</div></div>}>
                <DoctorPanel />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
