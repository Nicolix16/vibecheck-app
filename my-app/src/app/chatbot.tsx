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

import { UITheme } from '@/constants/theme';

type Message = {
  id: number;
  text: string;
  from: 'bot' | 'user';
};

const JOKES = [
  '— ¿Qué le dice un jagüey a otro en el Meta?\n— ¡Nos vemos en la corriente!\n\nRespira hondo y tómate cinco minutos para despejar la mente.',
  '¿Sabes qué le dice un café a otro café antes de entrar a parcial?\n— ¡Nos vemos en el expreso!\n\nUn paso a la vez, que hoy sí sale todo.',
  '¿Por qué el libro de cálculo estaba tan agotado?\nPorque tenía demasiados problemas.\n\nSi tienes muchas entregas hoy, divídelas en partes pequeñas en la pestaña Estudiante.',
  '¿Qué le dice una impresora a otra a las 11:55 PM?\n— ¿Esa hoja es tuya o es impresión mía?\n\nRecuerda hacer pausas y descansar bien.',
];

const MOTIVATION = [
  'No tienes que resolver toda la semana hoy; concéntrate solo en el siguiente paso pequeño.',
  'Has superado todos tus días difíciles hasta ahora. Tómate un respiro, hidrátate y sigue a tu ritmo.',
  'Descansar no es perder el tiempo, es recargar energía para poder continuar con claridad.',
];

const INITIAL_MESSAGES: Message[] = [
  {
    id: 1,
    from: 'bot',
    text: '¡Hola! ¿Necesitas un chiste, motivación, o solo desenredarte?',
  },
  {
    id: 2,
    from: 'bot',
    text: 'Estoy aquí para escucharte sin juicios ni diagnósticos médicos. Cuéntame cómo va tu día.',
  },
];

export default function ChatbotScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const nextId = useRef(3);
  const jokeIdx = useRef(0);
  const motivIdx = useRef(0);

  function buildReply(userText: string): string {
    const q = userText.toLowerCase();

    if (/suicid|hacerme daño|quitarme la vida|no quiero vivir|morir/.test(q)) {
      return 'Lo que estás pasando es importante y no tienes que llevarlo a solas. Por favor dirígete a la sección Directorio para llamar a la Línea 123 o contactar la línea oficial "Yo Te Escucho" de Villavicencio.';
    }

    if (/diagn[oó]stic|qu[eé] enfermedad|medicamento|receta|psiquiatra|tratamiento/.test(q)) {
      return 'Recuerda que soy un asistente de compañía y organización, por lo que no realizo diagnósticos clínicos ni prescribo tratamientos. En la sección Directorio puedes consultar profesionales y líneas de escucha gratuitas.';
    }

    if (/chiste|risa|re[ií]r|broma|gracioso|humor/.test(q)) {
      const j = JOKES[jokeIdx.current % JOKES.length];
      jokeIdx.current += 1;
      return j;
    }

    if (/motivaci|frase|[aá]nimo|consejo/.test(q)) {
      const m = MOTIVATION[motivIdx.current % MOTIVATION.length];
      motivIdx.current += 1;
      return m;
    }

    if (/estr[eé]s|estudi|universidad|parcial|abrumad|tarea|cansad/.test(q)) {
      return 'Es normal sentirse saturado cuando se acumulan responsabilidades. Te sugiero elegir una sola tarea pequeña, usar el temporizador Pomodoro en la sección Estudiante y hacer una pausa corta.';
    }

    return 'Gracias por compartirlo conmigo. Te leo sin ningún juicio. ¿Quieres contarme un poco más sobre eso, o prefieres que te cuente un chiste para cambiar de aire?';
  }

  function sendMessage(customText?: string) {
    const text = (customText ?? draft).trim();
    if (!text) return;

    const userMsg: Message = { id: nextId.current++, from: 'user', text };
    const botMsg: Message = {
      id: nextId.current++,
      from: 'bot',
      text: buildReply(text),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!customText) {
      setDraft('');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <View style={styles.chatCard}>
          {/* Indigo Header matching the reference image */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.botBadge}>
                <Text style={styles.botBadgeText}>VB</Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>VibeBot Chat</Text>
                <Text style={styles.headerSubtitle}>
                  Compañía, humor ligero y escucha activa (sin diagnósticos clínicos)
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/explore')}
                style={styles.helpBtn}>
                <Text style={styles.helpBtnText}>Directorio de ayuda</Text>
              </Pressable>
              <Pressable
                onPress={() => setMessages(INITIAL_MESSAGES)}
                style={styles.resetBtn}>
                <Text style={styles.resetBtnText}>Reiniciar</Text>
              </Pressable>
            </View>
          </View>

          {/* Messages Area */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesScroll}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              scrollViewRef.current?.scrollToEnd({ animated: true })
            }>
            <Text style={styles.dateSeparator}>Hoy</Text>

            {messages.map((msg) => {
              const isUser = msg.from === 'user';
              return (
                <View
                  key={msg.id}
                  style={[styles.msgRow, isUser && styles.msgRowUser]}>
                  {!isUser && (
                    <View style={styles.botAvatarSmall}>
                      <Text style={styles.botAvatarSmallText}>v</Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.bubble,
                      isUser ? styles.userBubble : styles.botBubble,
                    ]}>
                    <Text
                      style={[
                        styles.bubbleText,
                        isUser && { color: '#FFFFFF' },
                      ]}>
                      {msg.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Quick Suggestion Pills */}
          <View style={styles.suggestionsBar}>
            <Pressable
              onPress={() => sendMessage('Cuéntame un chiste para despejarme')}
              style={styles.suggestionPill}>
              <Text style={styles.suggestionText}>Pedir un chiste</Text>
            </Pressable>
            <Pressable
              onPress={() => sendMessage('Dame una frase de motivación para hoy')}
              style={styles.suggestionPill}>
              <Text style={styles.suggestionText}>Frase de motivación</Text>
            </Pressable>
            <Pressable
              onPress={() => sendMessage('Me siento estresado con la universidad')}
              style={styles.suggestionPill}>
              <Text style={styles.suggestionText}>Manejar estrés académico</Text>
            </Pressable>
          </View>

          {/* Input Bar */}
          <View style={styles.composerBar}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => sendMessage()}
              placeholder="Escribe un mensaje..."
              placeholderTextColor={UITheme.textLight}
              returnKeyType="send"
              style={styles.input}
            />
            <Pressable
              onPress={() => sendMessage()}
              style={styles.sendButton}>
              <Text style={styles.sendButtonText}>➤</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: UITheme.bg,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  chatCard: {
    flex: 1,
    backgroundColor: UITheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UITheme.border,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: UITheme.primary,
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  botBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#E0E7FF',
    fontSize: 11.5,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  helpBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  helpBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  resetBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    padding: 20,
    gap: 12,
  },
  dateSeparator: {
    textAlign: 'center',
    color: UITheme.textLight,
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  msgRowUser: {
    justifyContent: 'flex-end',
  },
  botAvatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: UITheme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botAvatarSmallText: {
    color: UITheme.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  bubble: {
    maxWidth: '75%',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 16,
  },
  botBubble: {
    backgroundColor: '#F1F5F9',
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: UITheme.primary,
    borderBottomRightRadius: 4,
  },
  bubbleText: {
    color: UITheme.text,
    fontSize: 13.5,
    lineHeight: 20,
  },
  suggestionsBar: {
    borderTopWidth: 1,
    borderTopColor: UITheme.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#F8FAFC',
  },
  suggestionPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 16,
  },
  suggestionText: {
    color: UITheme.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  composerBar: {
    borderTopWidth: 1,
    borderTopColor: UITheme.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13.5,
    color: UITheme.text,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UITheme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
