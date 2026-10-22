import { Redirect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { entrada, salida } from '@/components/animacion';
import { SugerenciaModal } from '@/components/modales';
import { GrillaTarjetas, lineasHorario, normalizar, TarjetaActividad } from '@/components/tarjeta-actividad';
import { Aviso, Boton, Buscador, Cargando, Chip, Encabezado, Etiqueta, Pantalla } from '@/components/ui';
import { C, E, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import { API_URL, api, type Oferta } from '@/lib/api';

/** Plan de bienestar institucional: todo lo que ofrece la institución, con buscador. */
export default function PlanScreen() {
  const router = useRouter();
  const espacio = useEspacio();
  const [plan, setPlan] = useState<Oferta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [soloHoy, setSoloHoy] = useState(false);
  const [sugerir, setSugerir] = useState(false);

  const codigo = espacio.datos?.codigo ?? null;
  const cargar = useCallback(() => {
    if (!codigo) return;
    api
      .plan(codigo)
      .then((p) => {
        setPlan(p);
        setError(null);
      })
      .catch(() => setError('No pudimos cargar el plan. Revisa tu conexión.'));
  }, [codigo]);

  // Se recarga también cuando la institución publica un plan nuevo (actualización en vivo del espacio).
  useEffect(cargar, [cargar, espacio.datos]);

  const categorias = useMemo(() => [...new Set((plan ?? []).map((o) => o.categoria))], [plan]);

  const filtrado = useMemo(() => {
    const q = normalizar(busqueda);
    return (plan ?? []).filter(
      (o) =>
        (!categoria || o.categoria === categoria) &&
        (!soloHoy || o.hayHoy) &&
        (!q || normalizar(`${o.nombre} ${o.categoria} ${o.lugar} ${o.descripcion ?? ''}`).includes(q))
    );
  }, [plan, busqueda, categoria, soloHoy]);

  if (!espacio.datos) {
    if (!espacio.cargando && !espacio.codigo) {
      return <Redirect href="/" />;
    }
    return (
      <Pantalla ancho={640}>
        {espacio.cargando ? (
          <Cargando texto="Abriendo el espacio de tu institución…" />
        ) : (
          <Aviso tono="error" texto="No se encontró una institución con ese código." />
        )}
      </Pantalla>
    );
  }

  const nombre = espacio.datos.nombre;
  const termino = busqueda.trim();

  return (
    <Pantalla ancho={1000}>
      <Encabezado
        titulo={espacio.esCiudad ? 'Agenda cultural y deportiva' : 'Plan de bienestar'}
        subtitulo={`Deportes, arte, salud y más: lo que ofrece ${nombre}.`}
        accion={
          <Boton
            texto={espacio.esCiudad ? 'Eventos' : 'Mi institución'}
            icono="arrow-back"
            variante="fantasma"
            pequeno
            onPress={() => router.push('/espacio')}
          />
        }
      />

      <View style={{ gap: E.m }}>
        <Buscador
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Busca una actividad: natación, fútbol, yoga…"
          accessibilityLabel="Buscar actividad del plan de bienestar"
        />
        <View style={styles.chips}>
          <Chip texto="Hoy" icono="today-outline" activo={soloHoy} onPress={() => setSoloHoy(!soloHoy)} />
          <Chip texto="Todas" activo={categoria === null} onPress={() => setCategoria(null)} />
          {categorias.map((c) => (
            <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(categoria === c ? null : c)} />
          ))}
        </View>
      </View>

      {error && <Aviso tono="error" texto={error} />}
      {!plan && !error && <Cargando texto="Cargando el plan…" />}

      {plan && plan.length === 0 && (
        <Ajo momento="pensando" mensaje={`${nombre} aún no ha publicado su plan de bienestar.`} />
      )}

      {plan && plan.length > 0 && filtrado.length === 0 && (
        <Animated.View entering={entrada('zoom', 0, 260)} style={{ gap: E.m }}>
          <Ajo
            momento="pensando"
            mensaje={
              termino
                ? `No encontré «${termino}» en el plan de ${nombre}. Por ahora no hace parte de su oferta de bienestar.`
                : 'No hay actividades con esos filtros.'
            }
          />
          {termino ? (
            <Boton
              texto={`Sugerir «${termino}» a mi institución`}
              icono="bulb-outline"
              variante="secundario"
              onPress={() => setSugerir(true)}
              style={{ alignSelf: 'flex-start' }}
            />
          ) : null}
        </Animated.View>
      )}

      {plan && filtrado.length > 0 && (
        <View style={{ gap: E.xl }}>
          <Text style={[T.notaFuerte, { color: C.texto }]} accessibilityLiveRegion="polite">
            {filtrado.length} {filtrado.length === 1 ? 'actividad' : 'actividades'}
            {termino ? ` para «${termino}»` : ''}
          </Text>
          <GrillaTarjetas>
            {(celda) =>
              filtrado.map((o, i) => (
                <Animated.View key={o.id} entering={entrada('abajo', i, 260)} exiting={salida} style={celda}>
                  <TarjetaOferta o={o} />
                </Animated.View>
              ))
            }
          </GrillaTarjetas>
        </View>
      )}

      <SugerenciaModal
        visible={sugerir}
        onCerrar={() => setSugerir(false)}
        institucionCodigo={espacio.datos.codigo}
        origen="estudiante"
        textoInicial={termino ? `Me gustaría que el plan de bienestar incluyera: ${termino}.` : undefined}
      />
    </Pantalla>
  );
}

function TarjetaOferta({ o }: { o: Oferta }) {
  const [dias, horas] = lineasHorario(o.horarioTexto);
  return (
    <TarjetaActividad
      titulo={o.nombre}
      categoria={o.categoria}
      imagen={o.imagenUrl ? `${API_URL}${o.imagenUrl}` : null}
      cuando={dias}
      horas={horas}
      lugar={o.lugar}
      descripcion={o.descripcion}
      extra={o.enCurso ? <Etiqueta texto="En curso ahora" /> : o.hayHoy ? <Etiqueta texto="Hoy" /> : null}
      pie={[o.inscripcion, o.cupos ? `${o.cupos} cupos` : null].filter(Boolean).join(' · ') || null}
    />
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
});
