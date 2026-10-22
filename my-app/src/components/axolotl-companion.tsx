import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { C, E, F, hundido, N, neo, R } from '@/constants/theme';

export type AxolotlEmotionId =
  | 'feliz'
  | 'emocionado'
  | 'animado'
  | 'relajado'
  | 'nutrido'
  | 'pensativo'
  | 'jugueton'
  | 'alerta'
  | 'estresado'
  | 'triste'
  | 'durmiendo';

type EmotionConfig = {
  id: AxolotlEmotionId;
  label: string;
  badgeColor: string;
  badgeBg: string;
  stageBg: string;
  sprite: number;
  getMessage: (userName: string) => string;
  preventionTip: string;
};

export const AXOLOTL_EMOTIONS: EmotionConfig[] = [
  {
    id: 'feliz',
    label: 'Feliz',
    badgeColor: '#0284C7',
    badgeBg: '#E0F2FE',
    stageBg: '#F0F9FF',
    sprite: require('@/assets/images/axolotl/feliz.png'),
    getMessage: (name) =>
      `¡Hola, ${name}! Qué alegría verte hoy. Aprovechemos este buen ánimo para avanzar con calma y cuidar tu bienestar.`,
    preventionTip:
      'Prevención: Reconocer y agradecer los momentos tranquilos fortalece tu resiliencia emocional.',
  },
  {
    id: 'emocionado',
    label: 'Emocionado',
    badgeColor: '#DB2777',
    badgeBg: '#FCE7F3',
    stageBg: '#FDF2F8',
    sprite: require('@/assets/images/axolotl/emocionado.png'),
    getMessage: (name) =>
      `¡Eso es, ${name}! Hoy tienes una energía increíble. Canaliza ese entusiasmo en tus metas sin olvidar hidratarte.`,
    preventionTip:
      'Prevención: Alterna tus picos de alta energía con pausas breves para no agotarte al final del día.',
  },
  {
    id: 'animado',
    label: 'Animado',
    badgeColor: '#4F46E5',
    badgeBg: '#EEF2FF',
    stageBg: '#F5F3FF',
    sprite: require('@/assets/images/axolotl/animado.png'),
    getMessage: (name) =>
      `¡Oye, ${name}! Recuerda que cada pequeño paso cuenta. Vas mucho más adelante de lo que crees.`,
    preventionTip:
      'Prevención: Celebrar los micro-logros diarios reduce la ansiedad por el perfeccionismo.',
  },
  {
    id: 'relajado',
    label: 'En Calma',
    badgeColor: '#0D9488',
    badgeBg: '#CCFBF1',
    stageBg: '#F0FDFA',
    sprite: require('@/assets/images/axolotl/relajado.png'),
    getMessage: (name) =>
      `Respira conmigo, ${name}... Inhala en 4 segundos, sostén y suelta despacio. Tu mente merece este respiro.`,
    preventionTip:
      'Prevención: Tres minutos de respiración consciente reducen el ritmo cardíaco y la tensión acumulada.',
  },
  {
    id: 'nutrido',
    label: 'Autocuidado',
    badgeColor: '#16A34A',
    badgeBg: '#DCFCE7',
    stageBg: '#F0FDF4',
    sprite: require('@/assets/images/axolotl/nutrido.png'),
    getMessage: (name) =>
      `¡Gracias por cuidarme, ${name}! Yo ya tengo mi manzana; recuerda tú también comer a horas y tomar agua hoy.`,
    preventionTip:
      'Prevención: El cerebro necesita hidratación y buena alimentación para regular las emociones y el enfoque.',
  },
  {
    id: 'jugueton',
    label: 'Pausa Activa',
    badgeColor: '#7C3AED',
    badgeBg: '#EDE9FE',
    stageBg: '#F5F3FF',
    sprite: require('@/assets/images/axolotl/jugueton.png'),
    getMessage: (name) =>
      `¡A veces toca ver las cosas desde otro ángulo, ${name}! Estira el cuello y los hombros un momento.`,
    preventionTip:
      'Prevención: Cambiar de postura cada 45 minutos previene la fatiga física y el bloqueo mental.',
  },
  {
    id: 'pensativo',
    label: 'Reflexivo',
    badgeColor: '#475569',
    badgeBg: '#F1F5F9',
    stageBg: '#F8FAFC',
    sprite: require('@/assets/images/axolotl/pensativo.png'),
    getMessage: (name) =>
      `Hola, ${name}. Si hoy te sientes neutral o pensativo, está bien ir más despacio y observar cómo te sientes.`,
    preventionTip:
      'Prevención: Poner en palabras lo que piensas evita que las preocupaciones se acumulen en silencio.',
  },
  {
    id: 'alerta',
    label: 'Atento',
    badgeColor: '#D97706',
    badgeBg: '#FEF3C7',
    stageBg: '#FFFBEB',
    sprite: require('@/assets/images/axolotl/alerta.png'),
    getMessage: (name) =>
      `¡Atención, ${name}! Si notas que llevas muchos pendientes encima, paremos un segundo para priorizar una sola cosa.`,
    preventionTip:
      'Prevención: Detectar a tiempo las señales de saturación es la clave para prevenir el agotamiento.',
  },
  {
    id: 'estresado',
    label: 'Estresado',
    badgeColor: '#E11D48',
    badgeBg: '#FFE4E6',
    stageBg: '#FFF1F2',
    sprite: require('@/assets/images/axolotl/estresado.png'),
    getMessage: (name) =>
      `Te entiendo, ${name}. Sentirse saturado pasa cuando cargas con todo a la vez. No tienes que resolverlo todo hoy.`,
    preventionTip:
      'Prevención: Cuando sientas sobrecarga, divide tu tarea más urgente en un bloque pequeño de 15 minutos.',
  },
  {
    id: 'triste',
    label: 'Sensible',
    badgeColor: '#2563EB',
    badgeBg: '#DBEAFE',
    stageBg: '#EFF6FF',
    sprite: require('@/assets/images/axolotl/triste.png'),
    getMessage: (name) =>
      `Aquí estoy contigo, ${name}. Se vale tener días tristes o pedir apoyo. No estás solo en este camino.`,
    preventionTip:
      'Prevención: Hablar a tiempo con alguien de confianza o acudir al directorio de apoyo alivia la carga emocional.',
  },
  {
    id: 'durmiendo',
    label: 'Cansado',
    badgeColor: '#B45309',
    badgeBg: '#FEF3C7',
    stageBg: '#FFFBEB',
    sprite: require('@/assets/images/axolotl/durmiendo.png'),
    getMessage: (name) =>
      `Hola, ${name}... Si tu cuerpo y tu mente están agotados hoy, descansar sin culpa es lo más saludable que puedes hacer.`,
    preventionTip:
      'Prevención: Dormir entre 7 y 8 horas protege tu salud mental y recupera tu energía.',
  },
];

type Props = {
  syncedMoodId?: string;
  defaultUserName?: string;
};

export default function AxolotlCompanion({ syncedMoodId, defaultUserName = 'Nicolás' }: Props) {
  const [userName, setUserName] = useState(defaultUserName);
  const [editingName, setEditingName] = useState(false);

  const [currentEmotionId, setCurrentEmotionId] = useState<AxolotlEmotionId>('feliz');
  const [energy, setEnergy] = useState(82);
  const [calm, setCalm] = useState(78);
  const [selfCare, setSelfCare] = useState(85);

  const bounceAnim = useRef(new Animated.Value(1)).current;

  function triggerBounce() {
    Animated.sequence([
      Animated.timing(bounceAnim, {
        toValue: 1.09,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(bounceAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }

  useEffect(() => {
    if (!syncedMoodId) return;
    const map: Record<string, AxolotlEmotionId> = {
      feliz: 'feliz',
      estresado: 'estresado',
      cansado: 'durmiendo',
      emocionado: 'emocionado',
      meh: 'pensativo',
    };
    const mapped = map[syncedMoodId];
    if (mapped) {
      setCurrentEmotionId(mapped);
      triggerBounce();
    }
  }, [syncedMoodId]);

  const currentEmotion =
    AXOLOTL_EMOTIONS.find((e) => e.id === currentEmotionId) ?? AXOLOTL_EMOTIONS[0];

  const cleanName = userName.trim() || 'Amigo';

  function handleCareAction(
    targetEmotion: AxolotlEmotionId,
    dEnergy: number,
    dCalm: number,
    dCare: number
  ) {
    setCurrentEmotionId(targetEmotion);
    setEnergy((v) => Math.min(100, v + dEnergy));
    setCalm((v) => Math.min(100, v + dCalm));
    setSelfCare((v) => Math.min(100, v + dCare));
    triggerBounce();
  }

  return (
    <View style={styles.card}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.saludo}>
          <Text style={styles.kicker}>Compañero de Prevención</Text>
          {editingName ? (
            <View style={styles.nameEditRow}>
              <TextInput
                value={userName}
                onChangeText={setUserName}
                placeholder="Tu nombre"
                style={styles.nameInput}
                onSubmitEditing={() => setEditingName(false)}
                autoFocus
              />
              <Pressable onPress={() => setEditingName(false)} style={styles.nameSaveBtn}>
                <Text style={styles.nameSaveText}>Listo</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setEditingName(true)} accessibilityRole="button" accessibilityHint="Toca para cambiar tu nombre">
              <Text style={styles.title}>
                ¡Hola, {cleanName}! Cuida tu bienestar
              </Text>
              <Text style={styles.subtitle}>(cambiar nombre)</Text>
            </Pressable>
          )}
        </View>
        <View
          style={[
            styles.emotionBadge,
            { backgroundColor: currentEmotion.badgeBg },
          ]}>
          <Text
            style={[
              styles.emotionBadgeText,
              { color: currentEmotion.badgeColor },
            ]}>
            {currentEmotion.label}
          </Text>
        </View>
      </View>

      {/* Habitat Stage */}
      <View
        style={styles.habitatStage}>
        <Animated.View
          style={[
            styles.spriteContainer,
            { transform: [{ scale: bounceAnim }] },
          ]}>
          <Image
            source={currentEmotion.sprite}
            style={styles.spriteImage}
            contentFit="contain"
          />
        </Animated.View>

        {/* Speech Bubble Greeting the User by Name */}
        <View style={styles.speechBubble}>
          <Text style={styles.speechText}>
            “{currentEmotion.getMessage(cleanName)}”
          </Text>
          <Text style={styles.preventionText}>
            {currentEmotion.preventionTip}
          </Text>
        </View>
      </View>

      {/* Prevention Wellness Bars */}
      <View style={styles.statsSection}>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Descanso</Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                { width: `${energy}%`, backgroundColor: C.menta },
              ]}
            />
          </View>
          <Text style={styles.statValue}>{energy}%</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Calma</Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                { width: `${calm}%`, backgroundColor: C.aqua },
              ]}
            />
          </View>
          <Text style={styles.statValue}>{calm}%</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Autocuidado</Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                { width: `${selfCare}%`, backgroundColor: '#A88FE3' },
              ]}
            />
          </View>
          <Text style={styles.statValue}>{selfCare}%</Text>
        </View>
      </View>

      {/* Care Actions */}
      <View style={styles.careButtonsGrid}>
        <Pressable
          onPress={() => handleCareAction('nutrido', 5, 4, 12)}
          style={({ pressed }) => [styles.careBtn, { backgroundColor: C.menta }, pressed && hundido]}>
          <Text style={styles.careBtnTitle}>Nutrir</Text>
          <Text style={styles.careBtnSub}>Manzana</Text>
        </Pressable>

        <Pressable
          onPress={() => handleCareAction('relajado', 4, 14, 5)}
          style={({ pressed }) => [styles.careBtn, { backgroundColor: C.aqua }, pressed && hundido]}>
          <Text style={styles.careBtnTitle}>Respirar</Text>
          <Text style={styles.careBtnSub}>Calma</Text>
        </Pressable>

        <Pressable
          onPress={() => handleCareAction('durmiendo', 15, 6, 4)}
          style={({ pressed }) => [styles.careBtn, { backgroundColor: C.celeste }, pressed && hundido]}>
          <Text style={styles.careBtnTitle}>Descansar</Text>
          <Text style={styles.careBtnSub}>Siesta</Text>
        </Pressable>

        <Pressable
          onPress={() => handleCareAction('emocionado', 8, 8, 8)}
          style={({ pressed }) => [styles.careBtn, { backgroundColor: C.lavanda }, pressed && hundido]}>
          <Text style={styles.careBtnTitle}>Animar</Text>
          <Text style={styles.careBtnSub}>Motivación</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...neo(C.rosaHero),
    // Si el contenedor es más alto que el contenido, la tarjeta lo llena (sin hueco debajo).
    flexGrow: 1,
    paddingHorizontal: E.xl,
    paddingVertical: E.l,
    gap: E.s + 2,
  },
  headerRow: {
    alignItems: 'center',
    gap: E.xs + 2,
  },
  saludo: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 2,
  },
  kicker: {
    color: C.tinta,
    fontSize: 13,
    fontFamily: F.textoFuerte,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    opacity: 0.75,
  },
  title: {
    color: C.tinta,
    fontSize: 22,
    lineHeight: 29,
    fontFamily: F.titulo,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  subtitle: {
    color: C.tinta,
    fontSize: 13,
    fontFamily: F.textoMedio,
    marginTop: 2,
    textAlign: 'center',
    textDecorationLine: 'underline',
    opacity: 0.8,
  },
  nameHighlight: {
    color: C.tinta,
    fontFamily: F.textoFuerte,
    textDecorationLine: 'underline',
  },
  nameEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    marginTop: E.xs,
  },
  nameInput: {
    ...neo(C.superficie, N.sombraS, R.s),
    borderWidth: 2,
    paddingHorizontal: E.s + 2,
    paddingVertical: E.xs + 2,
    fontSize: 15,
    fontFamily: F.textoFuerte,
    color: C.texto,
    minWidth: 140,
  },
  nameSaveBtn: {
    ...neo(C.violeta, N.sombraS, R.s),
    borderWidth: 2,
    paddingHorizontal: E.m,
    paddingVertical: E.xs + 2,
  },
  nameSaveText: {
    color: C.textoInverso,
    fontSize: 14,
    fontFamily: F.textoFuerte,
  },
  emotionBadge: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    paddingHorizontal: E.m,
    paddingVertical: E.xs + 2,
  },
  emotionBadgeText: {
    fontSize: 15,
    fontFamily: F.textoFuerte,
  },
  habitatStage: {
    // El alto sobrante se reparte aquí, con el ajolote y su burbuja centrados.
    flexGrow: 1,
    alignContent: 'center',
    borderRadius: R.l,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: E.l,
    paddingVertical: E.m,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: E.xl,
  },
  // Ajolote y burbuja con más protagonismo dentro de la tarjeta.
  spriteContainer: {
    width: 200,
    height: 178,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spriteImage: {
    width: 196,
    height: 174,
  },
  speechBubble: {
    ...neo(C.superficie, N.sombraM, R.l),
    borderWidth: N.bordeS,
    flexBasis: 280,
    flexGrow: 1,
    maxWidth: 460,
    paddingHorizontal: E.xl,
    paddingVertical: E.l + 2,
    gap: E.s + 2,
  },
  speechText: {
    color: C.tinta,
    fontSize: 16,
    fontFamily: F.textoFuerte,
    lineHeight: 23,
    textAlign: 'center',
  },
  preventionText: {
    color: C.exito,
    fontSize: 14,
    fontFamily: F.textoFuerte,
    lineHeight: 20,
    textAlign: 'center',
  },
  statsSection: {
    gap: E.s,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
  },
  statLabel: {
    width: 92,
    color: C.tinta,
    fontSize: 14,
    fontFamily: F.textoFuerte,
  },
  barTrack: {
    flex: 1,
    height: 16,
    backgroundColor: C.superficie,
    borderRadius: R.pill,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRightWidth: N.bordeS,
    borderRightColor: C.tinta,
  },
  statValue: {
    width: 44,
    textAlign: 'right',
    color: C.tinta,
    fontSize: 14,
    fontFamily: F.textoFuerte,
  },
  careButtonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: E.m,
  },
  careBtn: {
    ...neo(C.menta, N.sombraM, R.m),
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 120,
    minHeight: 46,
    paddingVertical: E.s,
    paddingHorizontal: E.s,
    alignItems: 'center',
    justifyContent: 'center',
  },
  careBtnTitle: {
    color: C.tinta,
    fontSize: 14,
    fontFamily: F.textoFuerte,
  },
  careBtnSub: {
    color: C.tinta,
    fontSize: 14,
    fontFamily: F.textoMedio,
    marginTop: 1,
  },
});
