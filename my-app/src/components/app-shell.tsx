import { Slot, usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AyudaYaModal } from '@/components/modales';
import { Icono, useEsAncho, type NombreIcono } from '@/components/ui';
import { BP, C, E, R, T } from '@/constants/theme';
import { salidaRapida } from '@/lib/accesibilidad';

type Ruta = '/' | '/ruta' | '/asistente' | '/directorio' | '/guias';

const NAV: { href: Ruta; label: string; icono: NombreIcono; iconoActivo: NombreIcono }[] = [
  { href: '/', label: 'Inicio', icono: 'home-outline', iconoActivo: 'home' },
  { href: '/ruta', label: 'Ruta', icono: 'compass-outline', iconoActivo: 'compass' },
  { href: '/asistente', label: 'Asistente', icono: 'chatbubble-ellipses-outline', iconoActivo: 'chatbubble-ellipses' },
  { href: '/directorio', label: 'Directorio', icono: 'list-outline', iconoActivo: 'list' },
  { href: '/guias', label: 'Guías', icono: 'book-outline', iconoActivo: 'book' },
];

export default function AppShell() {
  const router = useRouter();
  const pathname = usePathname();
  const escritorio = useEsAncho(BP.escritorio - 164); // 860 px: cabe la navegación superior
  const [ayuda, setAyuda] = useState(false);

  if (pathname === '/neutral') return <Slot />;

  const activo = (href: Ruta) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.push('/')}
          style={styles.marca}
          accessibilityRole="link"
          accessibilityLabel="VibeCheck, ir al inicio">
          <View style={styles.logo}>
            <View style={styles.logoPunto} />
          </View>
          <Text style={styles.marcaTexto}>VibeCheck</Text>
        </Pressable>

        {escritorio && (
          <View style={styles.nav} accessibilityRole="tablist">
            {NAV.map((n) => (
              <Pressable
                key={n.href}
                onPress={() => router.push(n.href)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activo(n.href) }}
                style={({ pressed }) => [styles.navItem, pressed && { backgroundColor: C.fondo }]}>
                <Text style={[styles.navTexto, activo(n.href) && styles.navTextoActivo]}>{n.label}</Text>
                <View style={[styles.navIndicador, activo(n.href) && { backgroundColor: C.violeta }]} />
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.acciones}>
          <Pressable
            onPress={() => setAyuda(true)}
            style={({ pressed }) => [styles.ayuda, pressed && { backgroundColor: '#F9D9DF' }]}
            accessibilityRole="button"
            accessibilityLabel="Ayuda ya: ver líneas de atención 24 horas">
            <Icono nombre="call" tam={16} color={C.peligro} />
            <Text style={styles.ayudaTexto}>Ayuda ya</Text>
          </Pressable>
          <Pressable
            onPress={() => salidaRapida(router)}
            style={({ pressed }) => [styles.salir, pressed && { backgroundColor: C.neutroSuave }]}
            accessibilityRole="button"
            accessibilityLabel="Salir rápido: cerrar la app y abrir una página neutral">
            <Icono nombre="exit-outline" tam={18} color={C.textoSecundario} />
            {escritorio && <Text style={T.notaFuerte}>Salir rápido</Text>}
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <Slot />
      </View>

      {!escritorio && (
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
                <Icono nombre={a ? n.iconoActivo : n.icono} tam={22} color={a ? C.violeta : C.textoTenue} />
                <Text style={[styles.tabTexto, a && { color: C.violeta }]}>{n.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <AyudaYaModal visible={ayuda} onCerrar={() => setAyuda(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.fondo },
  header: {
    height: 64,
    backgroundColor: C.superficie,
    borderBottomWidth: 1,
    borderBottomColor: C.separador,
    paddingHorizontal: E.l,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: E.m,
  },
  marca: { flexDirection: 'row', alignItems: 'center', gap: E.s },
  logo: { width: 30, height: 30, borderRadius: R.s, backgroundColor: C.indigo, alignItems: 'center', justifyContent: 'center' },
  logoPunto: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.menta },
  marcaTexto: { fontSize: 18, fontWeight: '700', color: C.indigo, letterSpacing: -0.3 },
  nav: { flexDirection: 'row', alignSelf: 'stretch' },
  navItem: { paddingHorizontal: E.l, justifyContent: 'center', alignItems: 'center' },
  navTexto: { fontSize: 15, fontWeight: '600', color: C.textoSecundario, marginTop: 2 },
  navTextoActivo: { color: C.indigo },
  navIndicador: { position: 'absolute', bottom: 0, left: E.l, right: E.l, height: 2, borderRadius: 1 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  ayuda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs + 2,
    minHeight: 40,
    paddingHorizontal: E.m,
    borderRadius: R.pill,
    backgroundColor: C.peligroSuave,
  },
  ayudaTexto: { fontSize: 14, fontWeight: '700', color: C.peligro },
  salir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs + 2,
    minHeight: 40,
    minWidth: 40,
    justifyContent: 'center',
    paddingHorizontal: E.s,
    borderRadius: R.pill,
  },
  tabBar: {
    height: 64,
    backgroundColor: C.superficie,
    borderTopWidth: 1,
    borderTopColor: C.separador,
    flexDirection: 'row',
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabTexto: { fontSize: 11, fontWeight: '600', color: C.textoTenue },
});
