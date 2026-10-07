import { createContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // The browser keeps the HttpOnly session cookie; only account display data lives in React state.
  useEffect(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    let active = true;
    api.get('/auth/me').then(freshUser => {
      if (active) setUser(freshUser);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const expireSession = () => setUser(null);
    window.addEventListener('internkh:session-expired', expireSession);
    return () => window.removeEventListener('internkh:session-expired', expireSession);
  }, []);

  const login = useCallback((userData) => setUser(userData), []);

  const logout = useCallback(async (redirectTo = '/signin') => {
    try { await api.post('/auth/logout'); } catch { /* Local state is cleared even if the session expired. */ }
    setUser(null);
    navigate(redirectTo);
  }, [navigate]);

  const value = {
    user,
    role: user?.role || null,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isStudent: user?.role === 'student',
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
