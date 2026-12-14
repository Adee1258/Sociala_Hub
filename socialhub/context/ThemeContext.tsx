import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from '@/services/api';
import { useAuth } from '@/context/AuthContext';

const STORAGE_KEY = 'socialhub_dark_mode';

export interface ThemeColors {
  isDark: boolean;
  bg: string;
  bgSecondary: string;
  card: string;
  cardMuted: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  tabBarBg: string;
  tabBarBorder: string;
  inputBg: string;
  iconBg: string;
  statusBarStyle: 'dark-content' | 'light-content';
}

const LIGHT_COLORS: ThemeColors = {
  isDark: false,
  bg: '#FFFFFF',
  bgSecondary: '#F8FAFC',
  card: '#FFFFFF',
  cardMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  accent: '#7C3AED',
  accentSoft: '#EDE9FE',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#F1F5F9',
  inputBg: '#F1F5F9',
  iconBg: '#F8FAFC',
  statusBarStyle: 'dark-content',
};

const DARK_COLORS: ThemeColors = {
  isDark: true,
  bg: '#060A1E',
  bgSecondary: '#080C22',
  card: '#0D1120',
  cardMuted: '#151B30',
  border: 'rgba(255,255,255,0.10)',
  borderSubtle: 'rgba(255,255,255,0.06)',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  accent: '#7C3AED',
  accentSoft: 'rgba(124,58,237,0.20)',
  tabBarBg: '#080C22',
  tabBarBorder: 'rgba(255,255,255,0.08)',
  inputBg: '#141A30',
  iconBg: '#151B30',
  statusBarStyle: 'light-content',
};

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemeColors;
  setDarkMode: (value: boolean) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: LIGHT_COLORS,
  setDarkMode: async () => {},
  toggleTheme: async () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isDark, setIsDark] = useState(false);

  // Hydrate from AsyncStorage immediately
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((val) => {
        if (val === 'true') setIsDark(true);
        else if (val === 'false') setIsDark(false);
      })
      .catch(() => {});
  }, []);

  // Sync from server settings once logged in (only if local not explicitly changed)
  useEffect(() => {
    if (!user) return;
    apiService
      .getSettings()
      .then((res: any) => {
        if (res?.success && typeof res.settings?.darkMode === 'boolean') {
          setIsDark(res.settings.darkMode);
          AsyncStorage.setItem(STORAGE_KEY, String(res.settings.darkMode)).catch(() => {});
        }
      })
      .catch(() => {});
  }, [user?.id]);

  const setDarkMode = useCallback(
    async (value: boolean) => {
      setIsDark(value);
      AsyncStorage.setItem(STORAGE_KEY, String(value)).catch(() => {});
      if (user) {
        apiService.updateSettings({ darkMode: value }).catch(() => {});
      }
    },
    [user],
  );

  const toggleTheme = useCallback(async () => {
    await setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  const colors = useMemo(() => (isDark ? DARK_COLORS : LIGHT_COLORS), [isDark]);

  return (
    <ThemeContext.Provider value={{ isDark, colors, setDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useAppTheme = () => useContext(ThemeContext);
