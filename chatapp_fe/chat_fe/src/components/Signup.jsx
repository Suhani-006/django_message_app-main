import { useState } from 'react';

export default function Signup({ onSignup, onNavigateToLogin }) {
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function signup() {
    setError('');
    if (phone.length !== 10 || !/^\d+$/.test(phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    const res = await fetch('http://localhost:8000/api/chat/signup/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, phone, password }),
    });
    const data = await res.json();
    if (res.ok && data.access) {
      localStorage.setItem('token', data.access);
      const profile = await fetch('http://localhost:8000/api/chat/me/', {
        headers: { Authorization: `Bearer ${data.access}` },
      });
      const userData = await profile.json();
      onSignup(userData);
    } else {
      // Handle field-specific errors from Django
      let errorMsg = '';
      if (typeof data === 'object') {
        errorMsg = Object.entries(data).map(([key, val]) => `${key}: ${val}`).join(', ');
      } else {
        errorMsg = data;
      }
      setError(errorMsg || 'Signup failed');
    }
  }

  return (
    <div className="auth-container">
      <h2>Create Account</h2>
      {error && <div className="error-message">{error}</div>}
      <div className="input-group">
        <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" />
        <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone Number" />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
      </div>
      <button className="primary-button" onClick={signup}>Sign Up</button>
      <p>
        Already have an account? <span className="link-text" onClick={onNavigateToLogin}>Login</span>
      </p>
    </div>
  );
}
