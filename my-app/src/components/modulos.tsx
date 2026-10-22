import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { entrada, salida } from '@/components/animacion';
import { SPRITES_AJO } from '@/components/ajo';
import { Boton, BotonIcono, estilosBase, Icono, type NombreIcono } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { almacen } from '@/lib/almacen';
import type { ModuloInstitucional } from '@/lib/api';

/**
 * Herramientas que cada institución puede activar en su espacio.
 * Reglas comunes: no miden ni registran el estado emocional, no hacen afirmaciones de salud
 * y lo poco que guardan (pendientes, juego) se queda en este dispositivo.
 */
export const MODULOS: Record<ModuloInstitucional, { titulo: string; descripcion: string; icono: NombreIcono; color: string }> = {
  Respiracion: { titulo: 'Pausa de respiración', descripcion: 'Un minuto para respirar con Ajo', icono: 'leaf-outline', color: C.menta },
  Pomodoro: { titulo: 'Pomodoro', descripcion: 'Bloques de estudio y descanso', icono: 'timer-outline', color: C.amarillo },
  Pendientes: { titulo: 'Lista de pendientes', descripcion: 'Tus tareas, solo en este celular', icono: 'checkbox-outline', color: C.celeste },
  CuidarAjo: { titulo: 'Cuidar a Ajo', descripcion: 'Un juego corto para despejarte', icono: 'heart-outline', color: C.rosaHero },
};

export const ORDEN_MODULOS: ModuloInstitucional[] = ['Respiracion', 'Pomodoro', 'Pendientes', 'CuidarAjo'];

export function VistaModulo({ modulo }: { modulo: ModuloInstitucional }) {
  switch (modulo) {
    case 'Respiracion':
      return <PausaRespiracion />;
    case 'Pomodoro':
      return <Pomodoro />;
    case 'Pendientes':
      return <Pendientes />;
    case 'CuidarAjo':
      return <CuidarAjo />;
  }
}

function mmss(seg: number) {
  return `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
}

/* ------------------------------ Respiración ------------------------------ */

const DURACION_PAUSA = 60; // segundos
const CICLO = 8000; // 4 s inhalar + 4 s exhalar

function PausaRespiracion() {
  const reducir = useReducedMotion();
  const escala = useSharedValue(0.6);
  const [activa, setActiva] = useState(false);
  const [restante, setRestante] = useState(DURACION_PAUSA);
  const [fase, setFase] = useState<'Inhala' | 'Exhala'>('Inhala');

  useEffect(() => {
    if (!activa) return;
    const inicio = Date.now();
    const t = setInterval(() => {
      const transcurrido = Date.now() - inicio;
      const queda = Math.max(0, DURACION_PAUSA - Math.floor(transcurrido / 1000));
      setRestante(queda);
      setFase(transcurrido % CICLO < CICLO / 2 ? 'Inhala' : 'Exhala');
      if (queda === 0) setActiva(false);
    }, 250);
    if (!reducir) {
      escala.value = 0.6;
      escala.value = withRepeat(
        withSequence(
          withTiming(1, { duration: CICLO / 2, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.6, { duration: CICLO / 2, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      );
    }
    return () => {
      clearInterval(t);
      cancelAnimation(escala);
      escala.value = withTiming(0.6, { duration: 300 });
    };
  }, [activa, reducir, escala]);

  const circulo = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));
  const terminada = !activa && restante === 0;

  return (
    <View style={styles.modulo}>
      <View style={styles.escenario}>
        <Animated.View style={[styles.circulo, circulo]} />
        <Image source={SPRITES_AJO.explicando} style={styles.ajoCentro} contentFit="contain" />
      </View>
      <Text style={[T.titulo, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
        {activa ? `${fase}…` : terminada ? 'Pausa terminada' : 'Una pausa de un minuto'}
      </Text>
      <Text style={[T.secundario, { textAlign: 'center' }]}>
        {activa
          ? `Sigue el círculo: crece al inhalar y se encoge al exhalar. Quedan ${restante} s.`
          : 'Respira al ritmo del círculo junto a Ajo. Puedes detenerte cuando quieras.'}
      </Text>
      <Boton
        texto={activa ? 'Detener' : terminada ? 'Repetir' : 'Empezar'}
        icono={activa ? 'stop' : 'play'}
        variante={activa ? 'secundario' : 'primario'}
        onPress={() => {
          setRestante(DURACION_PAUSA);
          setFase('Inhala');
          setActiva(!activa);
        }}
        style={{ alignSelf: 'center', minWidth: 180 }}
      />
      <Text style={[T.nota, { textAlign: 'center' }]}>
        Es una pausa opcional, no un tratamiento. Si necesitas hablar con alguien, usa «Pedir ayuda».
      </Text>
    </View>
  );
}

/* -------------------------------- Pomodoro -------------------------------- */

const BLOQUES = { estudio: 25 * 60, descanso: 5 * 60 } as const;

function Pomodoro() {
  const [modo, setModo] = useState<keyof typeof BLOQUES>('estudio');
  const [restante, setRestante] = useState<number>(BLOQUES.estudio);
  const [corriendo, setCorriendo] = useState(false);
  const [bloques, setBloques] = useState(0);
  const fin = useRef(0);
  const modoActual = useRef<keyof typeof BLOQUES>('estudio');

  useEffect(() => {
    if (!corriendo) return;
    fin.current = Date.now() + restante * 1000;
    const t = setInterval(() => {
      const queda = Math.max(0, Math.round((fin.current - Date.now()) / 1000));
      setRestante(queda);
      if (queda === 0) {
        const actual = modoActual.current;
        const siguiente = actual === 'estudio' ? 'descanso' : 'estudio';
        if (actual === 'estudio') setBloques((b) => b + 1);
        modoActual.current = siguiente;
        setCorriendo(false);
        setModo(siguiente);
        setRestante(BLOQUES[siguiente]);
      }
    }, 250);
    return () => clearInterval(t);
    // restante solo se lee al iniciar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corriendo]);

  function cambiar(m: keyof typeof BLOQUES) {
    setCorriendo(false);
    modoActual.current = m;
    setModo(m);
    setRestante(BLOQUES[m]);
  }

  const total = BLOQUES[modo];
  const progreso = 1 - restante / total;

  return (
    <View style={styles.modulo}>
      <View style={styles.segmentos} accessibilityRole="tablist">
        {(['estudio', 'descanso'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => cambiar(m)}
            accessibilityRole="tab"
            accessibilityState={{ selected: modo === m }}
            style={[styles.segmento, modo === m && styles.segmentoActivo]}>
            <Text style={[T.cuerpoFuerte, modo === m && { color: C.textoInverso }]}>
              {m === 'estudio' ? 'Estudio · 25 min' : 'Descanso · 5 min'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.reloj} accessibilityLiveRegion="polite">
        {mmss(restante)}
      </Text>
      <View style={styles.barra}>
        <View style={[styles.barraLlena, { width: `${progreso * 100}%`, backgroundColor: modo === 'estudio' ? C.violeta : C.menta }]} />
      </View>
      <View style={styles.filaBotones}>
        <Boton texto={corriendo ? 'Pausar' : 'Iniciar'} icono={corriendo ? 'pause' : 'play'} onPress={() => setCorriendo(!corriendo)} />
        <Boton texto="Reiniciar" icono="refresh" variante="secundario" onPress={() => cambiar(modo)} />
      </View>
      <Text style={[T.nota, { textAlign: 'center' }]}>
        Bloques de estudio completados hoy: {bloques}. Al terminar un bloque empieza el descanso.
      </Text>
    </View>
  );
}

/* ------------------------------- Pendientes ------------------------------- */

type Pendiente = { id: number; texto: string; hecho: boolean };
const CLAVE_PENDIENTES = 'vc.pendientes';

function leerPendientes(): Pendiente[] {
  try {
    return JSON.parse(almacen.leer(CLAVE_PENDIENTES) ?? '[]');
  } catch {
    return [];
  }
}

function Pendientes() {
  const [lista, setLista] = useState<Pendiente[]>(leerPendientes);
  const [texto, setTexto] = useState('');

  function guardar(nueva: Pendiente[]) {
    setLista(nueva);
    almacen.guardar(CLAVE_PENDIENTES, JSON.stringify(nueva));
  }

  function agregar() {
    const t = texto.trim();
    if (!t) return;
    guardar([...lista, { id: Date.now(), texto: t.slice(0, 120), hecho: false }]);
    setTexto('');
  }

  const hechos = lista.filter((p) => p.hecho).length;

  return (
    <View style={styles.modulo}>
      <View style={styles.filaAgregar}>
        <TextInput
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={agregar}
          placeholder="Ej.: leer el capítulo 3"
          placeholderTextColor={C.textoTenue}
          maxLength={120}
          style={[estilosBase.input, { flex: 1 }]}
          accessibilityLabel="Nuevo pendiente"
          returnKeyType="done"
        />
        <Boton texto="Agregar" icono="add" onPress={agregar} deshabilitado={!texto.trim()} />
      </View>

      {lista.length === 0 ? (
        <Text style={[T.secundario, { textAlign: 'center' }]}>Aún no tienes pendientes. Escribe uno pequeño para empezar.</Text>
      ) : (
        <View style={{ gap: E.s }}>
          {lista.map((p) => (
            <Animated.View key={p.id} entering={entrada('abajo', 0, 220)} exiting={salida} style={styles.pendiente}>
              <Pressable
                onPress={() => guardar(lista.map((x) => (x.id === p.id ? { ...x, hecho: !x.hecho } : x)))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: p.hecho }}
                aria-checked={p.hecho}
                accessibilityLabel={p.texto}
                style={[styles.check, p.hecho && styles.checkHecho]}>
                {p.hecho && <Icono nombre="checkmark" tam={16} color={C.textoInverso} />}
              </Pressable>
              <Text style={[T.cuerpo, { flex: 1 }, p.hecho && styles.tachado]}>{p.texto}</Text>
              <BotonIcono icono="trash-outline" etiqueta={`Borrar ${p.texto}`} onPress={() => guardar(lista.filter((x) => x.id !== p.id))} />
            </Animated.View>
          ))}
        </View>
      )}

      {lista.length > 0 && (
        <View style={styles.filaResumen}>
          <Text style={T.notaFuerte}>
            {hechos} de {lista.length} hechos
          </Text>
          {hechos > 0 && <Boton texto="Quitar los hechos" variante="fantasma" pequeno onPress={() => guardar(lista.filter((p) => !p.hecho))} />}
        </View>
      )}
      <Text style={[T.nota, { textAlign: 'center' }]}>Se guarda solo en este dispositivo. Nadie más lo ve.</Text>
    </View>
  );
}

/* ------------------------------- Cuidar a Ajo ------------------------------ */

const ACCIONES: { id: string; texto: string; icono: NombreIcono; sprite: number; mensaje: string }[] = [
  { id: 'comer', texto: 'Darle una manzana', icono: 'nutrition-outline', sprite: SPRITES_AJO.encontrado, mensaje: '¡Ñam! Gracias por la manzana.' },
  { id: 'jugar', texto: 'Jugar', icono: 'football-outline', sprite: SPRITES_AJO.colegio, mensaje: '¡Qué divertido! ¿Otra vez?' },
  { id: 'siesta', texto: 'Siesta', icono: 'moon-outline', sprite: SPRITES_AJO.sinConexion, mensaje: 'Zzz… un descansito y vuelvo.' },
  { id: 'saludar', texto: 'Saludar', icono: 'hand-left-outline', sprite: SPRITES_AJO.saludo, mensaje: '¡Hola! Me alegra que pases por aquí.' },
];
const CLAVE_AJO = 'vc.ajo.corazones';

/** Juego corto: Ajo nunca se enferma ni "muere", y el juego no mide cómo está la persona. */
function CuidarAjo() {
  const [corazones, setCorazones] = useState(() => Number(almacen.leer(CLAVE_AJO) ?? '0') || 0);
  const [accion, setAccion] = useState<(typeof ACCIONES)[number] | null>(null);
  const [rebote, setRebote] = useState(0);

  function hacer(a: (typeof ACCIONES)[number]) {
    const n = corazones + 1;
    setCorazones(n);
    almacen.guardar(CLAVE_AJO, String(n));
    setAccion(a);
    setRebote((r) => r + 1);
  }

  return (
    <View style={styles.modulo}>
      <View style={[styles.escenario, { backgroundColor: C.rosaHero }]}>
        <Animated.View key={rebote} entering={entrada('zoom', 0, 260)}>
          <Image source={accion?.sprite ?? SPRITES_AJO.saludo} style={styles.ajoJuego} contentFit="contain" accessibilityLabel="Ajo" />
        </Animated.View>
      </View>
      <Animated.Text key={`m${rebote}`} entering={entrada('suave', 0, 240)} style={[T.subtitulo, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
        {accion?.mensaje ?? '¿Qué hacemos hoy?'}
      </Animated.Text>
      <View style={styles.acciones}>
        {ACCIONES.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => hacer(a)}
            accessibilityRole="button"
            accessibilityLabel={a.texto}
            style={({ pressed }) => [styles.accion, pressed && hundido]}>
            <Icono nombre={a.icono} tam={22} color={C.tinta} />
            <Text style={[T.notaFuerte, { color: C.tinta, textAlign: 'center' }]}>{a.texto}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[T.notaFuerte, { textAlign: 'center', color: C.texto }]}>❤ Corazones de Ajo: {corazones}</Text>
      <Text style={[T.nota, { textAlign: 'center' }]}>Un juego para un descanso corto. Ajo nunca se enferma y el juego no mide cómo estás.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  modulo: { gap: E.l },
  escenario: {
    ...neo(C.menta, N.sombraS, R.l),
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circulo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: N.bordeS,
    borderColor: C.tinta,
  },
  ajoCentro: { width: 96, height: 86 },
  ajoJuego: { width: 150, height: 135 },
  segmentos: { flexDirection: 'row', gap: E.s, alignSelf: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  segmento: { ...neo(C.superficie, N.sombraS, R.pill), borderWidth: N.bordeS, paddingHorizontal: E.l, paddingVertical: E.s },
  segmentoActivo: { backgroundColor: C.violeta },
  reloj: { fontFamily: F.titulo, fontSize: 64, lineHeight: 72, color: C.indigo, textAlign: 'center', letterSpacing: 1 },
  barra: { height: 14, borderRadius: R.pill, borderWidth: N.bordeS, borderColor: C.tinta, backgroundColor: C.superficie, overflow: 'hidden' },
  barraLlena: { height: '100%' },
  filaBotones: { flexDirection: 'row', gap: E.m, justifyContent: 'center', flexWrap: 'wrap' },
  filaAgregar: { flexDirection: 'row', gap: E.s },
  pendiente: { ...neo(C.superficie, N.sombraS, R.m), borderWidth: N.bordeS, flexDirection: 'row', alignItems: 'center', gap: E.m, paddingLeft: E.m, paddingRight: E.xs, paddingVertical: E.xs },
  check: { width: 26, height: 26, borderRadius: R.s, borderWidth: N.bordeS, borderColor: C.tinta, alignItems: 'center', justifyContent: 'center', backgroundColor: C.superficie },
  checkHecho: { backgroundColor: C.violeta },
  tachado: { textDecorationLine: 'line-through', color: C.textoTenue },
  filaResumen: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: E.s },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: E.m },
  accion: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    flexGrow: 1,
    flexBasis: 120,
    alignItems: 'center',
    gap: E.xs,
    paddingVertical: E.m,
    paddingHorizontal: E.s,
  },
});
