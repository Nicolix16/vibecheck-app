import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ReporteModal } from '@/components/modales';
import { ServicioCard } from '@/components/servicio-card';
import { Aviso, Boton, Cargando, FilaLista, Icono, Lista, Pantalla, Seccion, type NombreIcono } from '@/components/ui';
import { C, E, R, T } from '@/constants/theme';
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

export default function RutaScreen() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [respuestas, setRespuestas] = useState<(string | undefined)[]>([]);
  const [resultado, setResultado] = useState<RutaResultado | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportar, setReportar] = useState<Servicio | null>(null);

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
        <Cargando texto="Buscando servicios verificados…" />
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

        {resultado.aviso && <Aviso tono="alerta" texto={resultado.aviso} />}

        <View style={{ gap: E.l }}>
          {resultado.recomendaciones.map((r) => (
            <ServicioCard key={r.servicio.id} s={r.servicio} motivos={r.motivos} onReportar={setReportar} compacto />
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
    <Pantalla ancho={640}>
      <View style={{ gap: E.m }}>
        <View style={styles.progresoFila}>
          {paso > 0 ? (
            <Pressable onPress={() => setPaso(paso - 1)} accessibilityRole="button" accessibilityLabel="Pregunta anterior" hitSlop={8} style={styles.atras}>
              <Icono nombre="arrow-back" tam={18} color={C.textoSecundario} />
              <Text style={T.notaFuerte}>Atrás</Text>
            </Pressable>
          ) : (
            <View />
          )}
          <Text style={T.notaFuerte} accessibilityLiveRegion="polite">
            Paso {paso + 1} de {PREGUNTAS.length}
          </Text>
        </View>
        <View style={styles.barra} accessibilityElementsHidden>
          {PREGUNTAS.map((_, i) => (
            <View key={i} style={[styles.segmento, i <= paso && { backgroundColor: C.violeta }]} />
          ))}
        </View>
      </View>

      <View style={{ gap: E.s }}>
        <Text style={T.titulo} accessibilityRole="header">
          {actual.pregunta}
        </Text>
        <Text style={T.secundario}>{actual.ayuda}</Text>
      </View>

      {error && <Aviso tono="error" texto={error} />}

      <View style={{ gap: E.m }} accessibilityRole="radiogroup">
        {actual.opciones.map((o) => {
          const sel = elegida === o.valor;
          return (
            <Pressable
              key={o.valor}
              onPress={() => elegir(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel }}
              accessibilityLabel={`${o.titulo}. ${o.detalle}`}
              style={({ pressed }) => [styles.opcion, sel && styles.opcionSel, pressed && !sel && { backgroundColor: C.fondo }]}>
              <Icono nombre={o.icono} tam={22} color={sel ? C.violeta : C.textoSecundario} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={T.cuerpoFuerte}>{o.titulo}</Text>
                <Text style={T.nota}>{o.detalle}</Text>
              </View>
              <View style={[styles.radio, sel && styles.radioSel]}>{sel && <View style={styles.radioPunto} />}</View>
            </Pressable>
          );
        })}
      </View>

      <Boton texto={ultimo ? 'Ver servicios sugeridos' : 'Continuar'} onPress={continuar} deshabilitado={!elegida} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  progresoFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  atras: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  barra: { flexDirection: 'row', gap: E.xs },
  segmento: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.borde },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.l,
    backgroundColor: C.superficie,
    borderWidth: 1.5,
    borderColor: C.borde,
    borderRadius: R.l,
    paddingHorizontal: E.l,
    paddingVertical: E.l,
    minHeight: 72,
  },
  opcionSel: { borderColor: C.violeta, backgroundColor: C.violetaSuave },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.borde, alignItems: 'center', justifyContent: 'center' },
  radioSel: { borderColor: C.violeta },
  radioPunto: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.violeta },
  accionesResultado: { flexDirection: 'row', gap: E.xs, flexWrap: 'wrap', marginLeft: -E.m },
});
