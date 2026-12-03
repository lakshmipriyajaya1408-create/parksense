import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { parseApiError } from '../utils/errors';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('parksense_token') || null);
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('parksense_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(true);

  // Sync token and load user profile if token exists
  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const profile = await authApi.getMe();
        if (isMounted) {
          setUser(profile);
          localStorage.setItem('parksense_user', JSON.stringify(profile));
        }
      } catch (err) {
        if (isMounted) {
          // Token invalid or expired
          setToken(null);
          setUser(null);
          localStorage.removeItem('parksense_token');
          localStorage.removeItem('parksense_user');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadUser();

    // Listen for unauthorized events emitted by client interceptor
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('parksense:unauthorized', handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('parksense:unauthorized', handleUnauthorized);
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    try {
      const data = await authApi.login({ email, password });
      const accessToken = data.access_token;
      localStorage.setItem('parksense_token', accessToken);
      setToken(accessToken);

      // Fetch user profile immediately
      const profile = await authApi.getMe();
      setUser(profile);
      localStorage.setItem('parksense_user', JSON.stringify(profile));

      return { success: true, user: profile };
    } catch (err) {
      return { success: false, error: parseApiError(err) };
    }
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    try {
      await authApi.register({ name, email, password });
      // Automatically log in after registration
      return await login(email, password);
    } catch (err) {
      return { success: false, error: parseApiError(err) };
    }
  }, [login]);

  const updateProfile = useCallback(async ({ name, email }) => {
    try {
      const profile = await authApi.updateMe({ name, email });
      setUser(profile);
      localStorage.setItem('parksense_user', JSON.stringify(profile));
      return { success: true, user: profile };
    } catch (err) {
      return { success: false, error: parseApiError(err) };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('parksense_token');
    localStorage.removeItem('parksense_user');
    setToken(null);
    setUser(null);
  }, []);

  const value = {
    token,
    user,
    isAuthenticated: !!token && !!user,
    isAdmin: user?.role === 'admin',
    isLoading,
    login,
    register,
    updateProfile,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
