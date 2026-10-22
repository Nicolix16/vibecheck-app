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
 * Sistema de diseño de VibeCheck: "soft neobrutalism".
 * Pasteles planos, bordes negros gruesos y sombras sólidas sin desenfoque.
 */
export const C = {
  // Tinta: bordes, sombras y títulos
  tinta: '#141218',

  // Identidad
  indigo: '#141218', // títulos
  violeta: '#5B3EC6', // acción principal
  violetaHover: '#4A2FB0',
  violetaSuave: '#E2D8FA', // selección, foco
  lavanda: '#B8A6E3', // panel lateral, encabezados
  rosa: '#F4A7D6', // navegación activa
  rosaHero: '#FDA8B8', // tarjeta del ajolote
  coral: '#F26A6A', // pedir ayuda
  menta: '#8ED9B5', // selección positiva
  aqua: '#86D5CF',
  celeste: '#AED7EB',
  amarillo: '#FBE36B',
  naranja: '#F6A94A',

  // Superficies
  fondo: '#FAEAD2',
  superficie: '#FFF7EA',
  borde: '#141218',
  separador: '#E6D6BE',

  // Texto
  texto: '#141218',
  textoSecundario: '#3A3546',
  textoTenue: '#6F687A',
  textoInverso: '#FFFFFF',

  // Semánticos (siempre acompañados de ícono y texto)
  exito: '#13804A',
  exitoSuave: '#D5F2E2',
  alerta: '#8A5200',
  alertaSuave: '#FDEFC8',
  peligro: '#C2213B',
  peligroSuave: '#FDDDE2',
  neutroSuave: '#F1E6D4',
  whatsapp: '#0F7B6C',
} as const;

/**
 * Familias tipográficas (cargadas en app/_layout.tsx).
 * Títulos: Fredoka (redondeada). Texto, botones y menús: Quicksand.
 * Cada peso es su propia familia, así que no se usa fontWeight junto a ellas.
 */
export const F = {
  titulo: 'Fredoka_600SemiBold',
  tituloRegular: 'Fredoka_500Medium',
  texto: 'Quicksand_500Medium',
  textoMedio: 'Quicksand_600SemiBold',
  textoFuerte: 'Quicksand_700Bold',
} as const;

/** Escala tipográfica compacta. */
export const T = {
  display: { fontSize: 26, lineHeight: 32, fontFamily: F.titulo, color: C.indigo, letterSpacing: -0.2 },
  titulo: { fontSize: 22, lineHeight: 28, fontFamily: F.titulo, color: C.indigo, letterSpacing: -0.2 },
  subtitulo: { fontSize: 17, lineHeight: 23, fontFamily: F.titulo, color: C.texto },
  cuerpo: { fontSize: 15, lineHeight: 21, fontFamily: F.texto, color: C.texto },
  cuerpoFuerte: { fontSize: 15, lineHeight: 21, fontFamily: F.textoFuerte, color: C.texto },
  secundario: { fontSize: 15, lineHeight: 21, fontFamily: F.texto, color: C.textoSecundario },
  nota: { fontSize: 13, lineHeight: 18, fontFamily: F.texto, color: C.textoSecundario },
  notaFuerte: { fontSize: 13, lineHeight: 18, fontFamily: F.textoMedio, color: C.textoSecundario },
} as const;

/** Espaciado: interiores de tarjeta (xl) más generosos para que el contenido respire. */
export const E = { xs: 4, s: 8, m: 12, l: 14, xl: 22, xxl: 28, xxxl: 36 } as const;

export const R = { s: 8, m: 12, l: 16, pill: 999 } as const;

/** Neobrutalismo: grosor de borde y sombras sólidas. */
export const N = {
  borde: 2.5,
  bordeS: 2,
  sombra: `4px 4px 0px ${C.tinta}`,
  sombraM: `3px 3px 0px ${C.tinta}`,
  sombraS: `2px 2px 0px ${C.tinta}`,
  /** Tarjeta "apilada": una segunda hoja asoma detrás. */
  sombraPila: `5px 5px 0px -2px ${C.superficie}, 5px 5px 0px 0px ${C.tinta}`,
} as const;

/** Estilo de una superficie con borde grueso y sombra sólida. */
export const neo = (fondo: string = C.superficie, sombra: string = N.sombra, radio: number = R.l) =>
  ({ backgroundColor: fondo, borderWidth: N.borde, borderColor: C.tinta, borderRadius: radio, boxShadow: sombra }) as const;

/** Al presionar, el elemento "se hunde" sobre su sombra. */
export const hundido = { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `1px 1px 0px ${C.tinta}` } as const;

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
