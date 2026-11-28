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
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF2F8',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primary: '#2563EB',
  primarySoft: '#DBEAFE',
  up: '#16A34A',
  upSoft: '#DCFCE7',
  down: '#DC2626',
  downSoft: '#FEE2E2',
  skeleton: '#E2E8F0',
  skeletonHighlight: '#F1F5F9',
  sma5: '#F59E0B',
  sma10: '#8B5CF6',
  ema5: '#06B6D4',
  ema20: '#EC4899',
};

export const DARK_THEME: ThemeColors = {
  mode: 'dark',
  background: '#0B1120',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  border: '#1F2937',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#3B82F6',
  primarySoft: '#1E3A8A',
  up: '#22C55E',
  upSoft: '#14532D',
  down: '#EF4444',
  downSoft: '#7F1D1D',
  skeleton: '#1E293B',
  skeletonHighlight: '#334155',
  sma5: '#FBBF24',
  sma10: '#A78BFA',
  ema5: '#22D3EE',
  ema20: '#F472B6',
};
