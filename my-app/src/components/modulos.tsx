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
        {activa ? `${fase}… (${restante} s)` : terminada ? 'Pausa terminada' : 'Una pausa de un minuto'}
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
      {bloques > 0 && (
        <Text style={[T.nota, { textAlign: 'center' }]}>Bloques completados hoy: {bloques}</Text>
      )}
    </View>
  );
}

/* ------------------------------- Pendientes ------------------------------- */

type Pendiente = { id: number; texto: string; hecho: boolean };
const CLAVE_PENDIENTES = 'vc.pendientes';

function leerPendientes(): Pendiente[] {
  try {
    const parsed = JSON.parse(almacen.leer(CLAVE_PENDIENTES) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function Pendientes() {
  const [lista, setLista] = useState<Pendiente[]>(leerPendientes);
  const [texto, setTexto] = useState('');
  const textoRef = useRef('');
  const siguienteId = useRef(1);

  function actualizarTexto(v: string) {
    textoRef.current = v;
    setTexto(v);
  }

  function actualizarLista(fn: (actual: Pendiente[]) => Pendiente[]) {
    setLista((actual) => {
      const nueva = fn(actual);
      almacen.guardar(CLAVE_PENDIENTES, JSON.stringify(nueva));
      return nueva;
    });
  }

  function agregar() {
    const t = (textoRef.current || texto).trim();
    if (!t) return;
    const id = Date.now() * 100 + (siguienteId.current++ % 100);
    actualizarLista((actual) => [...actual, { id, texto: t.slice(0, 120), hecho: false }]);
    textoRef.current = '';
    setTexto('');
  }

  const hechos = lista.filter((p) => p.hecho).length;

  return (
    <View style={styles.modulo}>
      <View style={styles.filaAgregar}>
        <TextInput
          value={texto}
          onChangeText={actualizarTexto}
          onSubmitEditing={agregar}
          placeholder="Ej.: leer el capítulo 3"
          placeholderTextColor={C.textoTenue}
          maxLength={120}
          style={[estilosBase.input, { flex: 1, minWidth: 0 }]}
          accessibilityLabel="Nuevo pendiente"
          returnKeyType="done"
        />
        <Boton texto="Agregar" icono="add" pequeno onPress={agregar} deshabilitado={!texto.trim()} />
      </View>

      {lista.length > 0 && (
        <View style={{ gap: E.s }}>
          {lista.map((p) => (
            <View key={p.id} style={styles.pendiente}>
              <Pressable
                onPress={() => actualizarLista((actual) => actual.map((x) => (x.id === p.id ? { ...x, hecho: !x.hecho } : x)))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: p.hecho }}
                aria-checked={p.hecho}
                accessibilityLabel={p.texto}
                style={[styles.check, p.hecho && styles.checkHecho]}>
                {p.hecho && <Icono nombre="checkmark" tam={16} color={C.textoInverso} />}
              </Pressable>
              <Text style={[T.cuerpo, { flex: 1, minWidth: 0 }, p.hecho && styles.tachado]}>{p.texto}</Text>
              <BotonIcono
                icono="trash-outline"
                etiqueta={`Borrar ${p.texto}`}
                onPress={() => actualizarLista((actual) => actual.filter((x) => x.id !== p.id))}
              />
            </View>
          ))}
        </View>
      )}

      {lista.length > 0 && (
        <View style={styles.filaResumen}>
          <Text style={T.notaFuerte}>
            {hechos} de {lista.length} hechos
          </Text>
          {hechos > 0 && (
            <Boton
              texto="Quitar los hechos"
              variante="fantasma"
              pequeno
              onPress={() => actualizarLista((actual) => actual.filter((p) => !p.hecho))}
            />
          )}
        </View>
      )}
    </View>
  );
}

/* ------------------------------- Cuidar a Ajo ------------------------------ */

const CLAVE_AJO = 'vc.ajo.corazones';
const CLAVE_MANZANAS = 'vc.ajo.manzanas';
const CLAVE_DESCANSO = 'vc.ajo.descanso';
const META_JUEGO = 3;

function leerNumero(clave: string, inicial: number): number {
  const v = Number(almacen.leer(clave));
  return Number.isFinite(v) && v >= 0 ? v : inicial;
}

/**
 * Tamagotchi sencillo estilo Pou:
 * - Saludar siempre está disponible.
 * - Para jugar, la barra de descanso debe estar al 100 %.
 * - Al jugar un minijuego sencillo (atrapar 3 manzanas), Ajo gana manzanas y se cansa (0 %).
 * - Cuando está cansado, duerme hasta recuperar el 100 % de su barra de descanso.
 * - Con las manzanas ganadas jugando se puede alimentar a Ajo.
 */
function CuidarAjo() {
  const [corazones, setCorazones] = useState(() => leerNumero(CLAVE_AJO, 0));
  const [manzanas, setManzanas] = useState(() => leerNumero(CLAVE_MANZANAS, 0));
  const [descanso, setDescanso] = useState(() => Math.min(100, leerNumero(CLAVE_DESCANSO, 100)));
  const [durmiendo, setDurmiendo] = useState(false);
  const [jugando, setJugando] = useState(false);
  const [atrapadas, setAtrapadas] = useState(0);
  const [posicionManzana, setPosicionManzana] = useState(1);
  const [sprite, setSprite] = useState<number>(SPRITES_AJO.saludo);
  const [mensaje, setMensaje] = useState('¡Hola! Juega conmigo para conseguir manzanas.');

  // Mientras Ajo duerme, la barra de descanso sube sola hasta llegar a 100 %.
  useEffect(() => {
    if (!durmiendo) return;
    const t = setInterval(() => {
      setDescanso((actual) => {
        const siguiente = Math.min(100, actual + 20);
        almacen.guardar(CLAVE_DESCANSO, String(siguiente));
        if (siguiente >= 100) {
          setDurmiendo(false);
          setSprite(SPRITES_AJO.explicando);
          setMensaje('¡Descanso al 100 %! Ya puedo jugar para conseguir manzanas.');
        }
        return siguiente;
      });
    }, 550);
    return () => clearInterval(t);
  }, [durmiendo]);

  function guardarCorazones(n: number) {
    setCorazones(n);
    almacen.guardar(CLAVE_AJO, String(n));
  }

  function guardarManzanas(n: number) {
    setManzanas(n);
    almacen.guardar(CLAVE_MANZANAS, String(n));
  }

  function guardarDescanso(n: number) {
    setDescanso(n);
    almacen.guardar(CLAVE_DESCANSO, String(n));
  }

  function saludar() {
    guardarCorazones(corazones + 1);
    if (!durmiendo && !jugando) {
      setSprite(SPRITES_AJO.saludo);
      setMensaje('¡Hola! Siempre me alegra que me saludes.');
    }
  }

  function dormir() {
    if (descanso >= 100 || durmiendo) return;
    setJugando(false);
    setDurmiendo(true);
    setSprite(SPRITES_AJO.sinConexion);
    setMensaje('Zzz… durmiendo para recuperar toda la energía.');
  }

  function iniciarJuego() {
    if (descanso < 100 || durmiendo) return;
    setAtrapadas(0);
    setPosicionManzana(Math.floor(Math.random() * 3));
    setJugando(true);
    setSprite(SPRITES_AJO.colegio);
    setMensaje('¡Toca la manzana 3 veces para atraparla!');
  }

  function atraparManzana() {
    const nuevas = atrapadas + 1;
    if (nuevas >= META_JUEGO) {
      setJugando(false);
      setAtrapadas(0);
      guardarManzanas(manzanas + 2);
      guardarCorazones(corazones + 1);
      guardarDescanso(0);
      setSprite(SPRITES_AJO.pensando);
      setMensaje('¡Ganaste 2 manzanas! Quedé cansado, toca «Dormir».');
      return;
    }
    setAtrapadas(nuevas);
    setPosicionManzana((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % 3);
  }

  function comer() {
    if (manzanas <= 0 || durmiendo || jugando) return;
    guardarManzanas(manzanas - 1);
    guardarCorazones(corazones + 2);
    setSprite(SPRITES_AJO.encontrado);
    setMensaje('¡Ñam! Gracias por la manzana.');
  }

  const puedeJugar = descanso >= 100 && !durmiendo && !jugando;
  const puedeDormir = descanso < 100 && !durmiendo && !jugando;
  const puedeComer = manzanas > 0 && !durmiendo && !jugando;

  return (
    <View style={styles.modulo}>
      <View style={styles.estadoTamagotchi}>
        <View style={styles.filaIndicadores}>
          <View style={styles.insigniaJuego}>
            <Text style={T.notaFuerte}>🍎 Manzanas: {manzanas}</Text>
          </View>
          <View style={styles.insigniaJuego}>
            <Text style={T.notaFuerte}>❤ Corazones: {corazones}</Text>
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <View style={styles.filaResumen}>
            <Text style={T.notaFuerte}>{durmiendo ? '💤 Durmiendo…' : '⚡ Barra de descanso'}</Text>
            <Text style={T.notaFuerte}>{descanso}%</Text>
          </View>
          <View style={styles.barra}>
            <View
              style={[
                styles.barraLlena,
                {
                  width: `${descanso}%`,
                  backgroundColor: descanso >= 100 ? C.menta : durmiendo ? C.celeste : C.amarillo,
                },
              ]}
            />
          </View>
        </View>
      </View>

      <View style={[styles.escenario, { backgroundColor: durmiendo ? C.lavanda : C.rosaHero }]}>
        {jugando ? (
          <View style={styles.zonaJuego}>
            <Text style={[T.notaFuerte, { color: C.tinta }]}>
              Manzanas atrapadas: {atrapadas} / {META_JUEGO}
            </Text>
            <View style={styles.carrilesJuego}>
              {[0, 1, 2].map((pos) => (
                <View key={pos} style={styles.carril}>
                  {posicionManzana === pos ? (
                    <Pressable
                      onPress={atraparManzana}
                      accessibilityRole="button"
                      accessibilityLabel="Atrapar manzana"
                      style={({ pressed }) => [styles.botonManzana, pressed && hundido]}>
                      <Text style={styles.emojiManzana}>🍎</Text>
                      <Text style={[T.notaFuerte, { color: C.tinta }]}>¡Tocar!</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
            <Image source={SPRITES_AJO.colegio} style={styles.ajoMini} contentFit="contain" accessibilityLabel="Ajo jugando" />
          </View>
        ) : (
          <Image
            source={durmiendo ? SPRITES_AJO.sinConexion : sprite}
            style={styles.ajoJuego}
            contentFit="contain"
            accessibilityLabel="Ajo"
          />
        )}
      </View>

      <Text style={[T.cuerpoFuerte, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
        {mensaje}
      </Text>

      <View style={styles.acciones}>
        <Pressable
          onPress={saludar}
          accessibilityRole="button"
          accessibilityLabel="Saludar a Ajo"
          style={({ pressed }) => [styles.accion, { backgroundColor: C.menta }, pressed && hundido]}>
          <Icono nombre="hand-left-outline" tam={22} color={C.tinta} />
          <Text style={[T.notaFuerte, { color: C.tinta, textAlign: 'center' }]}>Saludar</Text>
        </Pressable>

        <Pressable
          onPress={iniciarJuego}
          disabled={!puedeJugar}
          accessibilityRole="button"
          accessibilityState={{ disabled: !puedeJugar }}
          accessibilityLabel="Jugar para conseguir manzanas"
          style={({ pressed }) => [
            styles.accion,
            puedeJugar && { backgroundColor: C.amarillo },
            !puedeJugar && styles.accionInactiva,
            pressed && puedeJugar && hundido,
          ]}>
          <Icono nombre="game-controller-outline" tam={22} color={C.tinta} />
          <Text style={[T.notaFuerte, { color: C.tinta, textAlign: 'center' }]}>
            {descanso < 100 ? 'Jugar (cansado)' : 'Jugar (+🍎)'}
          </Text>
        </Pressable>

        <Pressable
          onPress={dormir}
          disabled={!puedeDormir}
          accessibilityRole="button"
          accessibilityState={{ disabled: !puedeDormir }}
          accessibilityLabel="Dormir para recuperar descanso"
          style={({ pressed }) => [
            styles.accion,
            puedeDormir && { backgroundColor: C.celeste },
            !puedeDormir && styles.accionInactiva,
            pressed && puedeDormir && hundido,
          ]}>
          <Icono nombre="moon-outline" tam={22} color={C.tinta} />
          <Text style={[T.notaFuerte, { color: C.tinta, textAlign: 'center' }]}>
            {durmiendo ? 'Durmiendo…' : descanso >= 100 ? 'Descansado' : 'Dormir'}
          </Text>
        </Pressable>

        <Pressable
          onPress={comer}
          disabled={!puedeComer}
          accessibilityRole="button"
          accessibilityState={{ disabled: !puedeComer }}
          accessibilityLabel={`Darle una manzana (${manzanas} disponibles)`}
          style={({ pressed }) => [
            styles.accion,
            puedeComer && { backgroundColor: C.rosaHero },
            !puedeComer && styles.accionInactiva,
            pressed && puedeComer && hundido,
          ]}>
          <Icono nombre="nutrition-outline" tam={22} color={C.tinta} />
          <Text style={[T.notaFuerte, { color: C.tinta, textAlign: 'center' }]}>Comer ({manzanas})</Text>
        </Pressable>
      </View>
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
  ajoMini: { width: 76, height: 68 },
  estadoTamagotchi: { gap: E.s },
  filaIndicadores: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s, justifyContent: 'space-between' },
  insigniaJuego: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    paddingHorizontal: E.m,
    paddingVertical: E.xs,
    flexGrow: 1,
    alignItems: 'center',
  },
  zonaJuego: { flex: 1, width: '100%', padding: E.m, alignItems: 'center', justifyContent: 'space-between' },
  carrilesJuego: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center', minHeight: 84 },
  carril: { width: 88, height: 80, alignItems: 'center', justifyContent: 'center' },
  botonManzana: {
    ...neo(C.amarillo, N.sombraS, R.m),
    borderWidth: N.bordeS,
    paddingHorizontal: E.m,
    paddingVertical: E.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiManzana: { fontSize: 26, lineHeight: 30 },
  segmentos: { flexDirection: 'row', gap: E.s, alignSelf: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  segmento: { ...neo(C.superficie, N.sombraS, R.pill), borderWidth: N.bordeS, paddingHorizontal: E.l, paddingVertical: E.s },
  segmentoActivo: { backgroundColor: C.violeta },
  reloj: { fontFamily: F.titulo, fontSize: 64, lineHeight: 72, color: C.indigo, textAlign: 'center', letterSpacing: 1 },
  barra: { height: 14, borderRadius: R.pill, borderWidth: N.bordeS, borderColor: C.tinta, backgroundColor: C.superficie, overflow: 'hidden' },
  barraLlena: { height: '100%' },
  filaBotones: { flexDirection: 'row', gap: E.m, justifyContent: 'center', flexWrap: 'wrap' },
  filaAgregar: { flexDirection: 'row', alignItems: 'center', gap: E.s, width: '100%' },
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
    flexBasis: 115,
    alignItems: 'center',
    gap: E.xs,
    paddingVertical: E.m,
    paddingHorizontal: E.s,
  },
  accionInactiva: {
    opacity: 0.45,
  },
});
