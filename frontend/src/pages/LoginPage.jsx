import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) navigate(role === 'doctor' ? '/doctor' : role === 'patient' ? '/book' : '/', { replace: true });
  }, [token, role, navigate]);

  const onChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setNotice(null);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: { ...form, phone: form.phone || undefined } });
        setMode('login');
        setNotice({ success: true, text: 'Your account is ready. Sign in to book your first visit.' });
      } else {
        const user = await login(form.email, form.password);
        navigate(user.role === 'doctor' ? '/doctor' : '/book');
      }
    } catch (error) {
      setNotice({ success: false, text: error.errors?.join(', ') || error.message });
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setMode((current) => current === 'login' ? 'register' : 'login');
    setNotice(null);
  };

  return (
    <main className="auth-page">
      <section className="hero-copy">
        <div className="hero-art" />
        <div className="hero-kicker"><span /> Your health, on your schedule</div>
        <h1>Better care.<br /><span>Fewer steps.</span></h1>
        <p className="hero-description">
          Find trusted specialists, choose a time that works for you, and keep every appointment organized in one calm, simple place.
        </p>
        <div className="hero-points">
          <span><b>✓</b> Trusted specialists</span>
          <span><b>✓</b> Easy online booking</span>
          <span><b>✓</b> Care that fits your day</span>
        </div>
        <div className="hero-card"><strong>Care, made simple.</strong><small>One good choice at a time.</small></div>
      </section>

      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'NEW PATIENT'}</p>
        <h2 id="auth-title">{mode === 'login' ? 'Sign in to MediSlot' : 'Create your account'}</h2>
        <p className="auth-subtitle">
          {mode === 'login' ? 'Manage your care and upcoming visits.' : 'A few details, then you’re ready to book.'}
        </p>
        {notice && (
          <div className={`notice ${notice.success ? 'notice-success' : 'notice-error'}`} role={notice.success ? 'status' : 'alert'}>
            {notice.text}
          </div>
        )}
        <form onSubmit={submit} className="form">
          {mode === 'register' && (
            <div className="form-grid">
              <label className="field-span">Full name
                <input name="name" autoComplete="name" placeholder="e.g. Maya Sharma" value={form.name} onChange={onChange} required />
              </label>
              <label className="field-span">Phone number
                <input name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit number" pattern="[0-9]{10}" value={form.phone} onChange={onChange} />
              </label>
            </div>
          )}
          <label>Email address
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={onChange} required />
          </label>
          <label>Password
            <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="6" placeholder="At least 6 characters" value={form.password} onChange={onChange} required />
          </label>
          <button className="button button-primary" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign in securely' : 'Create patient account'}
          </button>
        </form>
        <p className="auth-switch">
          {mode === 'login' ? 'New to MediSlot? ' : 'Already have an account? '}
          <button type="button" onClick={toggleMode}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button>
        </p>
        <p className="auth-switch">A thoughtful, care-first experience for every visit.</p>
      </section>
    </main>
  );
}
