import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1E293B',
    background: '#F3F5FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEF0FF',
    textSecondary: '#64748B',
  },
  dark: {
    text: '#1E293B',
    background: '#F3F5FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEF0FF',
    textSecondary: '#64748B',
  },
} as const;

/**
 * Sistema de diseño de VibeCheck.
 * Regla: el color comunica acción o estado, nunca decora.
 */
export const C = {
  // Identidad (usar con moderación)
  indigo: '#29265F', // títulos destacados, marca
  violeta: '#5948EE', // acción principal y enlaces
  violetaHover: '#4636D6',
  violetaSuave: '#EEEDFD', // selección, foco
  menta: '#59E4CE', // acento puntual de marca

  // Superficies
  fondo: '#F5F6FB',
  superficie: '#FFFFFF',
  borde: '#E3E6EF',
  separador: '#ECEEF4',

  // Texto
  texto: '#1D2033',
  textoSecundario: '#5B6279',
  textoTenue: '#8A90A6',
  textoInverso: '#FFFFFF',

  // Semánticos (siempre acompañados de ícono y texto)
  exito: '#14805E',
  exitoSuave: '#E7F6F0',
  alerta: '#9A5B05',
  alertaSuave: '#FDF4E3',
  peligro: '#C2213B',
  peligroSuave: '#FDECEF',
  neutroSuave: '#F0F2F7',
  whatsapp: '#0F7B6C',
} as const;

/** Escala tipográfica: 5 tamaños, 3 pesos. */
export const T = {
  display: { fontSize: 30, lineHeight: 38, fontWeight: '700', color: C.indigo, letterSpacing: -0.6 },
  titulo: { fontSize: 22, lineHeight: 30, fontWeight: '700', color: C.indigo, letterSpacing: -0.3 },
  subtitulo: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: C.texto },
  cuerpo: { fontSize: 15, lineHeight: 23, fontWeight: '400', color: C.texto },
  cuerpoFuerte: { fontSize: 15, lineHeight: 23, fontWeight: '600', color: C.texto },
  secundario: { fontSize: 15, lineHeight: 23, fontWeight: '400', color: C.textoSecundario },
  nota: { fontSize: 13, lineHeight: 19, fontWeight: '400', color: C.textoSecundario },
  notaFuerte: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: C.textoSecundario },
} as const;

/** Espaciado en múltiplos de 4. */
export const E = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const R = { s: 8, m: 12, l: 16, pill: 999 } as const;

/** Breakpoints responsive. */
export const BP = { tablet: 720, escritorio: 1024 } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = 64;
export const MaxContentWidth = 1440;
