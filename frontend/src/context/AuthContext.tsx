import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { warmupApi } from '../services/api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'commercial';
  active: boolean;
  must_change_password?: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const logoutLocal = () => {
    localStorage.removeItem('crm-token');
    localStorage.removeItem('crm-user');
    sessionStorage.removeItem('crm-token');
    sessionStorage.removeItem('crm-user');
    setToken(null);
    setUser(null);
  };

  const checkAuth = async () => {
    const savedToken = localStorage.getItem('crm-token') || sessionStorage.getItem('crm-token');
    const savedUser = localStorage.getItem('crm-user') || sessionStorage.getItem('crm-user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
        // Unblock UI immediately with cached user while validating token in background
        setLoading(false);

        const response = await api.get('/me');
        setUser(response.data.user);
        const currentStorage = localStorage.getItem('crm-token') ? localStorage : sessionStorage;
        currentStorage.setItem('crm-user', JSON.stringify(response.data.user));
      } catch (error) {
        logoutLocal();
      } finally {
        setLoading(false);
      }
      return;
    }

    warmupApi();
    setLoading(false);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email: string, password: string, remember: boolean = false): Promise<User> => {
    const response = await api.post('/login', { email, password });
    const { token, user } = response.data;
    
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem('crm-token', token);
    storage.setItem('crm-user', JSON.stringify(user));
    
    setToken(token);
    setUser(user);

    return user;
  };

  const logout = async () => {
    try {
      await api.post('/logout');
    } catch (e) {
      // Ignore network errors on logout
    } finally {
      logoutLocal();
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    const currentStorage = localStorage.getItem('crm-token') ? localStorage : sessionStorage;
    currentStorage.setItem('crm-user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, checkAuth, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
