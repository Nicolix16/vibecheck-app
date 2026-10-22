import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ReporteModal, SugerenciaModal } from '@/components/modales';
import { MODULOS, ORDEN_MODULOS, VistaModulo } from '@/components/modulos';
import { ServicioCard } from '@/components/servicio-card';
import { actividadVisible, GrillaTarjetas, hora12, TarjetaActividad, useAhora } from '@/components/tarjeta-actividad';
import { Boton, BotonIcono, Cargando, Enlace, Estado, Etiqueta, Icono, Pantalla, Seccion } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import type { Actividad, ModuloInstitucional, Servicio } from '@/lib/api';

/** Línea de días y de horas de una actividad puntual, en hora local. */
function cuandoActividad(a: Actividad): [string, string] {
  const inicio = new Date(a.fecha);
  const dia = inicio.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const hora = (d: Date) => hora12(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`);
  const horas = a.fechaFin ? `${hora(inicio)} – ${hora(new Date(a.fechaFin))}` : hora(inicio);
  return [dia.charAt(0).toUpperCase() + dia.slice(1), horas];
}

/**
 * Espacio de bienestar:
 * - Por defecto (`esCiudad`): muestra los eventos, actividades, plan y herramientas de la ciudad (Villavicencio).
 * - En una institución educativa (`esInstitucion`): muestra la sección «Mi institución» de ese colegio o universidad.
 */
export default function EspacioScreen() {
  const router = useRouter();
  const espacio = useEspacio();
  const [abierto, setAbierto] = useState<ModuloInstitucional | null>(null);
  const [sugerir, setSugerir] = useState(false);
  const [reportar, setReportar] = useState<Servicio | null>(null);
  const ahora = useAhora();

  if (!espacio.datos) {
    if (espacio.cargando || espacio.codigo) {
      return (
        <Pantalla ancho={640}>
          <Cargando texto={espacio.esCiudad ? 'Cargando eventos de la ciudad…' : 'Abriendo el espacio de tu institución…'} />
        </Pantalla>
      );
    }
    return <Redirect href="/" />;
  }

  const d = espacio.datos;
  const esCiudad = espacio.esCiudad;
  const modulos = ORDEN_MODULOS.filter((m) => d.modulos.includes(m));
  // Se ocultan solas 10 minutos después de su hora de fin, también sin conexión.
  const actividades = d.actividades.filter((a) => actividadVisible(a, ahora));

  return (
    <Pantalla ancho={960}>
      <View style={styles.hero}>
        <View style={styles.heroCabecera}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.kicker}>
              {esCiudad ? 'Villavicencio · Bienestar y cultura' : `Mi institución · ${d.codigo}`}
            </Text>
            <Text style={T.titulo} accessibilityRole="header">
              {esCiudad ? 'Eventos y bienestar en la ciudad' : d.nombre}
            </Text>
          </View>
          {d.esDemo && <Etiqueta texto="Institución ficticia" />}
        </View>
      </View>

      <Seccion
        titulo={esCiudad ? 'Próximos eventos y talleres en la ciudad' : 'Próximas actividades'}
        accion={
          <Estado
            icono={espacio.enLinea ? 'cloud-done-outline' : 'cloud-offline-outline'}
            texto={espacio.enLinea ? 'En línea' : 'Sin conexión'}
            color={espacio.enLinea ? C.exito : C.textoSecundario}
          />
        }>
        {d.actividades.length === 0 ? (
          <Text style={T.secundario}>
            {esCiudad ? 'No hay próximos eventos programados por ahora.' : 'No hay próximas actividades programadas.'}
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

      {d.actividadesPlan > 0 && (
        <Pressable
          onPress={() => router.push('/plan')}
          accessibilityRole="link"
          accessibilityLabel={`Oferta permanente: ${d.actividadesPlan} actividades`}
          style={({ pressed }) => [styles.plan, pressed && hundido]}>
          <View style={styles.moduloIcono}>
            <Icono nombre="calendar-outline" tam={22} color={C.tinta} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.moduloTitulo}>
              {esCiudad ? 'Agenda cultural y deportiva de la ciudad' : 'Plan de bienestar'}
            </Text>
            <Text style={[T.nota, { color: C.texto }]}>{d.actividadesPlan} actividades disponibles</Text>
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
                  accessibilityLabel={info.titulo}
                  style={({ pressed }) => [styles.moduloTarjeta, { backgroundColor: info.color }, activo && styles.moduloActivo, pressed && hundido]}>
                  <View style={styles.moduloIcono}>
                    <Icono nombre={info.icono} tam={22} color={C.tinta} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.moduloTitulo}>{info.titulo}</Text>
                  </View>
                  <Icono nombre={activo ? 'chevron-up' : 'chevron-forward'} tam={18} color={C.tinta} />
                </Pressable>
              );
            })}
          </View>
          {abierto && (
            <View style={styles.panelModulo}>
              <View style={styles.panelCabecera}>
                <Text style={styles.moduloTitulo}>{MODULOS[abierto].titulo}</Text>
                <BotonIcono icono="close" etiqueta="Cerrar herramienta" onPress={() => setAbierto(null)} />
              </View>
              <VistaModulo modulo={abierto} />
            </View>
          )}
        </Seccion>
      )}

      <Seccion titulo={esCiudad ? 'Rutas de ayuda de la ciudad' : 'Líneas de tu institución'}>
        {d.servicios.length === 0 ? (
          <Text style={T.secundario}>Sin líneas registradas por ahora.</Text>
        ) : (
          <View style={{ gap: E.l }}>
            {d.servicios.map((s) => (
              <ServicioCard key={s.id} s={s} onReportar={setReportar} />
            ))}
          </View>
        )}
      </Seccion>

<<<<<<< HEAD
      <Seccion
        titulo="Próximas actividades"
        accion={
          <Estado
            icono={espacio.enLinea ? 'cloud-done-outline' : 'cloud-offline-outline'}
            texto={espacio.enLinea ? 'En línea' : 'Sin conexión'}
            color={espacio.enLinea ? C.exito : C.textoSecundario}
          />
        }>
        {actividades.length === 0 ? (
          <Text style={T.secundario}>No hay próximas actividades programadas.</Text>
        ) : (
          <GrillaTarjetas>
            {(celda) =>
              actividades.map((a) => {
                const [dia, horas] = cuandoActividad(a);
                return (
                  <View key={a.id} style={celda}>
                    <TarjetaActividad
                      titulo={a.titulo}
                      categoria="Evento"
                      cuando={dia}
                      horas={horas}
                      lugar={a.lugar}
                      descripcion={a.descripcion || null}
                    />
                  </View>
                );
              })
            }
          </GrillaTarjetas>
        )}
      </Seccion>

=======
>>>>>>> f5c93e628176ab94ff10ab9695724c6c208d78ec
      <View style={styles.pie}>
        <Boton texto="Sugerir una mejora" icono="bulb-outline" variante="secundario" onPress={() => setSugerir(true)} />
        {!esCiudad && !espacio.esFijo && <Enlace texto="Volver a la vista de la ciudad" icono="log-out-outline" onPress={espacio.salir} />}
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
  pie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: E.m },
});
