import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { entrada } from '@/components/animacion';
import { ReporteModal } from '@/components/modales';
import { ServicioCard } from '@/components/servicio-card';
import { Aviso, Boton, Cargando, Encabezado, FilaLista, Icono, Lista, Pantalla, Seccion, useEsAncho, type NombreIcono } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { guiaPorId } from '@/data/guias';
import { detenerVoz, leerEnVoz } from '@/lib/accesibilidad';
import { api, type Canal, type Necesidad, type ParaQuien, type RutaResultado, type Servicio } from '@/lib/api';
import { formatearTelefono, llamar } from '@/lib/contacto';

type Opcion = { valor: string; titulo: string; detalle: string; icono: NombreIcono };

const PREGUNTAS: { pregunta: string; ayuda: string; opciones: Opcion[] }[] = [
  {
    pregunta: '¿Para quién buscas orientación?',
    ayuda: 'Así elegimos servicios que atienden ese caso.',
    opciones: [
      { valor: 'ParaMi', titulo: 'Para mí', detalle: 'Quiero orientación para mí', icono: 'person-outline' },
      { valor: 'UnAmigo', titulo: 'Para un amigo o amiga', detalle: 'Me preocupa otra persona', icono: 'people-outline' },
      { valor: 'Docente', titulo: 'Para mi institución', detalle: 'Soy docente o trabajo en un colegio', icono: 'school-outline' },
    ],
  },
  {
    pregunta: '¿Qué necesitas?',
    ayuda: 'Elige lo que más se acerque. No evaluamos cómo estás.',
    opciones: [
      { valor: 'HablarAhora', titulo: 'Hablar con alguien ahora', detalle: 'Una persona que me oriente hoy', icono: 'call-outline' },
      { valor: 'Orientacion', titulo: 'Saber a dónde ir', detalle: 'Qué servicio me sirve', icono: 'navigate-outline' },
      { valor: 'Informacion', titulo: 'Información', detalle: 'Cómo funcionan los servicios', icono: 'information-circle-outline' },
      { valor: 'Actividades', titulo: 'Actividades de bienestar', detalle: 'Talleres o espacios cerca', icono: 'calendar-outline' },
    ],
  },
  {
    pregunta: '¿Cómo prefieres el contacto?',
    ayuda: 'Si no hay opciones por ese canal, te mostramos otras.',
    opciones: [
      { valor: 'WhatsApp', titulo: 'WhatsApp', detalle: 'Prefiero escribir', icono: 'logo-whatsapp' },
      { valor: 'Llamada', titulo: 'Llamada', detalle: 'Prefiero hablar por teléfono', icono: 'call-outline' },
      { valor: 'Presencial', titulo: 'En persona', detalle: 'Prefiero ir a un lugar', icono: 'location-outline' },
      { valor: 'Cualquiera', titulo: 'Me da igual', detalle: 'Lo que esté disponible', icono: 'shuffle-outline' },
    ],
  },
];

/** Lo que dice Ajo en cada paso: describe la búsqueda, nunca a la persona. */
const MENSAJES_AJO = [
  'Pensemos juntos a dónde ir. Estas preguntas solo sirven para elegir el servicio, no para evaluarte.',
  'Elige lo que más se acerque a lo que buscas. No hay respuestas buenas ni malas.',
  'Último paso. Si no hay opciones por ese canal, te muestro otras.',
];

export default function RutaScreen() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [respuestas, setRespuestas] = useState<(string | undefined)[]>([]);
  const [resultado, setResultado] = useState<RutaResultado | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportar, setReportar] = useState<Servicio | null>(null);
  const columnas = useEsAncho(1100);

  const actual = PREGUNTAS[paso];
  const elegida = respuestas[paso];
  const ultimo = paso === PREGUNTAS.length - 1;

  function elegir(valor: string) {
    const nuevas = [...respuestas];
    nuevas[paso] = valor;
    setRespuestas(nuevas);
  }

  async function continuar() {
    if (!elegida) return;
    if (!ultimo) {
      setPaso(paso + 1);
      return;
    }
    setCargando(true);
    setError(null);
    try {
      setResultado(await api.ruta(respuestas[0] as ParaQuien, respuestas[1] as Necesidad, respuestas[2] as Canal));
    } catch {
      setError('No pudimos conectar con el servidor. El botón «Ayuda ya» funciona sin conexión.');
    } finally {
      setCargando(false);
    }
  }

  function reiniciar() {
    detenerVoz();
    setPaso(0);
    setRespuestas([]);
    setResultado(null);
    setError(null);
  }

  function textoResultado(r: RutaResultado) {
    const partes = r.recomendaciones.map((x, i) => `Opción ${i + 1}: ${x.servicio.nombre}. ${x.motivos.join('. ')}.`);
    if (r.aviso) partes.unshift(r.aviso);
    return `Te sugerimos ${r.recomendaciones.length} opciones. ${partes.join(' ')}`;
  }

  if (cargando) {
    return (
      <Pantalla ancho={640}>
        <Ajo momento="pensando" mensaje="Buscando servicios verificados para ti…" />
        <Cargando texto="" />
      </Pantalla>
    );
  }

  if (resultado) {
    return (
      <Pantalla ancho={720}>
        <View style={{ gap: E.s }}>
          <Text style={T.titulo} accessibilityRole="header">
            Te sugerimos
          </Text>
          <Text style={T.secundario}>
            Ordenado por disponibilidad ahora y por qué tan reciente es la verificación. Tus respuestas no se guardan.
          </Text>
          <View style={styles.accionesResultado}>
            <Boton texto="Escuchar" icono="volume-medium-outline" variante="fantasma" pequeno onPress={() => leerEnVoz(textoResultado(resultado))} />
            <Boton texto="Volver a empezar" icono="refresh" variante="fantasma" pequeno onPress={reiniciar} />
          </View>
        </View>

        {resultado.recomendaciones.length > 0 ? (
          <Ajo momento="encontrado" mensaje={`Encontré ${resultado.recomendaciones.length === 1 ? 'esta opción verificada' : `estas ${resultado.recomendaciones.length} opciones verificadas`}. Te cuento por qué te sirve cada una.`} />
        ) : (
          <Ajo momento="cuidado" mensaje="No encontré un servicio verificado que coincida ahora. Las líneas de abajo atienden 24/7." />
        )}

        {resultado.aviso && <Aviso tono="alerta" texto={resultado.aviso} />}

        <View style={{ gap: E.l }}>
          {resultado.recomendaciones.map((r, i) => (
            <Animated.View key={r.servicio.id} entering={entrada('abajo', i + 2, 420)}>
              <ServicioCard s={r.servicio} motivos={r.motivos} onReportar={setReportar} compacto />
            </Animated.View>
          ))}
        </View>

        {resultado.guias.length > 0 && (
          <Seccion titulo="Antes de contactar">
            <Lista>
              {resultado.guias.map((id) => {
                const g = guiaPorId(id);
                if (!g) return null;
                return (
                  <FilaLista
                    key={id}
                    icono={g.icono}
                    titulo={g.titulo}
                    descripcion={g.resumen}
                    onPress={() => (id === 'actividades' ? router.push('/colegio') : router.push({ pathname: '/guias', params: { id } }))}
                  />
                );
              })}
            </Lista>
          </Seccion>
        )}

        <Seccion titulo="Siempre disponibles, 24/7">
          <Lista>
            {resultado.siempreDisponibles.map((s) => (
              <FilaLista
                key={s.id}
                titulo={s.nombre}
                descripcion={s.telefono ? formatearTelefono(s.telefono) : undefined}
                derecha={<Boton texto="Llamar" icono="call" pequeno variante="secundario" onPress={() => llamar(s)} etiqueta={`Llamar a ${s.nombre}`} />}
              />
            ))}
          </Lista>
        </Seccion>

        <ReporteModal servicio={reportar} onCerrar={() => setReportar(null)} />
      </Pantalla>
    );
  }

  return (
    <Pantalla ancho={1040}>
      <View style={[styles.marco, !columnas && { padding: E.l, gap: E.l }]}>
        <Encabezado
          titulo="Ruta de Orientación"
          subtitulo="Un flujo guiado de 3 pasos para sugerirte las mejores opciones de apoyo para tu situación."
          insignia={`Paso ${paso + 1} de ${PREGUNTAS.length}`}
        />

        <Ajo key={paso} momento="pensando" tam="s" mensaje={MENSAJES_AJO[paso]} />

        <View style={{ gap: E.xs }}>
          {paso > 0 && (
            <Pressable onPress={() => setPaso(paso - 1)} accessibilityRole="button" accessibilityLabel="Pregunta anterior" hitSlop={8} style={styles.atras}>
              <Icono nombre="arrow-back" tam={18} color={C.texto} />
              <Text style={[T.notaFuerte, { color: C.texto }]}>Atrás</Text>
            </Pressable>
          )}
          <Text style={[styles.pregunta, columnas && { fontSize: 22, lineHeight: 29 }]} accessibilityRole="header" accessibilityLiveRegion="polite">
            {actual.pregunta}
          </Text>
          <Text style={T.secundario}>{actual.ayuda}</Text>
        </View>

        {error && <Aviso tono="error" texto={error} />}

        <View style={[styles.opciones, columnas && styles.opcionesFila]} accessibilityRole="radiogroup">
          {actual.opciones.map((o, i) => {
            const sel = elegida === o.valor;
            return (
              // key con el paso: al avanzar, las opciones nuevas entran escalonadas desde la derecha.
              <Animated.View key={`${paso}-${o.valor}`} entering={entrada('derecha', i, 320)} style={columnas ? { flex: 1 } : undefined}>
              <Pressable
                onPress={() => elegir(o.valor)}
                accessibilityRole="radio"
                accessibilityState={{ checked: sel }}
                accessibilityLabel={`${o.titulo}. ${o.detalle}`}
                style={({ pressed }) => [styles.opcion, columnas ? styles.opcionColumna : styles.opcionFila, sel && styles.opcionSel, pressed && hundido]}>
                <Icono nombre={o.icono} tam={columnas ? 40 : 26} color={C.tinta} />
                <View style={[{ gap: 2 }, columnas ? { alignItems: 'center' } : { flex: 1 }]}>
                  <Text style={[styles.opcionTitulo, columnas && { textAlign: 'center', fontSize: 19, lineHeight: 23 }]}>{o.titulo}</Text>
                  <Text style={[T.cuerpo, columnas && { textAlign: 'center', fontSize: 16 }]}>{o.detalle}</Text>
                </View>
                <View style={[styles.radio, sel && styles.radioSel]}>
                  <View style={[styles.radioAro, sel && styles.radioAroSel]} />
                </View>
              </Pressable>
              </Animated.View>
            );
          })}
        </View>

        <Boton texto={ultimo ? 'Ver servicios sugeridos' : 'Continuar'} onPress={continuar} deshabilitado={!elegida} style={styles.continuar} />
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  marco: { ...neo(), padding: E.xl, gap: E.xl },
  atras: { flexDirection: 'row', alignItems: 'center', gap: E.xs, alignSelf: 'flex-start', minHeight: 32 },
  pregunta: { fontSize: 18, lineHeight: 24, fontFamily: F.titulo, color: C.violeta, letterSpacing: -0.4 },
  opciones: { gap: E.l },
  opcionesFila: { flexDirection: 'row', gap: E.xl },
  opcion: { ...neo(C.superficie, N.sombraM) },
  opcionFila: { flexDirection: 'row', alignItems: 'center', gap: E.l, padding: E.l, minHeight: 60 },
  opcionColumna: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', gap: E.l, paddingHorizontal: E.l, paddingVertical: E.xl, minHeight: 180 },
  opcionSel: { backgroundColor: C.menta },
  opcionTitulo: { fontSize: 16, lineHeight: 20, fontFamily: F.titulo, color: C.tinta },
  radio: {
    ...neo(C.lavanda, N.sombraS, R.m),
    borderWidth: N.bordeS,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSel: { backgroundColor: C.superficie },
  radioAro: { width: 20, height: 20, borderRadius: 10, borderWidth: 2.5, borderColor: C.tinta, backgroundColor: C.superficie },
  radioAroSel: { borderWidth: 8 },
  continuar: { minHeight: 46, borderRadius: R.m },
  accionesResultado: { flexDirection: 'row', gap: E.xs, flexWrap: 'wrap', marginLeft: -E.m },
});
