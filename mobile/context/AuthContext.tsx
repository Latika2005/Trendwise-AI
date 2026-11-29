import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface UserProfile {
  name: string;
  contact: string;
  exp: ExperienceLevel;
  timestamp: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  ready: boolean;
  saveProfile: (name: string, contact: string, exp: ExperienceLevel) => Promise<void>;
  logout: () => Promise<void>;
}

const USER_STORAGE_KEY = '@trendwise_user_v1';

const AuthContext = createContext<AuthContextValue>({
  user: null,
  ready: false,
  saveProfile: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(USER_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
            setUser(parsed as UserProfile);
          }
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const saveProfile = useCallback(
    async (name: string, contact: string, exp: ExperienceLevel) => {
      const profile: UserProfile = {
        name: name.trim(),
        contact: contact.trim(),
        exp,
        timestamp: new Date().toISOString(),
      };
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
      setUser(profile);
    },
    []
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, ready, saveProfile, logout }),
    [user, ready, saveProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
