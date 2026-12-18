import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/endpoints.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('tradeskill_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [studentProfile, setStudentProfile] = useState(null);
  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const token = localStorage.getItem('tradeskill_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.me();
      setUser(res.user);
      setStudentProfile(res.studentProfile || null);
      setInstitute(res.institute || null);
      localStorage.setItem('tradeskill_user', JSON.stringify(res.user));
    } catch {
      localStorage.removeItem('tradeskill_token');
      localStorage.removeItem('tradeskill_user');
      setUser(null);
      setStudentProfile(null);
      setInstitute(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const applySession = (data) => {
    localStorage.setItem('tradeskill_token', data.token);
    localStorage.setItem('tradeskill_user', JSON.stringify(data.user));
    setUser(data.user);
    setStudentProfile(data.studentProfile || null);
    setInstitute(data.institute || null);
    return data;
  };

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    return applySession(data);
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    return applySession(data);
  };

  const logout = () => {
    localStorage.removeItem('tradeskill_token');
    localStorage.removeItem('tradeskill_user');
    setUser(null);
    setStudentProfile(null);
    setInstitute(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        institute,
        loading,
        login,
        register,
        logout,
        refreshMe: hydrate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
