import { useState } from 'react';

export default function Login({ onLogin, onNavigateToSignup }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function login() {
    if (submitting) return;
    setError('');

    if (phone.length !== 10 || !/^\d+$/.test(phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/api/chat/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();

      if (res.ok && data.access) {
        localStorage.setItem('token', data.access);
        const profile = await fetch('http://localhost:8000/api/chat/me/', {
          headers: { Authorization: `Bearer ${data.access}` },
        });
        const userData = await profile.json();
        onLogin(userData);
      } else {
        setError(data.non_field_errors?.[0] || data.detail || 'Invalid phone or password');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Unable to reach the server. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-badge">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </div>
      <h2>Welcome Back</h2>
      <p className="auth-subtitle">Sign in with your phone number to continue</p>
      {error && <div className="error-message">{error}</div>}
      <div className="input-group">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && login()}
          placeholder="10-digit Phone Number"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && login()}
          placeholder="Password"
        />
      </div>
      <button className="primary-button" onClick={login} disabled={submitting}>
        {submitting ? 'Signing In...' : 'Sign In'}
      </button>
      <p className="auth-footer">
        Don&apos;t have an account?
        <span className="link-text" onClick={onNavigateToSignup}>
          Sign Up
        </span>
      </p>
    </div>
  );
}