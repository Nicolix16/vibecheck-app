import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { entrada, salida } from '@/components/animacion';
import { ReporteModal, SugerenciaModal } from '@/components/modales';
import { MODULOS, ORDEN_MODULOS, VistaModulo } from '@/components/modulos';
import { ServicioCard } from '@/components/servicio-card';
import { Boton, BotonIcono, Cargando, Enlace, Estado, Etiqueta, Icono, Pantalla, Seccion } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import type { ModuloInstitucional, Servicio } from '@/lib/api';

function partesFecha(iso: string) {
  const d = new Date(iso);
  return {
    dia: d.toLocaleDateString('es-CO', { day: 'numeric' }),
    mes: d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', ''),
    detalle: d.toLocaleString('es-CO', { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * Espacio de bienestar de una institución: solo existe cuando la app se descargó/abrió
 * mediante el QR propio de esa institución. Si es un usuario por defecto, redirige al inicio.
 */
export default function EspacioScreen() {
  const router = useRouter();
  const espacio = useEspacio();
  const [abierto, setAbierto] = useState<ModuloInstitucional | null>(null);
  const [sugerir, setSugerir] = useState(false);
  const [reportar, setReportar] = useState<Servicio | null>(null);

  if (!espacio.datos) {
    if (espacio.cargando || espacio.codigo) {
      return (
        <Pantalla ancho={640}>
          <Cargando texto="Abriendo el espacio de tu institución…" />
        </Pantalla>
      );
    }
    return <Redirect href="/" />;
  }

  const d = espacio.datos;
  const modulos = ORDEN_MODULOS.filter((m) => d.modulos.includes(m));

  return (
    <Pantalla ancho={960}>
      <View style={styles.hero}>
        <View style={styles.heroCabecera}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.kicker}>Mi institución · {d.codigo}</Text>
            <Text style={T.titulo} accessibilityRole="header">
              {d.nombre}
            </Text>
          </View>
          {d.esDemo && <Etiqueta texto="Institución ficticia" />}
        </View>
        <Ajo
          momento="colegio"
          tam="s"
          mensaje={`Aquí están las herramientas, líneas y actividades que ${d.tipo === 'Universidad' ? 'tu universidad' : 'tu institución'} preparó para ti.`}
        />
      </View>

      {d.actividadesPlan > 0 && (
        <Pressable
          onPress={() => router.push('/plan')}
          accessibilityRole="link"
          accessibilityLabel={`Plan de bienestar: ${d.actividadesPlan} actividades`}
          style={({ pressed }) => [styles.plan, pressed && hundido]}>
          <View style={styles.moduloIcono}>
            <Icono nombre="calendar-outline" tam={22} color={C.tinta} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.moduloTitulo}>Plan de bienestar</Text>
            <Text style={[T.nota, { color: C.texto }]}>
              {d.actividadesPlan} actividades: deportes, arte, salud y más. Busca la que te interese.
            </Text>
          </View>
          <Icono nombre="arrow-forward" tam={20} color={C.tinta} />
        </Pressable>
      )}

      {modulos.length > 0 && (
        <Seccion titulo="Herramientas">
          <View style={styles.modulos}>
            {modulos.map((m) => {
              const info = MODULOS[m];
              const activo = abierto === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setAbierto(activo ? null : m)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: activo }}
                  accessibilityLabel={`${info.titulo}. ${info.descripcion}`}
                  style={({ pressed }) => [styles.moduloTarjeta, { backgroundColor: info.color }, activo && styles.moduloActivo, pressed && hundido]}>
                  <View style={styles.moduloIcono}>
                    <Icono nombre={info.icono} tam={22} color={C.tinta} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.moduloTitulo}>{info.titulo}</Text>
                    <Text style={[T.nota, { color: C.texto }]}>{info.descripcion}</Text>
                  </View>
                  <Icono nombre={activo ? 'chevron-up' : 'chevron-forward'} tam={18} color={C.tinta} />
                </Pressable>
              );
            })}
          </View>
          {abierto && (
            <Animated.View key={abierto} entering={entrada('abajo', 0, 280)} exiting={salida} style={styles.panelModulo}>
              <View style={styles.panelCabecera}>
                <Text style={styles.moduloTitulo}>{MODULOS[abierto].titulo}</Text>
                <BotonIcono icono="close" etiqueta="Cerrar herramienta" onPress={() => setAbierto(null)} />
              </View>
              <VistaModulo modulo={abierto} />
            </Animated.View>
          )}
        </Seccion>
      )}

      <Seccion titulo="Líneas de tu institución">
        {d.servicios.length === 0 ? (
          <Text style={T.secundario}>Tu institución aún no ha registrado líneas propias. Las líneas 24/7 siguen en «Pedir ayuda».</Text>
        ) : (
          <View style={{ gap: E.l }}>
            {d.servicios.map((s) => (
              <ServicioCard key={s.id} s={s} onReportar={setReportar} />
            ))}
          </View>
        )}
      </Seccion>

      <Seccion
        titulo="Próximas actividades"
        accion={
          <Estado
            icono={espacio.enLinea ? 'cloud-done-outline' : 'cloud-offline-outline'}
            texto={espacio.enLinea ? 'Se actualizan solas con internet' : 'Sin conexión · se actualizarán al conectarte'}
            color={espacio.enLinea ? C.exito : C.textoSecundario}
          />
        }>
        {d.actividades.length === 0 ? (
          <Text style={T.secundario}>
            Tu institución aún no tiene actividades programadas. Cuando publique nuevas actividades, aparecerán aquí automáticamente al conectarte a internet, sin descargar la app de nuevo.
          </Text>
        ) : (
          <View style={styles.lista}>
            {d.actividades.map((a, i) => {
              const f = partesFecha(a.fecha);
              return (
                <View key={a.id} style={[styles.actividad, i > 0 && styles.separador]}>
                  <View style={styles.fecha} accessibilityLabel={`${f.dia} de ${f.mes}`}>
                    <Text style={styles.fechaDia}>{f.dia}</Text>
                    <Text style={styles.fechaMes}>{f.mes}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={T.cuerpoFuerte}>{a.titulo}</Text>
                    {a.descripcion ? <Text style={T.nota}>{a.descripcion}</Text> : null}
                    <Text style={T.nota}>
                      {f.detalle} · {a.lugar}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Seccion>

      <View style={styles.pie}>
        <Boton texto="Sugerir una mejora" icono="bulb-outline" variante="secundario" onPress={() => setSugerir(true)} />
        {!espacio.esFijo && <Enlace texto="Salir de este espacio" icono="log-out-outline" onPress={espacio.salir} />}
      </View>

      <SugerenciaModal visible={sugerir} onCerrar={() => setSugerir(false)} institucionCodigo={d.codigo} origen="estudiante" />
      <ReporteModal servicio={reportar} onCerrar={() => setReportar(null)} onEnviado={espacio.recargar} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  hero: { ...neo(C.celeste), padding: E.xl, gap: E.l },
  plan: { ...neo(C.amarillo), flexDirection: 'row', alignItems: 'center', gap: E.m, paddingHorizontal: E.xl, paddingVertical: E.l },
  heroCabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: E.m, flexWrap: 'wrap' },
  kicker: { ...T.notaFuerte, color: C.tinta, textTransform: 'uppercase', letterSpacing: 0.6 },
  modulos: { flexDirection: 'row', flexWrap: 'wrap', gap: E.l },
  moduloTarjeta: {
    ...neo(C.superficie, N.sombraM, R.l),
    flexGrow: 1,
    flexBasis: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
    padding: E.l,
  },
  moduloActivo: { boxShadow: N.sombra },
  moduloIcono: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduloTitulo: { fontSize: 17, lineHeight: 22, fontFamily: F.titulo, color: C.tinta },
  panelModulo: { ...neo(), padding: E.xl, gap: E.l },
  panelCabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lista: { ...neo(), overflow: 'hidden' },
  actividad: { flexDirection: 'row', gap: E.l, padding: E.l, alignItems: 'flex-start' },
  separador: { borderTopWidth: 2, borderTopColor: C.separador },
  fecha: { ...neo(C.violetaSuave, N.sombraS, R.m), borderWidth: N.bordeS, width: 52, paddingVertical: E.s, alignItems: 'center' },
  fechaDia: { fontSize: 20, fontFamily: F.titulo, color: C.indigo, lineHeight: 24 },
  fechaMes: { fontSize: 12, fontFamily: F.textoFuerte, color: C.violeta, textTransform: 'uppercase' },
  pie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: E.m },
});
