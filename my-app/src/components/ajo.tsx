import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import Reanimated from 'react-native-reanimated';

import { entrada, useFlotar } from '@/components/animacion';
import { C, E, F, N, neo, R } from '@/constants/theme';

/**
 * Ajo, el guía de VibeCheck.
 *
 * Regla de diseño (salvaguardas del reto): la expresión de Ajo refleja lo que
 * pasa EN LA APP (buscando, encontró, dato oculto, sin conexión…), nunca el
 * estado emocional de la persona. Ajo no pregunta cómo estás, no mide ánimo,
 * no da consejos de salud y no pide datos personales: solo orienta hacia
 * servicios verificados y personas reales.
 */
export type MomentoAjo =
  | 'saludo'
  | 'pensando'
  | 'encontrado'
  | 'cuidado'
  | 'sinConexion'
  | 'explicando'
  | 'gracias'
  | 'colegio';

export const SPRITES_AJO: Record<MomentoAjo, number> = {
  saludo: require('@/assets/images/axolotl/animado.png'),
  pensando: require('@/assets/images/axolotl/pensativo.png'),
  encontrado: require('@/assets/images/axolotl/feliz.png'),
  cuidado: require('@/assets/images/axolotl/alerta.png'),
  sinConexion: require('@/assets/images/axolotl/durmiendo.png'),
  explicando: require('@/assets/images/axolotl/relajado.png'),
  gracias: require('@/assets/images/axolotl/feliz.png'),
  colegio: require('@/assets/images/axolotl/emocionado.png'),
};

/** Datos sobre cómo funciona la app (no consejos de salud). Se muestran al tocar a Ajo. */
export const DATOS_AJO = [
  '¿Sabías que ocultamos los números que llevan más de 90 días sin confirmarse? Así no te mando a un teléfono que no contesta.',
  'Cada servicio muestra su fuente oficial y la fecha en que se verificó.',
  'Si un número no funciona, repórtalo: el equipo verificador lo revisa en vivo.',
  'No necesitas registrarte y no guardo tus respuestas.',
  'Si te preocupa un amigo, la ruta también tiene opciones para ti.',
];

const TAMANOS = { s: 56, m: 88, l: 132 } as const;

export function Ajo({
  momento,
  mensaje,
  tam = 'm',
  datosAlTocar = false,
  fondoGlobo = C.superficie,
  vertical = false,
  children,
}: {
  momento: MomentoAjo;
  mensaje: string;
  tam?: keyof typeof TAMANOS;
  /** Al tocar a Ajo rota datos sobre cómo funciona la app. */
  datosAlTocar?: boolean;
  fondoGlobo?: string;
  /** Ajo arriba y el globo debajo (para columnas laterales). */
  vertical?: boolean;
  children?: ReactNode;
}) {
  const [dato, setDato] = useState<number | null>(null);
  // useState (no useRef) para poder leer el valor animado durante el render.
  const [rebote] = useState(() => new Animated.Value(1));
  const lado = TAMANOS[tam];
  const flotar = useFlotar(tam === 's' ? 3 : 5);

  function tocar() {
    Animated.sequence([
      Animated.timing(rebote, { toValue: 1.08, duration: 120, useNativeDriver: true }),
      Animated.timing(rebote, { toValue: 1, duration: 140, useNativeDriver: true }),
    ]).start();
    if (datosAlTocar) setDato((d) => (d === null ? 0 : (d + 1) % DATOS_AJO.length));
  }

  const texto = dato === null ? mensaje : DATOS_AJO[dato];

  return (
    <View style={vertical ? styles.columna : styles.fila}>
      <Pressable
        onPress={tocar}
        accessibilityRole={datosAlTocar ? 'button' : 'image'}
        accessibilityLabel={datosAlTocar ? 'Ajo, el guía de VibeCheck. Toca para ver un dato sobre la app' : 'Ajo, el guía de VibeCheck'}>
        <Reanimated.View style={flotar}>
          <Animated.View style={{ transform: [{ scale: rebote }] }}>
            {/* key: al cambiar de momento, la nueva expresión entra con un pequeño zoom */}
            <Reanimated.View key={momento} entering={entrada('zoom', 0, 260)}>
              <Image source={SPRITES_AJO[momento]} style={{ width: lado, height: lado * 0.9 }} contentFit="contain" />
            </Reanimated.View>
          </Animated.View>
        </Reanimated.View>
      </Pressable>
      <Reanimated.View entering={entrada('izquierda', 1, 320)} style={[styles.globo, vertical && styles.globoVertical, { backgroundColor: fondoGlobo }]} accessibilityLiveRegion="polite">
        <Reanimated.Text key={texto} entering={entrada('suave', 0, 260)} style={[styles.texto, tam === 's' && styles.textoS]}>
          {texto}
        </Reanimated.Text>
        {datosAlTocar && dato === null && <Text style={styles.pista}>Tócame para ver cómo funciona la app</Text>}
        {children}
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: E.m },
  columna: { alignItems: 'center', gap: E.m },
  globo: {
    ...neo(C.superficie, N.sombraS, R.l),
    borderWidth: N.bordeS,
    flex: 1,
    paddingHorizontal: E.l,
    paddingVertical: E.m,
    gap: E.xs,
  },
  globoVertical: { flex: 0, alignSelf: 'stretch' },
  texto: { fontSize: 16, lineHeight: 22, fontFamily: F.textoFuerte, color: C.tinta },
  textoS: { fontSize: 14, lineHeight: 19 },
  pista: { fontSize: 12, lineHeight: 16, fontFamily: F.textoMedio, color: C.textoTenue },
});
