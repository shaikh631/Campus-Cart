import { useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './contextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me').then(({ data }) => setUser(data.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const login = async ({ email, password, remember = false }) => {
    try {
      const { data } = await api.post('/auth/login', { email, password, remember });
      setUser(data.data.user);
      return data.data.user;
    } catch (error) {
      throw new Error(error?.message || 'Unable to log in. Please try again.');
    }
  };
  const register = async ({ name, email, password, confirmPassword, college, department, year }) => {
    try {
      const { data } = await api.post('/auth/register', {
        name,
        email,
        password,
        confirmPassword,
        college,
        department,
        year: Number(year)
      });
      setUser(data.data.user);
      return data.data.user;
    } catch (error) {
      throw new Error(error?.message || 'Unable to create your account. Please try again.');
    }
  };
  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
