import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Slot, usePathname, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AyudaYaModal } from '@/components/modales';
import { Icono, useEsAncho } from '@/components/ui';
import { C, E, F, hundido, N, neo, R } from '@/constants/theme';
import { salidaRapida } from '@/lib/accesibilidad';

type Ruta = '/' | '/ruta' | '/asistente' | '/directorio' | '/guias';
type IconoNav = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Cada sección tiene su ícono de color, como en el diseño de referencia. */
const NAV: { href: Ruta; label: string; icono: IconoNav; color: string }[] = [
  { href: '/', label: 'Inicio', icono: 'home-variant', color: '#F2545B' },
  { href: '/ruta', label: 'Ruta', icono: 'map-marker-path', color: '#2E9E7A' },
  { href: '/asistente', label: 'VibeBot', icono: 'robot-happy', color: '#6A47D6' },
  { href: '/directorio', label: 'Directorio', icono: 'card-account-details', color: '#E58A1F' },
  { href: '/guias', label: 'Guías', icono: 'file-document', color: '#2BA59B' },
];

const ANCHO_PANEL = 220;
const ANCHO_PANEL_COLAPSADO = 76;

export default function AppShell() {
  const router = useRouter();
  const pathname = usePathname();
  const escritorio = useEsAncho(860); // desde 860 px cabe el panel lateral
  const [ayuda, setAyuda] = useState(false);
  const [colapsado, setColapsado] = useState(false); // solo presentación del panel lateral

  if (pathname === '/neutral') return <Slot />;

  const activo = (href: Ruta) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  if (escritorio) {
    return (
      <SafeAreaView style={styles.escritorio} edges={['top', 'bottom']}>
        <View style={[styles.panel, colapsado && styles.panelColapsado]}>
          <View style={[styles.panelCabecera, colapsado && { flexDirection: 'column', gap: E.m }]}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="VibeCheck, ir al inicio">
              <Text style={[styles.marca, colapsado && styles.marcaColapsada]}>{colapsado ? 'V' : 'VibeCheck'}</Text>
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
            {NAV.map((n) => {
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

          <TarjetaPerfil soloAvatar={colapsado} />

          <Pressable
            onPress={() => salidaRapida(router)}
            style={[styles.salir, colapsado && { justifyContent: 'center', paddingHorizontal: 0, marginRight: E.s }]}
            accessibilityRole="button"
            accessibilityLabel="Salir rápido: cerrar la app y abrir una página neutral">
            <Icono nombre="exit-outline" tam={colapsado ? 22 : 18} color={C.texto} />
            {!colapsado && <Text style={styles.salirTexto}>Salir rápido</Text>}
          </Pressable>

          <BotonPedirAyuda onPress={() => setAyuda(true)} compacto={colapsado} />
        </View>

        <View style={{ flex: 1 }}>
          <Slot />
        </View>

        <AyudaYaModal visible={ayuda} onCerrar={() => setAyuda(false)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.movil} edges={['top', 'bottom']}>
      <View style={styles.cabecera}>
        <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="VibeCheck, ir al inicio">
          <Text style={styles.marcaMovil}>VibeCheck</Text>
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
            onPress={() => salidaRapida(router)}
            style={({ pressed }) => [styles.salirMovil, pressed && hundido]}
            accessibilityRole="button"
            accessibilityLabel="Salir rápido: cerrar la app y abrir una página neutral">
            <Icono nombre="exit-outline" tam={20} color={C.texto} />
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <Slot />
      </View>

      <View style={styles.tabBar} accessibilityRole="tablist">
        {NAV.map((n) => {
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
                {n.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AyudaYaModal visible={ayuda} onCerrar={() => setAyuda(false)} />
    </SafeAreaView>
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

/** Tarjeta de perfil (solo visual) en el panel lateral: avatar, nombre, ciudad y configuración. */
function TarjetaPerfil({ soloAvatar }: { soloAvatar?: boolean }) {
  if (soloAvatar) {
    return (
      <View style={[styles.avatar, { alignSelf: 'center', marginRight: E.s, marginBottom: E.s }]} accessibilityLabel="Nicolás, Villavicencio">
        <Icono nombre="person" tam={18} color={C.tinta} />
      </View>
    );
  }
  return (
    <View style={styles.perfil}>
      <View style={styles.avatar}>
        <Icono nombre="person" tam={18} color={C.tinta} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.perfilNombre} numberOfLines={1}>
          Nicolás
        </Text>
        <Text style={styles.perfilCiudad} numberOfLines={1}>
          VILLAVICENCIO
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Configuración"
        style={({ pressed }) => [styles.engranaje, pressed && hundido]}>
        <Icono nombre="settings-sharp" tam={16} color={C.tinta} />
      </Pressable>
    </View>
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
  perfil: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    padding: E.s,
    marginRight: E.s,
    marginBottom: E.s,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: R.pill,
    backgroundColor: C.amarillo,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perfilNombre: { fontSize: 15, fontFamily: F.textoFuerte, color: C.tinta },
  perfilCiudad: { fontSize: 11, fontFamily: F.textoFuerte, color: C.textoSecundario, letterSpacing: 1.2 },
  engranaje: {
    ...neo(C.lavanda, N.sombraS, R.s),
    borderWidth: N.bordeS,
    width: 30,
    height: 30,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  salir: { flexDirection: 'row', alignItems: 'center', gap: E.xs + 2, minHeight: 40, paddingHorizontal: E.s },
  salirTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.texto },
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
  marcaMovil: { fontSize: 19, fontFamily: F.titulo, color: C.tinta, letterSpacing: -0.6 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: E.s },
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
  salirMovil: {
    ...neo(C.superficie, N.sombraS, R.pill),
    borderWidth: N.bordeS,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
