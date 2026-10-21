import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Message = {
  id: number;
  text: string;
  from: 'bot' | 'user';
};

const JOKES = [
  '¿Sabes qué le dice un café a otro café antes de un parcial? ¡Nos vemos en el expreso! ☕😂 Ánimo que hoy sí sale todo.',
  '— Doctor, tengo complejo de feo.\n— No se preocupe, no es ningún complejo... ¡Mentiras, parce! 😂 Aquí solo repartimos buena vibra.',
  '¿Por qué el libro de matemáticas estaba tan estresado? Porque tenía demasiados problemas... igual que final de semestre 📚🤣',
  '¿Qué hace un perro con un taladro? ¡Taladrando! 🐶🔧 (Sé que fue malísimo, pero seguro al menos te hizo suspirar jajaja).',
  'Estudiar es como andar en bicicleta... solo que la bicicleta está en llamas, el piso está en llamas y entregas mañana 🔥🚲😂 ¡Respira, vamos paso a paso!',
  '¿Qué le dice una impresora a otra cuando ve al estudiante a las 11:59 PM? “¿Esa hoja es tuya o es impresión mía?” 🖨️😄',
  '¿Cuál es el colmo de un programador? Tener sueño y no poder compilar el descanso 💻😴 ¡A dormir temprano hoy!',
];

const FUN_BOOSTS = [
  '🌟 Dato curioso para distraer la mente: Las nutrias marinas se toman de las manos mientras duermen para no separarse flotando. Tú tampoco estás solo/a en esto.',
  '💪 Recordatorio amistoso: Has sobrevivido al 100% de tus días más difíciles hasta hoy. Ese es un récord invicto bastante impresionante.',
  '🍕 Plan de emergencia emocional: 1) Tomar un vaso de agua. 2) Estirar la espalda que seguro estás encorvado/a. 3) Respirar hondo. ¡Tú puedes!',
];

const welcomeMessage: Message = {
  id: 0,
  from: 'bot',
  text: '¡Hola! Soy VibeBot 🤖✨ Tu compa para desahogarte sin juicios ni diagnósticos aburridos. Aquí vengo a escucharte, darte ánimo o sacarte una risa con mis chistes. Escríbeme lo que quieras contarme hoy:',
};

export default function ChatbotScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
  const [draft, setDraft] = useState('');
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const nextMessageId = useRef(1);
  const jokeIdxRef = useRef(0);
  const boostIdxRef = useRef(0);

  const colors = {
    background: theme.background,
    text: theme.text,
    secondary: theme.textSecondary,
    accent: '#EF7352',
    accentSoft: '#FFF0E9',
    botBubble: theme.backgroundElement,
    border: theme.backgroundSelected,
  };

  function getNextJoke() {
    const joke = JOKES[jokeIdxRef.current % JOKES.length];
    jokeIdxRef.current += 1;
    return joke;
  }

  function getNextBoost() {
    const boost = FUN_BOOSTS[boostIdxRef.current % FUN_BOOSTS.length];
    boostIdxRef.current += 1;
    return boost;
  }

  function generateBotReply(userText: string): string {
    const text = userText.toLowerCase();

    const mentionsCrisis =
      /suicid|hacerme daño|quitarme la vida|no quiero vivir|morir/.test(text);
    const asksDiagnosis =
      /diagn[oó]stic|qu[eé] enfermedad|tengo depresi[oó]n|medicamento|pastilla|receta|psiquiatra/.test(
        text
      );
    const asksJoke = /chiste|risa|re[ií]r|gracioso|broma|aburrido|chistoso|otro/.test(text);
    const mentionsSadOrTired =
      /triste|mal|cansad|agotad|estres|ansiedad|llorar|pesado|abrumad|baj[oó]n/.test(text);
    const mentionsStudy =
      /parcial|examen|universidad|tarea|trabajo|profesor|semestre|nota|perder/.test(text);

    if (mentionsCrisis) {
      return 'Oye, lo que sientes es muy importante y no quiero que pases por esto a solas 💛 Aunque yo soy un bot para acompañarte, en este momento lo mejor es hablar con una persona real: ve a la pestaña "Directorio" para llamar al 123 / Línea 106 o usa el botón de WhatsApp en "Inicio" para escribirle a alguien de confianza.';
    }

    if (asksDiagnosis) {
      return '¡Alto ahí! 🛑 Yo soy experto en chistes malos y en escucharte sin juzgar, pero cero diagnósticos médicos ni etiquetas clínicas. Si sientes que necesitas orientación profesional, en la pestaña "Directorio" encuentras líneas gratuitas y centros de escucha en tu ciudad.';
    }

    if (asksJoke) {
      return `¡Marchando uno bueno! 🥁\n\n${getNextJoke()}`;
    }

    if (mentionsStudy) {
      return `¡Uf, la vida estudiantil a veces parece deporte extremo! 🎢 Recuerda que una nota no define quién eres. Pásate por la pestaña "Estudiantes" si quieres usar el reloj Pomodoro o dividir tus entregas. Y para bajarle dos rayitas a la tensión:\n\n${getNextJoke()}`;
    }

    if (mentionsSadOrTired) {
      return `Te escucho, parce, y aquí no hay juicios: se vale estar cansado o tener días grises 🌤️ No tienes que poder con todo al mismo tiempo. Si llevas varios días así, anótalo en tu registro diario en "Inicio" o escríbele a alguien de confianza.\n\nMientras tanto, te dejo esto para sacarte una sonrisita:\n${getNextJoke()}`;
    }

    return `¡Totalmente te entiendo! Gracias por contármelo con tanta confianza 🙌 Aquí estoy para leerte todo lo que quieras soltar, sin juzgarte jamás.\n\n${getNextBoost()}\n\n¿Me cuentas más de cómo te sientes o quieres que me lance un chiste? 😄`;
  }

  function sendMessage(customText?: string) {
    const text = (customText ?? draft).trim();
    if (!text) return;

    const userMsg: Message = {
      id: nextMessageId.current++,
      from: 'user',
      text,
    };
    const botMsg: Message = {
      id: nextMessageId.current++,
      from: 'bot',
      text: generateBotReply(text),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!customText) {
      setDraft('');
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.screen}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                <Text style={styles.avatarText}>🤖</Text>
              </View>
              <View>
                <Text style={[styles.brandName, { color: colors.text }]}>VibeBot</Text>
                <Text style={[styles.statusText, { color: colors.secondary }]}>
                  Cero juicios • Cero diagnósticos • Puro apoyo y humor
                </Text>
              </View>
            </View>
          </View>

          {/* Action Toolbar for instant jokes or boosts */}
          <View style={styles.funBar}>
            <Pressable
              onPress={() => sendMessage('¡Cuéntame un chiste para subir el ánimo!')}
              style={[
                styles.funChip,
                { backgroundColor: colors.accentSoft, borderColor: colors.accent },
              ]}>
              <Text style={[styles.funChipText, { color: '#B84A29' }]}>
                🤣 ¡Cuéntame un chiste!
              </Text>
            </Pressable>

            <Pressable
              onPress={() => sendMessage('Dame un mensaje de ánimo para hoy')}
              style={[
                styles.funChip,
                { backgroundColor: colors.botBubble, borderColor: colors.border },
              ]}>
              <Text style={[styles.funChipText, { color: colors.text }]}>
                ✨ Dame buena vibra
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/')}
              style={[
                styles.funChip,
                { backgroundColor: colors.botBubble, borderColor: colors.border },
              ]}>
              <Text style={[styles.funChipText, { color: colors.text }]}>
                📓 Ir a mi Diario
              </Text>
            </Pressable>
          </View>

          {/* Chat Messages */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messages}
            contentContainerStyle={styles.messageList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}>
            {messages.map((message) => {
              const isUser = message.from === 'user';
              return (
                <View
                  key={message.id}
                  style={[styles.messageRow, isUser && styles.userMessageRow]}>
                  {!isUser && (
                    <View style={[styles.miniAvatar, { backgroundColor: colors.accentSoft }]}>
                      <Text style={styles.miniAvatarText}>🤖</Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.messageBubble,
                      isUser
                        ? [styles.userBubble, { backgroundColor: colors.accent }]
                        : [styles.botBubble, { backgroundColor: colors.botBubble }],
                    ]}>
                    <Text
                      style={[
                        styles.messageText,
                        { color: isUser ? '#FFFFFF' : colors.text },
                      ]}>
                      {message.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Free Input Composer */}
          <View style={[styles.composer, { borderColor: colors.border }]}>
            <TextInput
              accessibilityLabel="Escribe libremente a VibeBot"
              multiline
              maxLength={500}
              onChangeText={setDraft}
              onSubmitEditing={() => sendMessage()}
              placeholder="Escribe libremente cómo te sientes o pide otro chiste..."
              placeholderTextColor={colors.secondary}
              returnKeyType="send"
              style={[styles.input, { color: colors.text }]}
              value={draft}
            />
            <Pressable
              accessibilityLabel="Enviar mensaje"
              accessibilityRole="button"
              disabled={!draft.trim()}
              onPress={() => sendMessage()}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  backgroundColor: colors.accent,
                  opacity: !draft.trim() ? 0.45 : pressed ? 0.75 : 1,
                },
              ]}>
              <Text style={styles.sendIcon}>↑</Text>
            </Pressable>
          </View>
          <Text style={[styles.disclaimer, { color: colors.secondary }]}>
            VibeBot es un compañero de apoyo y humor; no emite diagnósticos ni reemplaza atención profesional.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
    alignItems: 'center',
  },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 18,
    paddingBottom: BottomTabInset + 18,
  },
  header: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
  },
  brandName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  funBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  funChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  funChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  messages: {
    flex: 1,
  },
  messageList: {
    gap: 12,
    paddingBottom: 14,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingRight: 28,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
    paddingRight: 0,
    paddingLeft: 40,
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  miniAvatarText: {
    fontSize: 15,
  },
  messageBubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    maxWidth: '100%',
  },
  botBubble: {
    borderBottomLeftRadius: 5,
  },
  userBubble: {
    borderBottomRightRadius: 5,
  },
  messageText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
  },
  composer: {
    minHeight: 49,
    maxHeight: 100,
    borderWidth: 1,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
    marginTop: 6,
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 11,
    maxHeight: 80,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 25,
    fontWeight: '700',
    marginTop: -2,
  },
  disclaimer: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 7,
  },
});
