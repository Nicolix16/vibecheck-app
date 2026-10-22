import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, Fragment, isValidElement, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';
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

import Animated from 'react-native-reanimated';

import { entrada, salida } from '@/components/animacion';
import { BP, C, E, F, hundido, N, neo, R, T } from '@/constants/theme';

export type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Única familia de íconos de la app (Ionicons). */
export function Icono({ nombre, tam = 20, color = C.textoSecundario }: { nombre: NombreIcono; tam?: number; color?: string }) {
  return <Ionicons name={nombre} size={tam} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}

export function useEsAncho(min: number = BP.tablet) {
  return useWindowDimensions().width >= min;
}

/** Saca los hijos de los Fragments para que cada bloque reciba su propio espaciado y animación. */
function aplanar(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((c) =>
    isValidElement(c) && c.type === Fragment ? aplanar((c as ReactElement<{ children?: ReactNode }>).props.children) : [c]
  );
}

/** Contenedor de pantalla: ancho de lectura, márgenes responsivos y nota de límites al final. */
export function Pantalla({ children, ancho = 760, pie = true }: { children: ReactNode; ancho?: number; pie?: boolean }) {
  const amplio = useEsAncho();
  return (
    <ScrollView
      style={styles.scroll}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.scrollContenido, amplio && styles.scrollAmplio]}>
      <View style={[styles.columna, amplio && { gap: E.xl + 4 }, { maxWidth: ancho }]}>
        {/* Cada bloque de la pantalla entra escalonado, de arriba hacia abajo. */}
        {aplanar(children)
          .filter(Boolean)
          .map((c, i) => (
            <Animated.View key={i} entering={entrada('abajo', i)}>
              {c}
            </Animated.View>
          ))}
        {pie && (
          <Animated.View entering={entrada('suave', 4)}>
            <PieLimites />
          </Animated.View>
        )}
      </View>
    </ScrollView>
  );
}

/** Franja lavanda con los límites de la app (aparece al final de cada pantalla). */
export function PieLimites() {
  return (
    <View style={styles.pieLimites}>
      <Text style={styles.pieTexto}>
        VibeCheck no es un servicio de salud: <Text style={{ fontFamily: F.textoFuerte }}>no diagnostica ni reemplaza a un profesional.</Text>{' '}
        Te conecta con servicios verificados.
      </Text>
    </View>
  );
}

/** Encabezado en caja lavanda con borde grueso, como en el diseño de referencia. */
export function Encabezado({
  titulo,
  subtitulo,
  accion,
  insignia,
  fondo = C.lavanda,
}: {
  titulo: string;
  subtitulo?: string;
  accion?: ReactNode;
  insignia?: string;
  fondo?: string;
}) {
  const amplio = useEsAncho();
  return (
    <View style={[styles.encabezado, { backgroundColor: fondo }]}>
      <View style={{ flex: 1, minWidth: 220, gap: E.xs }}>
        <Text style={[T.titulo, amplio && { fontSize: 23, lineHeight: 30 }]} accessibilityRole="header">
          {titulo}
        </Text>
        {subtitulo ? <Text style={[T.cuerpo, { color: C.texto }]}>{subtitulo}</Text> : null}
      </View>
      {insignia ? (
        <View style={styles.insignia}>
          <Text style={styles.insigniaTexto}>{insignia}</Text>
        </View>
      ) : null}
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

/** Superficie crema con borde grueso y sombra sólida. */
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
  const fantasma = variante === 'fantasma';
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
        fantasma ? styles.botonFantasma : styles.botonNeo,
        { backgroundColor: pressed && !inactivo ? v.presionado : v.fondo },
        pressed && !inactivo && !fantasma && hundido,
        inactivo && { opacity: 0.5 },
        style,
      ]}>
      {cargando ? (
        <ActivityIndicator color={v.texto} />
      ) : (
        <>
          {icono && <Icono nombre={icono} tam={pequeno ? 16 : 20} color={colorIcono ?? v.texto} />}
          <Text style={[styles.botonTexto, pequeno && styles.botonTextoPequeno, { color: v.texto }]}>{texto}</Text>
        </>
      )}
    </Pressable>
  );
}

const VARIANTES: Record<Variante, { fondo: string; presionado: string; texto: string }> = {
  primario: { fondo: C.violeta, presionado: C.violetaHover, texto: C.textoInverso },
  secundario: { fondo: C.superficie, presionado: C.neutroSuave, texto: C.texto },
  fantasma: { fondo: 'transparent', presionado: C.violetaSuave, texto: C.violeta },
  peligro: { fondo: C.coral, presionado: '#E05555', texto: C.textoInverso },
};

export function BotonIcono({
  icono,
  etiqueta,
  onPress,
  color = C.texto,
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
      style={({ pressed }) => [styles.botonIcono, pressed && { backgroundColor: C.violetaSuave }]}>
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
      style={({ pressed }) => [styles.chip, activo && styles.chipActivo, pressed && hundido]}>
      {(activo || icono) && <Icono nombre={activo ? 'checkmark' : icono!} tam={17} color={C.texto} />}
      <Text style={styles.chipTexto}>{texto}</Text>
    </Pressable>
  );
}

/** Etiqueta neutra y discreta (ej. "Dato de prueba"). */
export function Etiqueta({ texto }: { texto: string }) {
  return (
    <View style={styles.etiqueta}>
      <Text style={[T.notaFuerte, { color: C.texto }]}>{texto}</Text>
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
  info: { fondo: C.celeste, texto: C.texto, icono: 'information-circle-outline' },
  alerta: { fondo: C.alertaSuave, texto: C.alerta, icono: 'alert-circle-outline' },
  error: { fondo: C.peligroSuave, texto: C.peligro, icono: 'close-circle-outline' },
  desconexion: { fondo: C.neutroSuave, texto: C.textoSecundario, icono: 'cloud-offline-outline' },
};

export function Aviso({ texto, tono = 'info', accion }: { texto: string; tono?: TonoAviso; accion?: ReactNode }) {
  const t = TONOS[tono];
  return (
    <Animated.View entering={entrada('zoom', 0, 260)} style={[styles.aviso, { backgroundColor: t.fondo }]} accessibilityRole="alert">
      <Icono nombre={t.icono} color={t.texto} />
      <View style={{ flex: 1, gap: E.s }}>
        <Text style={[T.cuerpo, { color: t.texto }]}>{texto}</Text>
        {accion}
      </View>
    </Animated.View>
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

/** Lista con separadores en una sola superficie (en lugar de una tarjeta por fila). */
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
          <Icono nombre={icono} color={C.texto} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={T.cuerpoFuerte}>{titulo}</Text>
        {descripcion ? <Text style={T.nota}>{descripcion}</Text> : null}
      </View>
      {derecha ?? (onPress ? <Icono nombre="chevron-forward" tam={20} color={C.texto} /> : null)}
    </>
  );
  if (!onPress) return <View style={styles.fila}>{contenido}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descripcion ? `${titulo}. ${descripcion}` : titulo}
      style={({ pressed }) => [styles.fila, pressed && { backgroundColor: C.violetaSuave }]}>
      {contenido}
    </Pressable>
  );
}

export function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  return (
    <View style={{ gap: E.xs }}>
      <Text style={[T.notaFuerte, { color: C.texto }]}>{etiqueta}</Text>
      <TextInput placeholderTextColor={C.textoTenue} accessibilityLabel={etiqueta} {...props} style={[styles.input, props.style]} />
    </View>
  );
}

export function Buscador(props: TextInputProps) {
  return (
    <View style={styles.buscador}>
      <Icono nombre="search" tam={22} color={C.texto} />
      <TextInput placeholderTextColor={C.textoSecundario} {...props} style={styles.buscadorInput} />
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
        <Text style={[T.cuerpoFuerte, { flexShrink: 1 }]}>{titulo}</Text>
        <Icono nombre={abierto ? 'chevron-up' : 'chevron-down'} tam={18} color={C.texto} />
      </Pressable>
      {abierto && (
        <Animated.View entering={entrada('abajo', 0, 240)} exiting={salida} style={{ paddingTop: E.s }}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

export const estilosBase = StyleSheet.create({
  input: {
    minHeight: 43,
    minWidth: 0,
    flexShrink: 1,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    borderRadius: R.m,
    paddingHorizontal: E.m,
    fontSize: 16,
    fontFamily: F.texto,
    backgroundColor: C.superficie,
    color: C.texto,
    boxShadow: N.sombraS,
  },
});

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.fondo },
  scrollContenido: { paddingHorizontal: E.l, paddingTop: E.xl, paddingBottom: E.xxxl, alignItems: 'center' },
  scrollAmplio: { paddingHorizontal: E.xxl, paddingTop: E.xxl + 4 },
  columna: { width: '100%', gap: E.xl },
  pieLimites: {
    ...neo(C.lavanda, N.sombraM, R.m),
    paddingHorizontal: E.l,
    paddingVertical: E.m,
    marginTop: E.s,
  },
  pieTexto: { fontSize: 13, lineHeight: 18, fontFamily: F.textoMedio, color: C.texto, textAlign: 'center' },
  encabezado: {
    ...neo(C.lavanda),
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: E.m,
    paddingHorizontal: E.xl,
    paddingVertical: E.l + 2,
  },
  insignia: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    paddingHorizontal: E.m,
    paddingVertical: E.xs + 2,
  },
  insigniaTexto: { fontSize: 15, fontFamily: F.textoFuerte, color: C.texto },
  seccionCab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: E.s, flexWrap: 'wrap' },
  tarjeta: {
    ...neo(),
    padding: E.xl,
    gap: E.m,
  },
  boton: {
    minHeight: 41,
    paddingHorizontal: E.xl,
    borderRadius: R.m,
    flexDirection: 'row',
    gap: E.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonNeo: { borderWidth: N.bordeS, borderColor: C.tinta, boxShadow: N.sombraM },
  botonPequeno: { minHeight: 40, paddingHorizontal: E.l },
  botonFantasma: { paddingHorizontal: E.m, borderWidth: 0 },
  botonTexto: { fontSize: 14, fontFamily: F.textoFuerte },
  botonTextoPequeno: { fontSize: 14 },
  botonIcono: { width: 40, height: 40, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', minHeight: 32 },
  enlaceTexto: { fontSize: 15, fontFamily: F.textoFuerte, color: C.violeta },
  chip: {
    minHeight: 42,
    paddingHorizontal: E.l,
    borderRadius: R.pill,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    backgroundColor: C.superficie,
    boxShadow: N.sombraS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs + 2,
  },
  chipActivo: { backgroundColor: C.lavanda },
  chipTexto: { fontSize: 15, fontFamily: F.textoFuerte, color: C.texto },
  etiqueta: {
    backgroundColor: C.amarillo,
    borderWidth: 2,
    borderColor: C.tinta,
    borderRadius: R.s,
    paddingHorizontal: E.s,
    paddingVertical: 1,
    alignSelf: 'flex-start',
  },
  estado: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  aviso: {
    flexDirection: 'row',
    gap: E.m,
    padding: E.l,
    borderRadius: R.m,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    alignItems: 'flex-start',
  },
  cargando: { paddingVertical: E.xxl, alignItems: 'center', gap: E.m },
  lista: { ...neo(), overflow: 'hidden' },
  separador: { height: 2, backgroundColor: C.separador },
  fila: { flexDirection: 'row', alignItems: 'center', gap: E.m, paddingHorizontal: E.l, paddingVertical: E.l, minHeight: 52 },
  filaIcono: {
    width: 40,
    height: 40,
    borderRadius: R.s,
    borderWidth: 2,
    borderColor: C.tinta,
    backgroundColor: C.lavanda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: estilosBase.input,
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    minHeight: 44,
    borderWidth: N.borde,
    borderColor: C.tinta,
    borderRadius: R.pill,
    paddingHorizontal: E.l + 2,
    backgroundColor: C.superficie,
    boxShadow: N.sombraS,
  },
  buscadorInput: { flex: 1, fontSize: 14, fontFamily: F.texto, color: C.texto, minHeight: 41 },
  desplegableCab: { flexDirection: 'row', alignItems: 'center', gap: E.xs, alignSelf: 'flex-start', minHeight: 36 },
});
