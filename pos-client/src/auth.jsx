import { createContext, useContext, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [staff, setStaff] = useState(() => JSON.parse(localStorage.getItem('staff') || 'null'));

  async function login(username, password) {
    const data = await api('/auth/login', { method: 'POST', body: { username, password } });
    localStorage.setItem('token', data.token);
    localStorage.setItem('staff', JSON.stringify(data.staff));
    setStaff(data.staff);
  }
  function logout() {
    localStorage.clear();
    setStaff(null);
  }
  return <AuthContext.Provider value={{ staff, login, logout }}>{children}</AuthContext.Provider>;
}
