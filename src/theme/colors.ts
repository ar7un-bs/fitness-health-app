export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: ThemeMode;
  bg: string;
  bgGradientTop: string;
  bgGradientBottom: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderLight: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  accent: string;
  accentDeep: string;
  accentSoft: string;
  onAccent: string;

  contrastBg: string;
  onContrast: string;

  dockBg: string;
  dockActiveBg: string;
  dockActiveIcon: string;
  dockInactiveIcon: string;

  barMuted: string;
  danger: string;
  dangerSoft: string;
}

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#121212',
  bgGradientTop: '#1E1E1E',
  bgGradientBottom: '#0A0A0A',
  bgElevated: '#1A1A1A',
  surface: '#1C1C1E',
  surfaceAlt: '#2C2C2E',
  border: 'rgba(255, 234, 0, 0.25)',
  borderLight: '#3A3A3C',

  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',

  accent: '#FFEA00', // Vibrant electric yellow
  accentDeep: '#CCBC00',
  accentSoft: 'rgba(255, 234, 0, 0.15)',
  onAccent: '#121212',

  contrastBg: '#FFFFFF',
  onContrast: '#121212',

  dockBg: 'rgba(28, 28, 30, 0.94)',
  dockActiveBg: '#FFEA00',
  dockActiveIcon: '#121212',
  dockInactiveIcon: '#6B7280',

  barMuted: '#3A3A3C',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
};

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F9FAFB',
  bgGradientTop: '#F3F4F6',
  bgGradientBottom: '#FFFFFF',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F4F6',
  border: 'rgba(255, 234, 0, 0.35)',
  borderLight: '#E5E7EB',

  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',

  accent: '#FFEA00', // Vibrant electric yellow in light mode as well
  accentDeep: '#CCBC00',
  accentSoft: 'rgba(255, 234, 0, 0.2)',
  onAccent: '#111827',

  contrastBg: '#111827',
  onContrast: '#FFFFFF',

  dockBg: 'rgba(255, 255, 255, 0.94)',
  dockActiveBg: '#FFEA00',
  dockActiveIcon: '#111827',
  dockInactiveIcon: '#9CA3AF',

  barMuted: '#E5E7EB',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.12)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
