import { useEffect, useState } from 'react';
import './App.css';

import Chat from './components/Chat';
import Login from './components/Login';
import Signup from './components/Signup';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login'); // 'login', 'signup', 'chat'
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = localStorage.getItem('token');
      if (!token) {
        if (active) setCheckingAuth(false);
        return;
      }

      try {
        const res = await fetch('http://localhost:8000/api/chat/me/', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          localStorage.removeItem('token');
          if (active) {
            setUser(null);
            setView('login');
            setCheckingAuth(false);
          }
          return;
        }

        const userData = await res.json();
        if (active && userData) {
          setUser(userData);
          setView('chat');
        }
      } catch (err) {
        console.error('Failed to restore session:', err);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setView('chat');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setView('login');
  };

  if (checkingAuth) {
    return null;
  }

  if (view === 'chat' && user) {
    return <Chat user={user} onLogout={handleLogout} />;
  }

  if (view === 'signup') {
    return (
      <Signup
        onSignup={handleAuthSuccess}
        onNavigateToLogin={() => setView('login')}
      />
    );
  }

  return (
    <Login
      onLogin={handleAuthSuccess}
      onNavigateToSignup={() => setView('signup')}
    />
  );
}