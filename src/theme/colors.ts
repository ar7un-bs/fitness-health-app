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
  bg: '#121510',
  bgGradientTop: '#1A2016',
  bgGradientBottom: '#0E110D',
  bgElevated: '#181C15',
  surface: '#1F251C',
  surfaceAlt: '#282F24',
  border: '#2E3629',
  borderLight: '#3D4737',

  textPrimary: '#F4F6F0',
  textSecondary: '#A4AC9D',
  textMuted: '#6F7769',

  accent: '#B8EC1E',
  accentDeep: '#98CA0F',
  accentSoft: 'rgba(184, 236, 30, 0.14)',
  onAccent: '#11140E',

  contrastBg: '#FFFFFF',
  onContrast: '#121510',

  dockBg: '#FFFFFF',
  dockActiveBg: '#161A13',
  dockActiveIcon: '#FFFFFF',
  dockInactiveIcon: '#8B9385',

  barMuted: '#E6EAE1',
  danger: '#E36D6D',
  dangerSoft: 'rgba(227, 109, 109, 0.14)',
};

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F3F5EF',
  bgGradientTop: '#EAEFE3',
  bgGradientBottom: '#F5F7F2',
  bgElevated: '#E8ECE2',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEFE6',
  border: '#DDE2D6',
  borderLight: '#CBD2C2',

  textPrimary: '#141811',
  textSecondary: '#5B6355',
  textMuted: '#8B9384',

  accent: '#B2E618',
  accentDeep: '#95C60B',
  accentSoft: 'rgba(178, 230, 24, 0.22)',
  onAccent: '#121510',

  contrastBg: '#161A13',
  onContrast: '#FFFFFF',

  dockBg: '#161A13',
  dockActiveBg: '#B8EC1E',
  dockActiveIcon: '#121510',
  dockInactiveIcon: '#8D9687',

  barMuted: '#22281E',
  danger: '#C94A4A',
  dangerSoft: 'rgba(201, 74, 74, 0.12)',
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
