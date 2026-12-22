import { usePreferenceStore } from '../store/usePreferenceStore';

export interface ThemeColors {
  // Brand Emerald
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  primaryTint: string;
  primaryBtn: string;

  // Alert & Status Colors
  warning: string;
  warningBg: string;
  warningText: string;
  danger: string;
  dangerBg: string;
  dangerText: string;
  dangerBorder: string;
  dangerBtn: string;
  success: string;
  successBg: string;

  // Surfaces & Backgrounds
  background: string;
  card: string;
  cardSecondary: string;
  cardBorder: string;
  divider: string;
  inputBg: string;
  inputBorder: string;
  headerBg: string;
  tabBarBg: string;
  overlayBg: string;
  heroBannerBg: string;
  progressTrack: string;
  barMuted: string;

  // Text Colors
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textWhite: string;

  // Chips & Badges
  chipBg: string;
  chipActiveBg: string;
  chipActiveText: string;

  isDark: boolean;
}

export const LIGHT_COLORS: ThemeColors = {
  primary: '#059669',
  primaryDark: '#047857',
  primaryLight: '#10B981',
  primarySoft: '#ECFDF5',
  primaryTint: '#D1FAE5',
  primaryBtn: '#059669',

  warning: '#D97706',
  warningBg: '#FEF3C7',
  warningText: '#92400E',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  dangerText: '#991B1B',
  dangerBorder: '#FECACA',
  dangerBtn: '#DC2626',
  success: '#059669',
  successBg: '#D1FAE5',

  background: '#F8FAFC',
  card: '#FFFFFF',
  cardSecondary: '#F8FAFC',
  cardBorder: '#E2E8F0',
  divider: '#F1F5F9',
  inputBg: '#F8FAFC',
  inputBorder: '#E2E8F0',
  headerBg: '#FFFFFF',
  tabBarBg: 'rgba(255, 255, 255, 0.97)',
  overlayBg: 'rgba(15, 23, 42, 0.5)',
  heroBannerBg: '#059669',
  progressTrack: '#E2E8F0',
  barMuted: '#CBD5E1',

  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textWhite: '#FFFFFF',

  chipBg: '#F1F5F9',
  chipActiveBg: '#059669',
  chipActiveText: '#FFFFFF',

  isDark: false,
};

export const DARK_COLORS: ThemeColors = {
  primary: '#10B981',
  primaryDark: '#34D399',
  primaryLight: '#34D399',
  primarySoft: '#0D2B24',
  primaryTint: '#115E49',
  primaryBtn: '#059669',

  warning: '#F59E0B',
  warningBg: '#332208',
  warningText: '#FCD34D',
  danger: '#F87171',
  dangerBg: '#3B151A',
  dangerText: '#FCA5A5',
  dangerBorder: '#7F1D1D',
  dangerBtn: '#DC2626',
  success: '#10B981',
  successBg: '#064E3B',

  background: '#0B1120',
  card: '#111827',
  cardSecondary: '#1E293B',
  cardBorder: '#263244',
  divider: '#1E293B',
  inputBg: '#1E293B',
  inputBorder: '#334155',
  headerBg: '#111827',
  tabBarBg: 'rgba(17, 24, 39, 0.96)',
  overlayBg: 'rgba(2, 6, 23, 0.75)',
  heroBannerBg: '#065F46',
  progressTrack: '#263244',
  barMuted: '#334155',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textWhite: '#FFFFFF',

  chipBg: '#1E293B',
  chipActiveBg: '#059669',
  chipActiveText: '#FFFFFF',

  isDark: true,
};

export const COLORS = LIGHT_COLORS;

export const SHADOWS = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHover: {
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
};

export const DARK_SHADOWS = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHover: {
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
};

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? DARK_COLORS : LIGHT_COLORS;
}

export function useAppTheme() {
  const isDark = usePreferenceStore((s) => s.darkMode);
  const colors = getThemeColors(isDark);
  const shadows = isDark ? DARK_SHADOWS : SHADOWS;
  return { isDark, colors, shadows };
}
