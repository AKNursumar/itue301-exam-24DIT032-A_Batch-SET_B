import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot-auth';

const load = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { user: null, token: null }; }
  catch { return { user: null, token: null }; }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load);

  const login = useCallback(async (email, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    const next = { user: data.user, token: data.token };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth({ user: null, token: null });
  }, []);

  const value = { user: auth.user, token: auth.token, role: auth.user?.role || null, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
