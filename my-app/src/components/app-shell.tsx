import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { Slot, usePathname, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SPRITES_AJO } from '@/components/ajo';
import { entrada, salida } from '@/components/animacion';
import { AyudaYaModal } from '@/components/modales';
import { Icono, useEsAncho } from '@/components/ui';
import { C, E, F, hundido, N, neo, R } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';

type Ruta = '/' | '/ruta' | '/asistente' | '/directorio' | '/guias' | '/espacio';
type IconoNav = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Cada sección tiene su ícono de color, como en el diseño de referencia. */
const NAV: { href: Ruta; label: string; icono: IconoNav; color: string }[] = [
  { href: '/', label: 'Inicio', icono: 'home-variant', color: '#F2545B' },
  { href: '/ruta', label: 'Ruta', icono: 'map-marker-path', color: '#2E9E7A' },
  { href: '/asistente', label: 'Ajo', icono: 'chat-question', color: '#6A47D6' },
  { href: '/directorio', label: 'Directorio', icono: 'card-account-details', color: '#E58A1F' },
  { href: '/guias', label: 'Guías', icono: 'file-document', color: '#2BA59B' },
];

/** En la vista por defecto muestra los eventos de la ciudad; en un colegio/universidad muestra «Mi institución». */
const NAV_CIUDAD = { href: '/espacio' as Ruta, label: 'Eventos', icono: 'calendar-star' as IconoNav, color: '#3B6FD8' };
const NAV_INSTITUCION = { href: '/espacio' as Ruta, label: 'Mi institución', icono: 'school' as IconoNav, color: '#3B6FD8' };

const ANCHO_PANEL = 220;
const ANCHO_PANEL_COLAPSADO = 76;

export default function AppShell() {
  const router = useRouter();
  const pathname = usePathname();
  const escritorio = useEsAncho(860); // desde 860 px cabe el panel lateral
  const [ayuda, setAyuda] = useState(false);
  const [colapsado, setColapsado] = useState(false); // solo presentación del panel lateral
  const espacio = useEspacio();
  const itemEspacio = espacio.esInstitucion ? NAV_INSTITUCION : NAV_CIUDAD;
  const nav = [NAV[0], itemEspacio, ...NAV.slice(1)];

  const activo = (href: Ruta) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  if (escritorio) {
    return (
      <SafeAreaView style={styles.escritorio} edges={['top', 'bottom']}>
        <View style={[styles.panel, colapsado && styles.panelColapsado]}>
          <View style={[styles.panelCabecera, colapsado && { flexDirection: 'column', gap: E.m }]}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="VibeCheck, ir al inicio">
              <Text style={[styles.marca, colapsado && styles.marcaColapsada]}>{colapsado ? 'V' : 'VibeCheck'}</Text>
              {!colapsado && espacio.esInstitucion && espacio.datos && (
                <Text style={styles.espacioNombre} numberOfLines={2}>
                  {espacio.datos.nombre}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => setColapsado(!colapsado)}
              accessibilityRole="button"
              accessibilityLabel={colapsado ? 'Expandir menú' : 'Contraer menú'}
              accessibilityState={{ expanded: !colapsado }}
              style={({ pressed }) => [styles.alternar, pressed && hundido]}>
              <Icono nombre={colapsado ? 'chevron-forward' : 'chevron-back'} tam={16} color={C.tinta} />
            </Pressable>
          </View>

          <View style={styles.navLista} accessibilityRole="tablist">
            {nav.map((n) => {
              const a = activo(n.href);
              return (
                <Pressable
                  key={n.href}
                  onPress={() => router.push(n.href)}
                  accessibilityRole="tab"
                  accessibilityLabel={n.label}
                  accessibilityState={{ selected: a }}
                  style={({ pressed }) => [
                    styles.navItem,
                    colapsado && styles.navItemColapsado,
                    a && styles.navItemActivo,
                    pressed && (a ? hundido : styles.navPresionado),
                  ]}>
                  <MaterialCommunityIcons name={n.icono} size={24} color={n.color} />
                  {!colapsado && <Text style={styles.navTexto}>{n.label}</Text>}
                </Pressable>
              );
            })}
          </View>

          <View style={{ flex: 1 }} />

          <Pressable
            onPress={() => router.push('/colegio')}
            accessibilityRole="link"
            accessibilityLabel="Acceso para instituciones"
            style={({ pressed }) => [
              styles.accesoInst,
              colapsado && { justifyContent: 'center', paddingHorizontal: 0 },
              pathname.startsWith('/colegio') && styles.accesoInstActivo,
              pressed && hundido,
            ]}>
            <Icono nombre="business-outline" tam={colapsado ? 22 : 18} color={C.tinta} />
            {!colapsado && <Text style={styles.accesoInstTexto}>Acceso instituciones</Text>}
          </Pressable>

          <BotonPedirAyuda onPress={() => setAyuda(true)} compacto={colapsado} />
        </View>

        <View style={{ flex: 1 }}>
          <Slot />
        </View>

        <AvisoEspacio abajo={E.xl} />
        <AyudaYaModal visible={ayuda} onCerrar={() => setAyuda(false)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.movil} edges={['top', 'bottom']}>
      <View style={styles.cabecera}>
        <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="VibeCheck, ir al inicio">
          <Text style={styles.marcaMovil}>VibeCheck</Text>
          {espacio.esInstitucion && espacio.datos && (
            <Text style={styles.espacioNombre} numberOfLines={1}>
              {espacio.datos.nombre}
            </Text>
          )}
        </Pressable>
        <View style={styles.acciones}>
          <Pressable
            onPress={() => setAyuda(true)}
            style={({ pressed }) => [styles.ayudaMovil, pressed && hundido]}
            accessibilityRole="button"
            accessibilityLabel="Pedir ayuda ahora: ver líneas de atención 24 horas">
            <Icono nombre="call" tam={16} color={C.textoInverso} />
            <Text style={styles.ayudaMovilTexto}>Ayuda</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/colegio')}
            style={({ pressed }) => [styles.accesoMovil, pressed && hundido]}
            accessibilityRole="link"
            accessibilityLabel="Acceso para instituciones">
            <Icono nombre="business-outline" tam={20} color={C.tinta} />
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <Slot />
      </View>

      <View style={styles.tabBar} accessibilityRole="tablist">
        {nav.map((n) => {
          const a = activo(n.href);
          return (
            <Pressable
              key={n.href}
              onPress={() => router.push(n.href)}
              style={styles.tab}
              accessibilityRole="tab"
              accessibilityLabel={n.label}
              accessibilityState={{ selected: a }}>
              <View style={[styles.tabIcono, a && styles.tabIconoActivo]}>
                <MaterialCommunityIcons name={n.icono} size={22} color={n.color} />
              </View>
              <Text style={[styles.tabTexto, a && { fontFamily: F.textoFuerte }]} numberOfLines={1}>
                {n.href === '/espacio' ? (espacio.esInstitucion ? 'Institución' : 'Eventos') : n.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AvisoEspacio abajo={78} />
      <AyudaYaModal visible={ayuda} onCerrar={() => setAyuda(false)} />
    </SafeAreaView>
  );
}

/** Aviso flotante cuando la institución actualiza el espacio mientras la app está abierta. */
function AvisoEspacio({ abajo }: { abajo: number }) {
  const router = useRouter();
  const espacio = useEspacio();
  if (!espacio.aviso) return null;
  return (
    <View pointerEvents="box-none" style={[styles.avisoContenedor, { bottom: abajo }]}>
    <Animated.View
      entering={entrada('arriba', 0, 320)}
      exiting={salida}
      style={styles.aviso}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite">
      <Image source={SPRITES_AJO.colegio} style={{ width: 40, height: 36 }} contentFit="contain" />
      <Text style={styles.avisoTexto}>{espacio.aviso}</Text>
      <Pressable
        onPress={() => {
          espacio.cerrarAviso();
          router.push('/espacio');
        }}
        accessibilityRole="button"
        style={({ pressed }) => [styles.avisoBoton, pressed && hundido]}>
        <Text style={styles.avisoBotonTexto}>Ver</Text>
      </Pressable>
    </Animated.View>
    </View>
  );
}

function BotonPedirAyuda({ onPress, compacto }: { onPress: () => void; compacto?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.pedirAyuda, compacto && { minHeight: 42 }, pressed && hundido]}
      accessibilityRole="button"
      accessibilityLabel="Ayuda ya: ver líneas de atención 24 horas">
      <Icono nombre="call" tam={compacto ? 20 : 18} color={C.textoInverso} />
      {!compacto && <Text style={styles.pedirAyudaTexto}>Pedir Ayuda</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Escritorio
  escritorio: { flex: 1, flexDirection: 'row', backgroundColor: C.fondo },
  panel: {
    width: ANCHO_PANEL,
    backgroundColor: C.lavanda,
    borderRightWidth: 4,
    borderRightColor: C.tinta,
    paddingHorizontal: E.m,
    paddingTop: E.xl,
    paddingBottom: E.l,
  },
  panelColapsado: { width: ANCHO_PANEL_COLAPSADO, paddingHorizontal: E.s },
  panelCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: E.s,
    marginBottom: E.xxl,
    marginRight: E.s,
  },
  marca: { fontSize: 22, fontFamily: F.titulo, color: C.tinta, letterSpacing: -0.5, marginLeft: 2 },
  marcaColapsada: { fontSize: 24, marginLeft: 0, textAlign: 'center' },
  alternar: {
    ...neo(C.superficie, N.sombraS, R.s),
    borderWidth: N.bordeS,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemColapsado: { justifyContent: 'center', paddingHorizontal: 0 },
  navLista: { gap: E.s },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
    minHeight: 42,
    paddingHorizontal: E.m,
    borderRadius: R.m,
    borderWidth: N.borde,
    borderColor: 'transparent',
    marginRight: E.s,
  },
  navItemActivo: { ...neo(C.rosa, N.sombraM, R.m) },
  navPresionado: { backgroundColor: 'rgba(255,255,255,0.25)' },
  navTexto: { fontSize: 16, fontFamily: F.textoFuerte, color: C.tinta },
  pedirAyuda: {
    ...neo(C.coral, N.sombraM, R.m),
    minHeight: 44,
    marginTop: E.s,
    marginRight: E.s,
    flexDirection: 'row',
    gap: E.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pedirAyudaTexto: { fontSize: 16, fontFamily: F.textoFuerte, color: C.textoInverso },

  // Móvil
  movil: { flex: 1, backgroundColor: C.fondo },
  cabecera: {
    height: 54,
    backgroundColor: C.lavanda,
    borderBottomWidth: N.borde,
    borderBottomColor: C.tinta,
    paddingHorizontal: E.l,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: E.m,
  },
  espacioNombre: { fontSize: 12, lineHeight: 15, fontFamily: F.textoMedio, color: C.textoSecundario, maxWidth: 180 },
  marcaMovil: { fontSize: 19, fontFamily: F.titulo, color: C.tinta, letterSpacing: -0.6 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: E.s },
  avisoContenedor: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: E.l },
  aviso: {
    ...neo(C.amarillo, N.sombra, R.l),
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
    paddingVertical: E.s,
    paddingLeft: E.m,
    paddingRight: E.s,
  },
  avisoTexto: { flexShrink: 1, fontSize: 15, fontFamily: F.textoFuerte, color: C.tinta },
  avisoBoton: { ...neo(C.violeta, N.sombraS, R.m), borderWidth: N.bordeS, paddingHorizontal: E.l, minHeight: 38, justifyContent: 'center' },
  avisoBotonTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.textoInverso },
  accesoInst: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    minHeight: 42,
    paddingHorizontal: E.m,
    marginBottom: E.m,
    marginRight: E.s,
    borderRadius: R.m,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    backgroundColor: C.superficie,
  },
  accesoInstActivo: { backgroundColor: C.rosa },
  accesoInstTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.tinta },
  accesoMovil: {
    ...neo(C.superficie, N.sombraS, R.pill),
    borderWidth: N.bordeS,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayudaMovil: {
    ...neo(C.coral, N.sombraS, R.pill),
    borderWidth: N.bordeS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs + 2,
    minHeight: 34,
    paddingHorizontal: E.m,
  },
  ayudaMovilTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.textoInverso },
  tabBar: {
    minHeight: 54,
    backgroundColor: C.superficie,
    borderTopWidth: N.borde,
    borderTopColor: C.tinta,
    flexDirection: 'row',
    paddingVertical: E.xs + 2,
    paddingHorizontal: E.xs,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabIcono: {
    width: 42,
    height: 28,
    borderRadius: R.s,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconoActivo: { ...neo(C.rosa, `2px 2px 0px ${C.tinta}`, R.s), borderWidth: 2 },
  tabTexto: { fontSize: 11.5, fontFamily: F.textoFuerte, color: C.tinta },
});
