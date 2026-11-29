export interface ThemeColors {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  brandCyan: string;
  brandGreen: string;
  up: string;
  upSoft: string;
  down: string;
  downSoft: string;
  skeleton: string;
  skeletonHighlight: string;
  sma5: string;
  sma10: string;
  ema5: string;
  ema20: string;
}

export const LIGHT_THEME: ThemeColors = {
  mode: 'light',
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceElevated: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  primary: '#06b6d4',
  primarySoft: 'rgba(6, 182, 212, 0.12)',
  brandCyan: '#06b6d4',
  brandGreen: '#10b981',
  up: '#10b981',
  upSoft: 'rgba(16, 185, 129, 0.12)',
  down: '#ef4444',
  downSoft: 'rgba(239, 68, 68, 0.12)',
  skeleton: '#e2e8f0',
  skeletonHighlight: '#f1f5f9',
  sma5: '#f59e0b',
  sma10: '#3b82f6',
  ema5: '#8b5cf6',
  ema20: '#10b981',
};

export const DARK_THEME: ThemeColors = {
  mode: 'dark',
  background: '#0b1120',
  surface: '#111827',
  surfaceElevated: '#1e293b',
  border: '#334155',
  text: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  primary: '#06b6d4',
  primarySoft: 'rgba(6, 182, 212, 0.18)',
  brandCyan: '#06b6d4',
  brandGreen: '#10b981',
  up: '#10b981',
  upSoft: 'rgba(16, 185, 129, 0.18)',
  down: '#ef4444',
  downSoft: 'rgba(239, 68, 68, 0.18)',
  skeleton: '#1e293b',
  skeletonHighlight: '#334155',
  sma5: '#f59e0b',
  sma10: '#3b82f6',
  ema5: '#8b5cf6',
  ema20: '#10b981',
};
