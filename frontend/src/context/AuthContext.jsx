import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  login as loginService,
  signup as signupService,
  logout as logoutService,
  restoreSession,
} from '../services/authService';
import {
  registerSessionExpiredHandler,
  unregisterSessionExpiredHandler,
  resetSessionExpiredFlag,
} from '../api/sessionBus';

const AuthContext = createContext(null);

const readStored = () => {
  try {
    const u = localStorage.getItem('ks_user');
    const t = localStorage.getItem('ks_token');
    return u && t ? { user: JSON.parse(u), token: t } : null;
  } catch {
    return null;
  }
};

const persist = (user, token) => {
  localStorage.setItem('ks_user',  JSON.stringify(user));
  localStorage.setItem('ks_token', token);
};

const clear = () => {
  localStorage.removeItem('ks_user');
  localStorage.removeItem('ks_token');
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    registerSessionExpiredHandler(() => {

      setUser(null);
      setToken(null);
      clear();

      navigate('/login', {
        replace: true,
        state: { sessionExpired: true },
      });
    });
    return () => unregisterSessionExpiredHandler();
  }, [navigate]);

  useEffect(() => {
    const stored = readStored();
    if (!stored) { setLoading(false); return; }

    const looksLikeJwt = /^[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+$/.test(
      stored.token || ''
    );

    if (!looksLikeJwt) {

      setUser(stored.user);
      setToken(stored.token);
      setLoading(false);
      return;
    }

    restoreSession()
      .then((freshUser) => {
        setUser(freshUser);
        setToken(stored.token);
        localStorage.setItem('ks_user', JSON.stringify(freshUser));
      })
      .catch(() => {

        clear();
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (credentials) => {
    const { user: u, token: t } = await loginService(credentials);
    setUser(u);
    setToken(t);
    persist(u, t);
    resetSessionExpiredFlag();
    return u;
  }, []);

  const signup = useCallback(async (details) => {
    return signupService(details);
  }, []);

  const logout = useCallback(async () => {
    await logoutService();
    setUser(null);
    setToken(null);
    clear();
  }, []);

  const updateUser = useCallback((updates) => {
    setUser((prev) => {
      const updated = { ...prev, ...updates };
      localStorage.setItem('ks_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
