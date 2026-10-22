import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GuionRompehielo } from '@/components/apoyo-chat';
import { ReporteModal } from '@/components/modales';
import { ServicioCard, VIGENCIA } from '@/components/servicio-card';
import { Aviso, Boton, Buscador, Cargando, Chip, Desplegable, Encabezado, Estado, Pantalla } from '@/components/ui';
import { E, T } from '@/constants/theme';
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
  const [servicios, setServicios] = useState<Servicio[] | null>(null);
  const [guardadoEn, setGuardadoEn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [categoria, setCategoria] = useState<Categoria | 'Todas'>('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [reportar, setReportar] = useState<Servicio | null>(null);

  const cargar = useCallback(() => {
    obtenerServicios()
      .then((r) => {
        setError(null);
        setServicios(r.servicios);
        setGuardadoEn(r.guardadoEn);
      })
      .catch(() => setError('No pudimos cargar el directorio. Revisa tu conexión o usa «Ayuda ya».'));
  }, []);

  useEffect(cargar, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (servicios ?? []).filter(
      (s) =>
        (!soloAbiertos || s.abiertoAhora) &&
        (categoria === 'Todas' || s.categoria === categoria) &&
        (!q || `${s.nombre} ${s.entidad} ${s.descripcion}`.toLowerCase().includes(q))
    );
  }, [servicios, soloAbiertos, categoria, busqueda]);

  return (
    <Pantalla ancho={760}>
      <Encabezado
        titulo="Directorio verificado"
        subtitulo="Cada servicio muestra su fuente oficial y la fecha de verificación. Si un dato no está confirmado, no mostramos su contacto."
      />

      <View style={{ gap: E.m }}>
        <Buscador
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar por nombre o entidad"
          accessibilityLabel="Buscar servicio"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros}>
          <Chip texto="Abierto ahora" icono="time-outline" activo={soloAbiertos} onPress={() => setSoloAbiertos(!soloAbiertos)} />
          <View style={styles.divisor} />
          {CATEGORIAS.map((c) => (
            <Chip key={c.valor} texto={c.texto} activo={categoria === c.valor} onPress={() => setCategoria(c.valor)} />
          ))}
        </ScrollView>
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
        <Aviso
          tono="desconexion"
          texto={`Sin conexión. Mostramos la copia guardada el ${formatearFecha(guardadoEn)}; puede estar desactualizada.`}
        />
      )}
      {error && <Aviso tono="error" texto={error} accion={<Boton texto="Reintentar" variante="secundario" pequeno onPress={cargar} style={{ alignSelf: 'flex-start' }} />} />}
      {!servicios && !error && <Cargando />}

      {servicios && (
        <View style={{ gap: E.l }}>
          <Text style={T.notaFuerte} accessibilityLiveRegion="polite">
            {filtrados.length === 0
              ? 'No hay servicios con esos filtros.'
              : `${filtrados.length} ${filtrados.length === 1 ? 'servicio' : 'servicios'}`}
          </Text>
          {filtrados.map((s) => (
            <ServicioCard key={s.id} s={s} onReportar={setReportar} />
          ))}
        </View>
      )}

      <ReporteModal servicio={reportar} onCerrar={() => setReportar(null)} onEnviado={cargar} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  filtros: { gap: E.s, alignItems: 'center', paddingRight: E.l },
  divisor: { width: 1, height: 24, backgroundColor: '#E3E6EF', marginHorizontal: E.xs },
  leyendaFila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: E.s, rowGap: 2 },
});
