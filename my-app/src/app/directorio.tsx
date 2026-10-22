import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { entrada, salida } from '@/components/animacion';
import { GuionRompehielo } from '@/components/apoyo-chat';
import { ReporteModal } from '@/components/modales';
import { ServicioCard, VIGENCIA } from '@/components/servicio-card';
import { Aviso, Boton, Buscador, Cargando, Chip, Desplegable, Encabezado, Estado, Pantalla } from '@/components/ui';
import { C, E, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import { obtenerServicios, type Categoria, type EstadoVigencia, type Servicio } from '@/lib/api';
import { formatearFecha } from '@/lib/contacto';

const CATEGORIAS: { valor: Categoria | 'Todas'; texto: string }[] = [
  { valor: 'Todas', texto: 'Todos' },
  { valor: 'LineaTelefonica', texto: 'Líneas' },
  { valor: 'CentroEscucha', texto: 'Centros de escucha' },
  { valor: 'BienestarInstitucional', texto: 'Bienestar institucional' },
  { valor: 'Urgencias', texto: 'Urgencias' },
];

const LEYENDA: { estado: EstadoVigencia; detalle: string }[] = [
  { estado: 'Vigente', detalle: 'confirmado con fuente oficial hace 30 días o menos.' },
  { estado: 'PorVencer', detalle: 'confirmado hace 31 a 90 días; se muestra con advertencia.' },
  { estado: 'Vencido', detalle: 'más de 90 días sin confirmar: el contacto se oculta.' },
  { estado: 'SinVerificar', detalle: 'sin fuente oficial: el contacto se oculta.' },
];

export default function Directorio() {
  const espacio = useEspacio();
  const [servicios, setServicios] = useState<Servicio[] | null>(null);
  const [guardadoEn, setGuardadoEn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | 'Todas'>('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [reportar, setReportar] = useState<Servicio | null>(null);
  const { width } = useWindowDimensions();
  // Dos columnas cuando el área de contenido (sin el panel lateral) es amplia.
  const dosColumnas = (width >= 860 ? width - 220 : width) >= 900;

  const cargar = useCallback(() => {
    obtenerServicios()
      .then((r) => {
        setError(null);
        setServicios(r.servicios);
        setGuardadoEn(r.guardadoEn);
      })
      .catch(() => setError('No pudimos cargar el directorio. Revisa tu conexión o usa «Ayuda ya».'));
  }, []);

  useEffect(cargar, [cargar, espacio.codigo]);

  const categoriasVisibles = useMemo(
    () => (espacio.datos ? CATEGORIAS : CATEGORIAS.filter((c) => c.valor !== 'BienestarInstitucional')),
    [espacio.datos]
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (servicios ?? []).filter(
      (s) =>
        (espacio.datos || s.categoria !== 'BienestarInstitucional') &&
        (!soloAbiertos || s.abiertoAhora) &&
        (categoria === 'Todas' || s.categoria === categoria) &&
        (!q || `${s.nombre} ${s.entidad} ${s.descripcion}`.toLowerCase().includes(q))
    );
  }, [servicios, espacio.datos, soloAbiertos, categoria, busqueda]);

  const chips = (
    <>
      <Chip texto="Abierto ahora" icono="time-outline" activo={soloAbiertos} onPress={() => setSoloAbiertos(!soloAbiertos)} />
      <View style={styles.divisor} />
      {categoriasVisibles.map((c) => (
        <Chip key={c.valor} texto={c.texto} activo={categoria === c.valor} onPress={() => setCategoria(c.valor)} />
      ))}
    </>
  );

  return (
    <Pantalla ancho={1080}>
      <Encabezado
        titulo="Directorio Verificado"
        subtitulo="Cada servicio muestra su fuente oficial y la fecha de verificación. Si un dato no está confirmado, no mostramos su contacto."
      />

      <View style={{ gap: E.l + 2 }}>
        <View style={dosColumnas ? { maxWidth: 560 } : undefined}>
          <Buscador
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre o entidad"
            accessibilityLabel="Buscar servicio"
          />
        </View>
        {dosColumnas ? (
          <View style={[styles.filtros, { flexWrap: 'wrap' }]}>{chips}</View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filtros, styles.filtrosScroll]}>
            {chips}
          </ScrollView>
        )}
        <Desplegable titulo="¿Qué significan los estados de verificación?">
          <View style={{ gap: E.s }}>
            {LEYENDA.map((l) => (
              <View key={l.estado} style={styles.leyendaFila}>
                <Estado icono={VIGENCIA[l.estado].icono} texto={VIGENCIA[l.estado].texto} color={VIGENCIA[l.estado].color} />
                <Text style={[T.nota, { flex: 1, minWidth: 180 }]}>{l.detalle}</Text>
              </View>
            ))}
          </View>
        </Desplegable>
        <GuionRompehielo
          whatsApp={(servicios ?? []).find((s) => s.whatsApp && !s.contactoOculto && !s.esDemo && s.es24x7)}
        />
      </View>

      {guardadoEn && (
        <Ajo
          momento="sinConexion"
          tam="s"
          mensaje={`Sin conexión. Te muestro la copia guardada el ${formatearFecha(guardadoEn)}; puede estar desactualizada. Las líneas 24/7 de «Ayuda ya» siguen disponibles.`}
        />
      )}
      {error && <Aviso tono="error" texto={error} accion={<Boton texto="Reintentar" variante="secundario" pequeno onPress={cargar} style={{ alignSelf: 'flex-start' }} />} />}
      {!servicios && !error && <Cargando />}

      {servicios && (
        <View style={{ gap: E.l }}>
          <Text style={[T.notaFuerte, { color: C.texto }]} accessibilityLiveRegion="polite">
            {filtrados.length === 0
              ? 'No hay servicios con esos filtros.'
              : `${filtrados.length} ${filtrados.length === 1 ? 'servicio' : 'servicios'}`}
          </Text>
          {filtrados.length === 0 && (
            <Ajo momento="pensando" tam="s" mensaje="No encontré servicios con esos filtros. Prueba quitando alguno o busca con otras palabras." />
          )}
          <View style={[styles.grid, dosColumnas && styles.gridDos]}>
            {filtrados.map((s, i) => (
              <Animated.View key={s.id} entering={entrada('abajo', i)} exiting={salida} style={dosColumnas ? styles.celda : undefined}>
                <ServicioCard s={s} onReportar={setReportar} />
              </Animated.View>
            ))}
          </View>
        </View>
      )}

      <ReporteModal servicio={reportar} onCerrar={() => setReportar(null)} onEnviado={cargar} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  filtros: { flexDirection: 'row', gap: E.m, alignItems: 'center' },
  filtrosScroll: { paddingRight: E.l, paddingBottom: 6, paddingTop: 2 },
  divisor: { width: 2, height: 24, backgroundColor: C.tinta, marginHorizontal: E.xs, opacity: 0.6 },
  grid: { gap: E.xl },
  gridDos: { flexDirection: 'row', flexWrap: 'wrap', columnGap: E.xl, rowGap: E.xl },
  celda: { flexBasis: '47%', flexGrow: 1 },
  leyendaFila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: E.s, rowGap: 2 },
});
