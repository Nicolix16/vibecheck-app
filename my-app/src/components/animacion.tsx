import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeInUp,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

/**
 * Animaciones compartidas de VibeCheck (Reanimated).
 * Todas respetan la opción del sistema "reducir movimiento": en ese caso
 * los elementos aparecen sin desplazarse y los bucles no se ejecutan.
 */

const PASO_ESCALONADO = 60; // ms entre elementos de una misma lista
const MAX_ESCALONES = 8; // evita esperas largas en listas extensas

export type Direccion = 'abajo' | 'arriba' | 'derecha' | 'izquierda' | 'zoom' | 'suave';

/** Animación de entrada lista para usar en `entering`. */
export function entrada(direccion: Direccion = 'abajo', indice = 0, duracion = 380) {
  const retraso = Math.min(indice, MAX_ESCALONES) * PASO_ESCALONADO;
  const base = {
    abajo: FadeInDown,
    arriba: FadeInUp,
    derecha: FadeInRight,
    izquierda: FadeInLeft,
    zoom: ZoomIn,
    suave: FadeIn,
  }[direccion];
  return base.duration(duracion).delay(retraso).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);
}

export const salida = FadeOut.duration(160).reduceMotion(ReduceMotion.System);

/** Envuelve contenido para que aparezca con una animación de entrada. */
export function Aparecer({
  children,
  direccion = 'abajo',
  indice = 0,
  duracion,
  conSalida = false,
  style,
}: {
  children: ReactNode;
  direccion?: Direccion;
  indice?: number;
  duracion?: number;
  conSalida?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View entering={entrada(direccion, indice, duracion)} exiting={conSalida ? salida : undefined} style={style}>
      {children}
    </Animated.View>
  );
}

/** Flotación suave en bucle (para Ajo). Devuelve un estilo animado. */
export function useFlotar(amplitud = 4, periodo = 1800) {
  const reducir = useReducedMotion();
  const y = useSharedValue(0);

  useEffect(() => {
    if (reducir) return;
    y.value = withRepeat(
      withSequence(
        withTiming(-amplitud, { duration: periodo / 2, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: periodo / 2, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );
  }, [reducir, amplitud, periodo, y]);

  return useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
}

/** Latido suave en bucle (indicadores "en vivo"). */
export function Latido({ children }: { children: ReactNode }) {
  const reducir = useReducedMotion();
  const o = useSharedValue(1);

  useEffect(() => {
    if (reducir) return;
    o.value = withRepeat(withSequence(withTiming(0.35, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [reducir, o]);

  const estilo = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={estilo}>{children}</Animated.View>;
}
