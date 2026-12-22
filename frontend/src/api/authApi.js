import api, { setStoredToken, clearStoredToken } from './client';

export const signup = async ({ name, phone, password }) => {
  const data = await api.post('/api/auth/signup', { name, phone, password });

  return data;
};

export const login = async ({ phone, password }) => {
  const data = await api.post('/api/auth/login', { phone, password });
  if (data?.token) setStoredToken(data.token);
  return data;
};

export const restoreSession = async () => {
  const user = await api.get('/api/auth/me');
  return user;
};

export const logout = () => {
  clearStoredToken();
  return Promise.resolve({ success: true });
};
