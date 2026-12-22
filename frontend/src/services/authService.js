

import { USE_MOCK } from '../api/config';
import * as mockAuth from './mock/authService';
import * as realAuth from '../api/authApi';

const useRealAuth = () =>
  import.meta.env.VITE_USE_MOCK_AUTH === 'false' || !USE_MOCK;

export const login = ({ phone, password, name }) => {

  if (name && !password) return mockAuth.login({ name, phone });

  if (useRealAuth()) return realAuth.login({ phone, password });

  return mockAuth.login({ name: '', phone });
};

export const signup = ({ name, phone, password }) => {
  if (useRealAuth()) return realAuth.signup({ name, phone, password });
  return Promise.reject(new Error('Signup is not available in mock mode.'));
};

export const restoreSession = () => {
  if (useRealAuth()) return realAuth.restoreSession();
  return Promise.reject(new Error('restore-session-not-available-in-mock'));
};

export const logout = () =>
  useRealAuth() ? realAuth.logout() : mockAuth.logout();

export const getRolesForPhone = (phone) => mockAuth.getRolesForPhone(phone);
export const verifyToken      = (token)  => mockAuth.verifyToken(token);

export default { login, signup, restoreSession, logout, getRolesForPhone, verifyToken };
