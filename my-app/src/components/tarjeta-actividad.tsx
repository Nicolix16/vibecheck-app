import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Icono, type NombreIcono } from '@/components/ui';
import { C, E, F, N, neo, R, T } from '@/constants/theme';
import type { Actividad } from '@/lib/api';

/** Sin tildes ni mayúsculas, para comparar categorías y búsquedas. */
export const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const ICONOS: Record<string, NombreIcono> = {
  deportes: 'football-outline',
  'arte y cultura': 'color-palette-outline',
  'salud y bienestar': 'leaf-outline',
  recreacion: 'game-controller-outline',
  'acompanamiento academico': 'school-outline',
  voluntariado: 'hand-left-outline',
  evento: 'megaphone-outline',
};
const COLORES: Record<string, string> = {
  deportes: C.menta,
  'arte y cultura': C.lavanda,
  'salud y bienestar': C.aqua,
  recreacion: C.amarillo,
  'acompanamiento academico': C.celeste,
  voluntariado: C.rosaHero,
  evento: C.amarillo,
};
/** Para categorías escritas por la institución que no están en la lista sugerida. */
const OTROS_COLORES = [C.celeste, C.rosa, C.menta, C.lavanda, C.aqua, C.amarillo];

export function colorCategoria(categoria: string) {
  const clave = normalizar(categoria);
  if (COLORES[clave]) return COLORES[clave];
  let h = 0;
  for (const ch of clave) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return OTROS_COLORES[h % OTROS_COLORES.length];
}

export const iconoCategoria = (categoria: string): NombreIcono => ICONOS[normalizar(categoria)] ?? 'sparkles-outline';

/** "16:00" → "4:00 p. m." */
export function hora12(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** "Lunes y miércoles · 16:00–18:00" → ["Lunes y miércoles", "4:00 p. m. – 6:00 p. m."] */
export function lineasHorario(horarioTexto: string): [string, string | null] {
  const [dias, horas] = horarioTexto.split(' · ');
  if (!horas) return [dias, null];
  const [ini, fin] = horas.split('–');
  return [dias, fin ? `${hora12(ini)} – ${hora12(fin)}` : horas];
}

/** La tarjeta de una actividad puntual se oculta 10 minutos después de su hora de fin. */
export const MARGEN_OCULTAR_MS = 10 * 60 * 1000;

export function finActividad(a: Pick<Actividad, 'fecha' | 'fechaFin'>) {
  if (a.fechaFin) return new Date(a.fechaFin);
  const fin = new Date(a.fecha);
  fin.setHours(24, 0, 0, 0); // sin hora de fin: dura todo su día
  return fin;
}

export const actividadVisible = (a: Pick<Actividad, 'fecha' | 'fechaFin'>, ahora: number) =>
  ahora < finActividad(a).getTime() + MARGEN_OCULTAR_MS;

/** Hora actual que se refresca sola, para ocultar tarjetas vencidas sin recargar. */
export function useAhora(cadaMs = 30000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return ahora;
}

/** Cuadrícula responsive: 3 columnas en escritorio, 2 en tableta y una sola columna fluida en móvil. */
export function GrillaTarjetas({ children }: { children: (celda: ViewStyle) => ReactNode }) {
  const [ancho, setAncho] = useState(0);
  const columnas = ancho >= 880 ? 3 : ancho >= 540 ? 2 : 1;
  const celda: ViewStyle = ancho ? { width: (ancho - E.xl * (columnas - 1)) / columnas } : { width: '100%' };
  return (
    <View style={styles.grilla} onLayout={(e) => setAncho(Math.floor(e.nativeEvent.layout.width))}>
      {children(celda)}
    </View>
  );
}

type Props = {
  titulo: string;
  categoria: string;
  /** URL absoluta de la imagen; sin ella se muestra el ícono de la categoría. */
  imagen?: string | null;
  /** Línea principal de la fecha (días) y secundaria (horas). */
  cuando: string;
  horas?: string | null;
  lugar: string;
  descripcion?: string | null;
  /** Etiquetas de estado como «Hoy» o «En curso ahora». */
  extra?: ReactNode;
  pie?: string | null;
};

/** Tarjeta independiente de una actividad de bienestar: título, categoría, imagen, fecha/hora, lugar y descripción. */
export function TarjetaActividad({ titulo, categoria, imagen, cuando, horas, lugar, descripcion, extra, pie }: Props) {
  const color = colorCategoria(categoria);
  return (
    <View style={[styles.tarjeta, { backgroundColor: color }]}>
      <View style={styles.cabecera}>
        <Text style={styles.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <View style={styles.categoria}>
          <Text style={styles.categoriaTexto}>{categoria}</Text>
        </View>
      </View>

      <View style={styles.marcoImagen}>
        {imagen ? (
          <Image source={{ uri: imagen }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Imagen de ${titulo}`} />
        ) : (
          <View style={styles.sinImagen}>
            <Icono nombre={iconoCategoria(categoria)} tam={44} color={C.tinta} />
          </View>
        )}
      </View>

      {extra ? <View style={styles.extra}>{extra}</View> : null}

      <View style={styles.dato}>
        <Icono nombre="calendar-outline" tam={20} color={C.tinta} />
        <View style={{ flex: 1 }}>
          <Text style={styles.datoTexto}>{cuando}</Text>
          {horas ? <Text style={styles.datoTexto}>{horas}</Text> : null}
        </View>
      </View>
      <View style={styles.dato}>
        <Icono nombre="location-outline" tam={20} color={C.tinta} />
        <Text style={[styles.datoTexto, { flex: 1 }]}>{lugar}</Text>
      </View>

      {descripcion || pie ? (
        <View style={styles.pie}>
          {descripcion ? <Text style={styles.descripcion}>{descripcion}</Text> : null}
          {pie ? <Text style={T.notaFuerte}>{pie}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: E.xl },
  tarjeta: { ...neo(C.superficie, N.sombraM, R.l), flexGrow: 1, padding: E.l, gap: E.m },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: E.s },
  titulo: { flexShrink: 1, fontSize: 22, lineHeight: 28, fontFamily: F.titulo, color: C.tinta, letterSpacing: -0.2 },
  categoria: {
    backgroundColor: C.superficie,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    borderRadius: R.s,
    paddingHorizontal: E.s,
    paddingVertical: 2,
    marginTop: 3,
  },
  categoriaTexto: { fontSize: 12, lineHeight: 16, fontFamily: F.textoFuerte, color: C.tinta },
  marcoImagen: {
    height: 150,
    borderRadius: R.m,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    overflow: 'hidden',
    backgroundColor: C.superficie,
  },
  sinImagen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  extra: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
  dato: { flexDirection: 'row', alignItems: 'flex-start', gap: E.m },
  datoTexto: { fontSize: 14, lineHeight: 20, fontFamily: F.textoMedio, color: C.tinta },
  pie: { gap: E.xs, borderTopWidth: N.bordeS, borderTopColor: C.tinta, paddingTop: E.m, marginTop: 'auto' },
  descripcion: { fontSize: 14, lineHeight: 20, fontFamily: F.texto, color: C.tinta },
});
