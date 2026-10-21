import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, Fragment, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { BP, C, E, R, T } from '@/constants/theme';

export type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Única familia de íconos de la app (Ionicons). */
export function Icono({ nombre, tam = 20, color = C.textoSecundario }: { nombre: NombreIcono; tam?: number; color?: string }) {
  return <Ionicons name={nombre} size={tam} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}

export function useEsAncho(min: number = BP.tablet) {
  return useWindowDimensions().width >= min;
}

/** Contenedor de pantalla: ancho de lectura, márgenes responsivos y nota de límites al final. */
export function Pantalla({ children, ancho = 760, pie = true }: { children: ReactNode; ancho?: number; pie?: boolean }) {
  const amplio = useEsAncho();
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContenido, amplio && styles.scrollAmplio]}>
      <View style={[styles.columna, { maxWidth: ancho }]}>
        {children}
        {pie && (
          <Text style={styles.pieLimites}>
            VibeCheck no es un servicio de salud: no diagnostica ni reemplaza a un profesional. Te conecta con servicios
            verificados.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

export function Encabezado({ titulo, subtitulo, accion }: { titulo: string; subtitulo?: string; accion?: ReactNode }) {
  return (
    <View style={styles.encabezado}>
      <View style={{ flex: 1, minWidth: 220, gap: E.xs }}>
        <Text style={T.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {subtitulo ? <Text style={T.secundario}>{subtitulo}</Text> : null}
      </View>
      {accion}
    </View>
  );
}

export function Seccion({ titulo, accion, children }: { titulo?: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: E.m }}>
      {(titulo || accion) && (
        <View style={styles.seccionCab}>
          {titulo ? (
            <Text style={T.subtitulo} accessibilityRole="header">
              {titulo}
            </Text>
          ) : (
            <View />
          )}
          {accion}
        </View>
      )}
      {children}
    </View>
  );
}

/** Superficie blanca. Úsala solo para agrupar contenido relacionado. */
export function Tarjeta({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.tarjeta, style]}>{children}</View>;
}

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';

export function Boton({
  texto,
  onPress,
  variante = 'primario',
  icono,
  colorIcono,
  deshabilitado,
  cargando,
  etiqueta,
  pequeno,
  style,
}: {
  texto: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  colorIcono?: string;
  deshabilitado?: boolean;
  cargando?: boolean;
  etiqueta?: string;
  pequeno?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = VARIANTES[variante];
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      style={({ pressed }) => [
        styles.boton,
        pequeno && styles.botonPequeno,
        variante === 'fantasma' && styles.botonFantasma,
        { backgroundColor: pressed && !inactivo ? v.presionado : v.fondo, borderColor: v.borde },
        inactivo && { opacity: 0.45 },
        style,
      ]}>
      {cargando ? (
        <ActivityIndicator color={v.texto} />
      ) : (
        <>
          {icono && <Icono nombre={icono} tam={pequeno ? 16 : 18} color={colorIcono ?? v.texto} />}
          <Text style={[styles.botonTexto, pequeno && styles.botonTextoPequeno, { color: v.texto }]}>{texto}</Text>
        </>
      )}
    </Pressable>
  );
}

const VARIANTES: Record<Variante, { fondo: string; presionado: string; texto: string; borde: string }> = {
  primario: { fondo: C.violeta, presionado: C.violetaHover, texto: C.textoInverso, borde: C.violeta },
  secundario: { fondo: C.superficie, presionado: C.neutroSuave, texto: C.texto, borde: C.borde },
  fantasma: { fondo: 'transparent', presionado: C.violetaSuave, texto: C.violeta, borde: 'transparent' },
  peligro: { fondo: C.peligroSuave, presionado: '#F9D9DF', texto: C.peligro, borde: C.peligroSuave },
};

export function BotonIcono({
  icono,
  etiqueta,
  onPress,
  color = C.textoSecundario,
}: {
  icono: NombreIcono;
  etiqueta: string;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      hitSlop={6}
      style={({ pressed }) => [styles.botonIcono, pressed && { backgroundColor: C.neutroSuave }]}>
      <Icono nombre={icono} color={color} />
    </Pressable>
  );
}

export function Enlace({ texto, onPress, icono = 'chevron-forward' }: { texto: string; onPress: () => void; icono?: NombreIcono | null }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={6} style={styles.enlace}>
      <Text style={styles.enlaceTexto}>{texto}</Text>
      {icono && <Icono nombre={icono} tam={16} color={C.violeta} />}
    </Pressable>
  );
}

export function Chip({ texto, activo, onPress, icono }: { texto: string; activo?: boolean; onPress: () => void; icono?: NombreIcono }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!activo }}
      style={({ pressed }) => [styles.chip, activo && styles.chipActivo, pressed && { opacity: 0.8 }]}>
      {(activo || icono) && <Icono nombre={activo ? 'checkmark' : icono!} tam={16} color={activo ? C.violeta : C.textoSecundario} />}
      <Text style={[styles.chipTexto, activo && { color: C.violeta }]}>{texto}</Text>
    </Pressable>
  );
}

/** Etiqueta neutra y discreta (ej. "Dato de prueba"). */
export function Etiqueta({ texto }: { texto: string }) {
  return (
    <View style={styles.etiqueta}>
      <Text style={T.notaFuerte}>{texto}</Text>
    </View>
  );
}

/** Estado con ícono + texto: el color nunca es la única señal. */
export function Estado({ icono, texto, color }: { icono: NombreIcono; texto: string; color: string }) {
  return (
    <View style={styles.estado}>
      <Icono nombre={icono} tam={16} color={color} />
      <Text style={[T.notaFuerte, { color }]}>{texto}</Text>
    </View>
  );
}

type TonoAviso = 'info' | 'alerta' | 'error' | 'desconexion';
const TONOS: Record<TonoAviso, { fondo: string; texto: string; icono: NombreIcono }> = {
  info: { fondo: C.violetaSuave, texto: C.indigo, icono: 'information-circle-outline' },
  alerta: { fondo: C.alertaSuave, texto: C.alerta, icono: 'alert-circle-outline' },
  error: { fondo: C.peligroSuave, texto: C.peligro, icono: 'close-circle-outline' },
  desconexion: { fondo: C.neutroSuave, texto: C.textoSecundario, icono: 'cloud-offline-outline' },
};

export function Aviso({ texto, tono = 'info', accion }: { texto: string; tono?: TonoAviso; accion?: ReactNode }) {
  const t = TONOS[tono];
  return (
    <View style={[styles.aviso, { backgroundColor: t.fondo }]} accessibilityRole="alert">
      <Icono nombre={t.icono} color={t.texto} />
      <View style={{ flex: 1, gap: E.s }}>
        <Text style={[T.cuerpo, { color: t.texto }]}>{texto}</Text>
        {accion}
      </View>
    </View>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <View style={styles.cargando} accessibilityLiveRegion="polite">
      <ActivityIndicator color={C.violeta} />
      <Text style={T.secundario}>{texto}</Text>
    </View>
  );
}

/** Lista con separadores finos en una sola superficie (en lugar de una tarjeta por fila). */
export function Lista({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.lista}>
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={styles.separador} />}
          {c}
        </Fragment>
      ))}
    </View>
  );
}

export function FilaLista({
  titulo,
  descripcion,
  icono,
  onPress,
  derecha,
}: {
  titulo: string;
  descripcion?: string;
  icono?: NombreIcono;
  onPress?: () => void;
  derecha?: ReactNode;
}) {
  const contenido = (
    <>
      {icono && (
        <View style={styles.filaIcono}>
          <Icono nombre={icono} color={C.violeta} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={T.cuerpoFuerte}>{titulo}</Text>
        {descripcion ? <Text style={T.nota}>{descripcion}</Text> : null}
      </View>
      {derecha ?? (onPress ? <Icono nombre="chevron-forward" tam={18} color={C.textoTenue} /> : null)}
    </>
  );
  if (!onPress) return <View style={styles.fila}>{contenido}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descripcion ? `${titulo}. ${descripcion}` : titulo}
      style={({ pressed }) => [styles.fila, pressed && { backgroundColor: C.fondo }]}>
      {contenido}
    </Pressable>
  );
}

export function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  return (
    <View style={{ gap: E.xs }}>
      <Text style={T.notaFuerte}>{etiqueta}</Text>
      <TextInput placeholderTextColor={C.textoTenue} accessibilityLabel={etiqueta} {...props} style={[styles.input, props.style]} />
    </View>
  );
}

export function Buscador(props: TextInputProps) {
  return (
    <View style={styles.buscador}>
      <Icono nombre="search" color={C.textoTenue} />
      <TextInput placeholderTextColor={C.textoTenue} {...props} style={styles.buscadorInput} />
    </View>
  );
}

export function Desplegable({ titulo, children, inicial = false }: { titulo: string; children: ReactNode; inicial?: boolean }) {
  const [abierto, setAbierto] = useState(inicial);
  return (
    <View>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={styles.desplegableCab}>
        <Text style={[T.notaFuerte, { color: C.violeta }]}>{titulo}</Text>
        <Icono nombre={abierto ? 'chevron-up' : 'chevron-down'} tam={16} color={C.violeta} />
      </Pressable>
      {abierto && <View style={{ paddingTop: E.s }}>{children}</View>}
    </View>
  );
}

export const estilosBase = StyleSheet.create({
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.borde,
    borderRadius: R.m,
    paddingHorizontal: E.l,
    fontSize: 15,
    backgroundColor: C.superficie,
    color: C.texto,
  },
});

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.fondo },
  scrollContenido: { paddingHorizontal: E.l, paddingTop: E.xl, paddingBottom: E.xxxl, alignItems: 'center' },
  scrollAmplio: { paddingHorizontal: E.xl, paddingTop: E.xxl },
  columna: { width: '100%', gap: E.xxl },
  pieLimites: { ...T.nota, color: C.textoTenue, textAlign: 'center', marginTop: E.l },
  encabezado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: E.m },
  seccionCab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: E.s, flexWrap: 'wrap' },
  tarjeta: {
    backgroundColor: C.superficie,
    borderRadius: R.l,
    borderWidth: 1,
    borderColor: C.borde,
    padding: E.xl,
    gap: E.m,
  },
  boton: {
    minHeight: 48,
    paddingHorizontal: E.xl,
    borderRadius: R.m,
    borderWidth: 1,
    flexDirection: 'row',
    gap: E.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonPequeno: { minHeight: 40, paddingHorizontal: E.l },
  botonFantasma: { paddingHorizontal: E.m },
  botonTexto: { fontSize: 15, fontWeight: '600' },
  botonTextoPequeno: { fontSize: 14 },
  botonIcono: { width: 40, height: 40, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', minHeight: 32 },
  enlaceTexto: { fontSize: 15, fontWeight: '600', color: C.violeta },
  chip: {
    minHeight: 40,
    paddingHorizontal: E.m + 2,
    borderRadius: R.pill,
    borderWidth: 1,
    borderColor: C.borde,
    backgroundColor: C.superficie,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs,
  },
  chipActivo: { backgroundColor: C.violetaSuave, borderColor: C.violetaSuave },
  chipTexto: { fontSize: 14, fontWeight: '600', color: C.texto },
  etiqueta: { backgroundColor: C.neutroSuave, borderRadius: R.s, paddingHorizontal: E.s, paddingVertical: 2, alignSelf: 'flex-start' },
  estado: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  aviso: { flexDirection: 'row', gap: E.m, padding: E.l, borderRadius: R.m, alignItems: 'flex-start' },
  cargando: { paddingVertical: E.xxl, alignItems: 'center', gap: E.m },
  lista: { backgroundColor: C.superficie, borderRadius: R.l, borderWidth: 1, borderColor: C.borde, overflow: 'hidden' },
  separador: { height: 1, backgroundColor: C.separador, marginLeft: E.l },
  fila: { flexDirection: 'row', alignItems: 'center', gap: E.m, paddingHorizontal: E.l, paddingVertical: E.l, minHeight: 56 },
  filaIcono: {
    width: 36,
    height: 36,
    borderRadius: R.m,
    backgroundColor: C.violetaSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: estilosBase.input,
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.borde,
    borderRadius: R.m,
    paddingHorizontal: E.l,
    backgroundColor: C.superficie,
  },
  buscadorInput: { flex: 1, fontSize: 15, color: C.texto, minHeight: 46 },
  desplegableCab: { flexDirection: 'row', alignItems: 'center', gap: E.xs, alignSelf: 'flex-start', minHeight: 32 },
});
