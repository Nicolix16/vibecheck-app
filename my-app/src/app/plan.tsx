import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { entrada, salida } from '@/components/animacion';
import { SugerenciaModal } from '@/components/modales';
import { Aviso, Boton, Buscador, Cargando, Chip, Encabezado, Estado, Etiqueta, Icono, Pantalla, type NombreIcono } from '@/components/ui';
import { C, E, F, N, neo, R, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import { api, type Oferta } from '@/lib/api';

/** Sin tildes ni mayúsculas, para que «natacion» encuentre «Natación». */
const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const ICONOS: Record<string, NombreIcono> = {
  deportes: 'football-outline',
  'arte y cultura': 'color-palette-outline',
  'salud y bienestar': 'leaf-outline',
  recreacion: 'game-controller-outline',
  'acompanamiento academico': 'school-outline',
  voluntariado: 'hand-left-outline',
};
const COLORES: Record<string, string> = {
  deportes: C.menta,
  'arte y cultura': C.lavanda,
  'salud y bienestar': C.aqua,
  recreacion: C.amarillo,
  'acompanamiento academico': C.celeste,
  voluntariado: C.rosaHero,
};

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

  const grupos = useMemo(() => {
    const m = new Map<string, Oferta[]>();
    for (const o of filtrado) m.set(o.categoria, [...(m.get(o.categoria) ?? []), o]);
    return [...m.entries()];
  }, [filtrado]);

  if (!espacio.datos) {
    return (
      <Pantalla ancho={640}>
        {espacio.cargando ? (
          <Cargando texto="Abriendo el espacio de tu institución…" />
        ) : (
          <>
            <Encabezado titulo="Plan de bienestar" subtitulo="Cada institución publica aquí su oferta de bienestar." />
            <Ajo momento="colegio" mensaje="Primero abre el espacio de tu institución escaneando su QR o escribiendo su código." />
            <Boton texto="Ir a Mi institución" icono="school-outline" onPress={() => router.push('/espacio')} style={{ alignSelf: 'flex-start' }} />
          </>
        )}
      </Pantalla>
    );
  }

  const nombre = espacio.datos.nombre;
  const termino = busqueda.trim();

  return (
    <Pantalla ancho={1000}>
      <Encabezado
        titulo="Plan de bienestar"
        subtitulo={`Deportes, arte, salud y más: lo que ofrece ${nombre}.`}
        accion={<Boton texto="Mi institución" icono="arrow-back" variante="fantasma" pequeno onPress={() => router.push('/espacio')} />}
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
          {grupos.map(([cat, ofertas]) => {
            const clave = normalizar(cat);
            return (
              <View key={cat} style={{ gap: E.m }}>
                <View style={styles.cabeceraGrupo}>
                  <View style={[styles.iconoGrupo, { backgroundColor: COLORES[clave] ?? C.superficie }]}>
                    <Icono nombre={ICONOS[clave] ?? 'sparkles-outline'} tam={18} color={C.tinta} />
                  </View>
                  <Text style={styles.tituloGrupo} accessibilityRole="header">
                    {cat}
                  </Text>
                </View>
                <View style={styles.grid}>
                  {ofertas.map((o, i) => (
                    <Animated.View key={o.id} entering={entrada('abajo', i, 260)} exiting={salida} style={styles.celda}>
                      <TarjetaOferta o={o} color={COLORES[clave]} />
                    </Animated.View>
                  ))}
                </View>
              </View>
            );
          })}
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

function TarjetaOferta({ o, color }: { o: Oferta; color?: string }) {
  return (
    <View style={styles.tarjeta}>
      <View style={[styles.franja, { backgroundColor: color ?? C.lavanda }]} />
      <View style={styles.contenido}>
        <View style={styles.filaTitulo}>
          <Text style={[T.subtitulo, { flexShrink: 1 }]}>{o.nombre}</Text>
          {o.enCurso ? (
            <Etiqueta texto="En curso ahora" />
          ) : o.hayHoy ? (
            <Etiqueta texto="Hoy" />
          ) : null}
        </View>
        <Estado icono="time-outline" texto={o.horarioTexto} color={C.texto} />
        <Estado icono="location-outline" texto={o.lugar} color={C.textoSecundario} />
        {o.descripcion ? <Text style={T.nota}>{o.descripcion}</Text> : null}
        {(o.inscripcion || o.cupos) && (
          <Text style={[T.nota, { color: C.texto }]}>
            {[o.inscripcion, o.cupos ? `${o.cupos} cupos` : null].filter(Boolean).join(' · ')}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
  cabeceraGrupo: { flexDirection: 'row', alignItems: 'center', gap: E.s },
  iconoGrupo: { ...neo(C.superficie, N.sombraS, R.m), borderWidth: N.bordeS, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  tituloGrupo: { fontSize: 19, lineHeight: 24, fontFamily: F.titulo, color: C.tinta },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: E.l },
  celda: { flexGrow: 1, flexBasis: 280, maxWidth: '100%' },
  tarjeta: { ...neo(C.superficie, N.sombraM, R.l), flexDirection: 'row', overflow: 'hidden', minHeight: 120 },
  franja: { width: 8, borderRightWidth: N.bordeS, borderRightColor: C.tinta },
  contenido: { flex: 1, gap: E.s, padding: E.l },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: E.s, flexWrap: 'wrap' },
});
