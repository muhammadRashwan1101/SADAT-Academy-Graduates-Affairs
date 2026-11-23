import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { UserRole } from '../../../shared/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  accountStatus: string;
}

interface AuthContextType {
  user: AuthUser | null;
  profile: any | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: AuthUser, profile?: any) => void;
  logout: () => void;
  updateProfileState: (updatedProfile: any) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sadat_token'));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('sadat_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [profile, setProfile] = useState<any | null>(() => {
    const saved = localStorage.getItem('sadat_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (res.data.success) {
          setUser(res.data.data.user);
          setProfile(res.data.data.profile);
          localStorage.setItem('sadat_user', JSON.stringify(res.data.data.user));
          if (res.data.data.profile) {
            localStorage.setItem('sadat_profile', JSON.stringify(res.data.data.profile));
          }
        }
      } catch (err) {
        console.warn('Session verification failed:', err);
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [token]);

  const login = (newToken: string, newUser: AuthUser, newProfile?: any) => {
    setToken(newToken);
    setUser(newUser);
    setProfile(newProfile || null);
    localStorage.setItem('sadat_token', newToken);
    localStorage.setItem('sadat_user', JSON.stringify(newUser));
    if (newProfile) {
      localStorage.setItem('sadat_profile', JSON.stringify(newProfile));
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setProfile(null);
    localStorage.removeItem('sadat_token');
    localStorage.removeItem('sadat_user');
    localStorage.removeItem('sadat_profile');
  };

  const updateProfileState = (updatedProfile: any) => {
    setProfile(updatedProfile);
    localStorage.setItem('sadat_profile', JSON.stringify(updatedProfile));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        isLoading,
        login,
        logout,
        updateProfileState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

