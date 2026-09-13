import { Platform } from 'react-native';

export const colors = {
  navy: '#0A2540',
  navyDeep: '#001C37',
  cyan: '#00D4B2',
  cyanSoft: '#D8FFF7',
  aqua: '#06B6D4',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF4FF',
  text: '#0B1C30',
  muted: '#64748B',
  border: '#E2E8F0',
  success: '#10B981',
  successSoft: '#ECFDF5',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  infoSoft: '#E6F8FC',
};

export const shadow = Platform.select({
  web: { boxShadow: '0 10px 30px rgba(10,37,64,0.08)' } as object,
  default: {
    shadowColor: colors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
});

export const font = {
  heading: Platform.select({ web: 'Outfit, system-ui, sans-serif', default: 'System' }),
  body: Platform.select({ web: '"Plus Jakarta Sans", system-ui, sans-serif', default: 'System' }),
};

export const breakpoint = {
  tablet: 760,
  desktop: 1080,
};

