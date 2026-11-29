import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { DARK_THEME, LIGHT_THEME, ThemeColors } from '../constants/theme';

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: LIGHT_THEME,
  isDark: false,
  toggleTheme: () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [overrideMode, setOverrideMode] = useState<'light' | 'dark' | null>(null);

  const effectiveMode: 'light' | 'dark' =
    overrideMode ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: effectiveMode === 'dark' ? DARK_THEME : LIGHT_THEME,
      isDark: effectiveMode === 'dark',
      toggleTheme: () =>
        setOverrideMode((prev) => {
          const current = prev ?? (systemScheme === 'dark' ? 'dark' : 'light');
          return current === 'dark' ? 'light' : 'dark';
        }),
    }),
    [effectiveMode, systemScheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
