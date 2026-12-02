import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, tokenExpiry } from '../api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Restore the session if a token is saved
  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Any 401 from the API logs the user out
  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('lm:unauthorized', onUnauthorized);
    return () => window.removeEventListener('lm:unauthorized', onUnauthorized);
  }, []);

  // End the session in the browser when the JWT runs out
  useEffect(() => {
    if (!user) return undefined;
    const exp = tokenExpiry();
    if (!exp) return undefined;
    const wait = exp - Date.now();
    if (wait <= 0) {
      setToken(null);
      setUser(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      setToken(null);
      setUser(null);
    }, Math.min(wait, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [user]);

  const login = async (phone, password) => {
    const r = await api.post('/auth/login', { phone, password });
    setToken(r.token);
    setUser(r.user);
  };

  const adminLogin = async (phone, password) => {
    const r = await api.post('/admin/login', { phone, password });
    setToken(r.token);
    setUser(r.user);
  };

  const register = async (form) => {
    const r = await api.post('/auth/register', form);
    setToken(r.token);
    setUser(r.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, adminLogin, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
