import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { BookStoreService } from '../services/store';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; message: string; role?: 'admin' | 'user' }>;
  register: (data: { name: string; username: string; email: string; password: string; phone?: string }) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  updateProfile: (updatedData: Partial<User>) => void;
  loginAsDemoAdmin: () => void;
  loginAsDemoUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        if (!active || !data?.user) return;
        const authTok = data.token ? String(data.token) : null;
        BookStoreService.setAuthToken(authTok);
        setToken(authTok);
        await BookStoreService.syncWithNeonDatabase(true);
        if (!active) return;
        setUser(data.user as User);
      })
      .catch(() => {
        // Session stays signed out if server unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (
    identifier: string,
    pass: string
  ): Promise<{ success: boolean; message: string; role?: 'admin' | 'user' }> => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password: pass })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          message: data?.message || 'Gagal masuk. Periksa koneksi database Neon dan kredensial Anda.'
        };
      }
      const loggedUser = data.user as User;
      const authTok = data.token || null;
      BookStoreService.setAuthToken(authTok);
      setToken(authTok);
      await BookStoreService.syncWithNeonDatabase(true);
      setUser(loggedUser);
      return {
        success: true,
        message: data.message || `Selamat datang, ${loggedUser.name}!`,
        role: loggedUser.role
      };
    } catch {
      return {
        success: false,
        message: 'Tidak dapat terhubung ke server autentikasi.'
      };
    }
  };

  const register = async (data: {
    name: string;
    username: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const body = await res.json();
      if (!res.ok || !body?.success) {
        return {
          success: false,
          message: body?.message || 'Registrasi gagal. Periksa koneksi database Neon.'
        };
      }
      const newUser = body.user as User;
      const authTok = body.token || null;
      BookStoreService.setAuthToken(authTok);
      setToken(authTok);
      await BookStoreService.syncWithNeonDatabase(true);
      setUser(newUser);
      return {
        success: true,
        message: body.message || 'Registrasi berhasil! Akun Pembeli Anda siap digunakan.'
      };
    } catch {
      return {
        success: false,
        message: 'Tidak dapat terhubung ke server registrasi.'
      };
    }
  };

  const logout = () => {
    BookStoreService.setAuthToken(null);
    setUser(null);
    setToken(null);
    fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' })
      .then(() => BookStoreService.syncWithNeonDatabase(true))
      .catch(() => {});
  };

  const updateProfile = (updatedData: Partial<User>) => {
    if (!user) return;
    const updated: User = { ...user, ...updatedData };
    setUser(updated);
    BookStoreService.updateUser(updated);
  };

  const loginAsDemoAdmin = async () => {
    try {
      const res = await fetch('/api/v1/auth/demo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'admin' })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && data.user) {
        const authTok = data.token || null;
        BookStoreService.setAuthToken(authTok);
        setToken(authTok);
        await BookStoreService.syncWithNeonDatabase(true);
        setUser(data.user as User);
      }
    } catch {
      // Ignore demo login failure
    }
  };

  const loginAsDemoUser = async () => {
    try {
      const res = await fetch('/api/v1/auth/demo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user' })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && data.user) {
        const authTok = data.token || null;
        BookStoreService.setAuthToken(authTok);
        setToken(authTok);
        await BookStoreService.syncWithNeonDatabase(true);
        setUser(data.user as User);
      }
    } catch {
      // Ignore demo login failure
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        loginAsDemoAdmin,
        loginAsDemoUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
