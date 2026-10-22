import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import Animated from 'react-native-reanimated';

import { SPRITES_AJO, type MomentoAjo } from '@/components/ajo';
import { entrada, Latido } from '@/components/animacion';
import { GuionRompehielo, MitosRealidad } from '@/components/apoyo-chat';
import { ServicioCard } from '@/components/servicio-card';
import { Boton, BotonIcono, Chip, Enlace, estilosBase, FilaLista, Lista } from '@/components/ui';
import { C, E, F, N, neo, R, T } from '@/constants/theme';
import { guiaPorId } from '@/data/guias';
import { LINEAS_RESPALDO } from '@/data/lineas-respaldo';
import { leerEnVoz } from '@/lib/accesibilidad';
import { api, type RespuestaAsistente } from '@/lib/api';
import { escribirWhatsApp, formatearTelefono, llamar } from '@/lib/contacto';

type Mensaje =
  | { id: number; de: 'persona'; texto: string }
  | { id: number; de: 'asistente'; respuesta: RespuestaAsistente };

/** Botones rápidos del Pilar B (iguales a Asistente.SugerenciasBase en el backend). */
const SUGERENCIAS = [
  'Me da pena llamar, ¿qué me van a preguntar?',
  'Necesito hablar con alguien por WhatsApp',
  'Estoy colapsado con la universidad',
  'Números de emergencia 24/7',
];

const BIENVENIDA: RespuestaAsistente = {
  intencion: 'Saludo',
  texto:
    'Hola, soy Ajo, el asistente automático de VibeCheck. No soy una persona ni un profesional de salud, y no guardo lo que escribes. ' +
    'Estoy para recordarte que pedir ayuda no da pena y para conectarte en un toque con alguien que sí puede escucharte. ' +
    '¿Qué necesitas encontrar?',
  recomendaciones: [],
  lineas24: [],
  destacarLineas24: false,
  guias: [],
  sugerencias: SUGERENCIAS,
  mostrarGuion: true,
  mostrarMitos: true,
};

/** Respuesta local si el servidor no responde: solo las líneas 24/7 con fuente. */
const SIN_CONEXION: RespuestaAsistente = {
  intencion: 'NoEntendido',
  texto:
    'No pude conectarme con el servidor, pero no tienes que esperar: llamar no da pena y te contesta una persona. ' +
    'Estas líneas verificadas atienden 24/7:',
  recomendaciones: [],
  lineas24: LINEAS_RESPALDO,
  destacarLineas24: true,
  guias: [],
  sugerencias: [],
  mostrarGuion: true,
  mostrarMitos: false,
};

export default function AsistenteScreen() {
  const router = useRouter();
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ id: 0, de: 'asistente', respuesta: BIENVENIDA }]);
  const [borrador, setBorrador] = useState('');
  const [enviando, setEnviando] = useState(false);
  const siguienteId = useRef(1);
  const scroll = useRef<ScrollViewInstance>(null);

  async function enviar(texto: string) {
    const limpio = texto.trim();
    if (!limpio || enviando) return;
    setBorrador('');
    setMensajes((m) => [...m, { id: siguienteId.current++, de: 'persona', texto: limpio }]);
    setEnviando(true);
    let respuesta: RespuestaAsistente;
    try {
      respuesta = await api.asistente(limpio);
    } catch {
      respuesta = SIN_CONEXION;
    }
    setMensajes((m) => [...m, { id: siguienteId.current++, de: 'asistente', respuesta }]);
    setEnviando(false);
  }

  function borrar() {
    setMensajes([{ id: 0, de: 'asistente', respuesta: BIENVENIDA }]);
    setBorrador('');
  }

  const ultimo = mensajes[mensajes.length - 1];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.contenedor}>
        <View style={styles.tarjeta}>
        <View style={styles.cabecera}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.cabeceraTitulo} accessibilityRole="header">
              Ajo · asistente de rutas
            </Text>
            <Text style={[T.nota, { color: C.textoInverso, fontSize: 14 }]}>
              Asistente automático: no es una persona ni un profesional de salud. No diagnostica ni evalúa cómo estás: te
              conecta con líneas de ayuda verificadas. Lo que escribes no se guarda.
            </Text>
          </View>
          <View style={styles.borrar}>
            <BotonIcono icono="trash-outline" etiqueta="Borrar conversación" onPress={borrar} />
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={styles.lista}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {mensajes.map((m) =>
            m.de === 'persona' ? (
              <Animated.View key={m.id} entering={entrada('derecha', 0, 260)} style={styles.burbujaPersona}>
                <Text style={[T.cuerpo, { fontFamily: F.textoFuerte }]}>{m.texto}</Text>
              </Animated.View>
            ) : (
              <RespuestaVista
                key={m.id}
                r={m.respuesta}
                onGuia={(id) => (id === 'actividades' ? router.push('/colegio') : router.push({ pathname: '/guias', params: { id } }))}
              />
            )
          )}
          {enviando && (
            <Animated.View entering={entrada('suave', 0, 200)} style={styles.escribiendo}>
              <Image source={SPRITES_AJO.pensando} style={styles.avatarImg} contentFit="contain" />
              <Latido>
                <Text style={[T.notaFuerte, { color: C.texto }]}>Ajo está buscando…</Text>
              </Latido>
            </Animated.View>
          )}
        </ScrollView>
        </View>

        {!enviando && ultimo.de === 'asistente' && ultimo.respuesta.sugerencias.length > 0 && (
          <View style={styles.sugerencias}>
            {ultimo.respuesta.sugerencias.map((s, i) => (
              <Animated.View key={`${ultimo.id}-${s}`} entering={entrada('arriba', i + 2, 280)}>
                <Chip texto={s} onPress={() => enviar(s)} />
              </Animated.View>
            ))}
          </View>
        )}

        <View style={styles.entrada}>
          <TextInput
            value={borrador}
            onChangeText={setBorrador}
            onSubmitEditing={() => enviar(borrador)}
            placeholder="¿Qué necesitas encontrar? Sin datos personales"
            placeholderTextColor={C.textoTenue}
            maxLength={500}
            style={[estilosBase.input, { flex: 1 }]}
            accessibilityLabel="Escribe qué servicio necesitas encontrar"
            returnKeyType="send"
          />
          <Boton texto="Enviar" icono="send" onPress={() => enviar(borrador)} deshabilitado={!borrador.trim()} cargando={enviando} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Expresión de Ajo según el tipo de respuesta (nunca según el ánimo de la persona). */
function momentoAjo(r: RespuestaAsistente): MomentoAjo {
  if (r === SIN_CONEXION) return 'sinConexion';
  switch (r.intencion) {
    case 'BuscarServicio':
      return r.recomendaciones.length > 0 ? 'encontrado' : 'cuidado';
    case 'NoEntendido':
      return 'pensando';
    case 'Saludo':
      return 'saludo';
    default:
      return 'explicando';
  }
}

function RespuestaVista({ r, onGuia }: { r: RespuestaAsistente; onGuia: (id: string) => void }) {
  // Línea a la que se envía el guion: la primera verificada con WhatsApp (o la copia local con la misma fuente).
  const lineaWhatsApp =
    r.lineas24.find((s) => s.whatsApp && !s.contactoOculto) ?? LINEAS_RESPALDO.find((s) => s.whatsApp);

  return (
    <Animated.View entering={entrada('izquierda', 0, 340)} style={styles.respuesta}>
      <View style={styles.filaBot}>
        <View style={styles.avatar}>
          <Image source={SPRITES_AJO[momentoAjo(r)]} style={styles.avatarImg} contentFit="contain" accessibilityLabel="Ajo" />
        </View>
        <View style={styles.burbujaBot}>
          <Text style={T.cuerpo}>{r.texto}</Text>
        </View>
        <BotonIcono icono="volume-medium-outline" etiqueta="Escuchar respuesta" onPress={() => leerEnVoz(r.texto)} />
      </View>

      <View style={styles.adjuntos}>
        {r.destacarLineas24 && r.lineas24.length > 0 && (
          <Lista>
            {r.lineas24.map((s) => (
              <FilaLista
                key={s.id}
                titulo={s.nombre}
                descripcion={`${s.telefono ? formatearTelefono(s.telefono) : ''} · 24/7 · verificado`}
                derecha={
                  <View style={styles.botonesLinea}>
                    {s.whatsApp && (
                      <Boton
                        texto="WhatsApp"
                        icono="logo-whatsapp"
                        colorIcono={C.whatsapp}
                        variante="secundario"
                        pequeno
                        onPress={() => escribirWhatsApp(s)}
                        etiqueta={`Escribir por WhatsApp a ${s.nombre}`}
                      />
                    )}
                    {s.telefono && <Boton texto="Llamar" icono="call" pequeno onPress={() => llamar(s)} etiqueta={`Llamar a ${s.nombre}`} />}
                  </View>
                }
              />
            ))}
          </Lista>
        )}

        {r.recomendaciones.map((x) => (
          <ServicioCard key={x.servicio.id} s={x.servicio} motivos={x.motivos} compacto />
        ))}

        {r.mostrarGuion && <GuionRompehielo whatsApp={lineaWhatsApp} />}
        {r.mostrarMitos && <MitosRealidad />}

        {r.guias.map((id) => {
          const g = guiaPorId(id);
          return g ? <Enlace key={id} texto={g.titulo} onPress={() => onGuia(id)} /> : null;
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  escribiendo: { flexDirection: 'row', alignItems: 'center', gap: E.s },
  contenedor: { flex: 1, width: '100%', maxWidth: 1000, alignSelf: 'center', padding: E.l, gap: E.m },
  tarjeta: { ...neo(), flex: 1, overflow: 'hidden' },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: E.m,
    paddingHorizontal: E.xl,
    paddingTop: E.l,
    paddingBottom: E.l,
    backgroundColor: C.violeta,
    borderBottomWidth: N.borde,
    borderBottomColor: C.tinta,
  },
  cabeceraTitulo: { fontSize: 21, lineHeight: 27, fontFamily: F.titulo, color: C.textoInverso, letterSpacing: -0.3 },
  borrar: { ...neo(C.superficie, N.sombraS, R.m), borderWidth: N.bordeS },
  lista: { padding: E.l, gap: E.l },
  burbujaPersona: {
    ...neo(C.menta, N.sombraS, R.l),
    borderWidth: N.bordeS,
    alignSelf: 'flex-end',
    maxWidth: '85%',
    paddingHorizontal: E.l,
    paddingVertical: E.m,
  },
  respuesta: { gap: E.m },
  filaBot: { flexDirection: 'row', alignItems: 'flex-start', gap: E.s },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: R.pill,
    backgroundColor: C.rosaHero,
    borderWidth: 2,
    borderColor: C.tinta,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 30, height: 28 },
  burbujaBot: {
    flexShrink: 1,
    backgroundColor: C.lavanda,
    borderWidth: 2,
    borderColor: C.tinta,
    borderRadius: R.l,
    paddingHorizontal: E.l,
    paddingVertical: E.m,
  },
  adjuntos: { gap: E.m, paddingLeft: 48 },
  botonesLinea: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  sugerencias: { flexDirection: 'row', flexWrap: 'wrap', gap: E.m },
  entrada: {
    flexDirection: 'row',
    gap: E.m,
    alignItems: 'center',
    paddingBottom: E.xs,
  },
});
