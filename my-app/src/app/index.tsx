import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MoodLevel = 'great' | 'good' | 'meh' | 'low' | 'overwhelmed';

type MoodOption = {
  id: MoodLevel;
  emoji: string;
  label: string;
  color: string;
  bgSoft: string;
  isDistress: boolean;
};

type MoodEntry = {
  id: string;
  dateLabel: string;
  mood: MoodLevel;
  tags: string[];
  note: string;
};

const MOOD_OPTIONS: MoodOption[] = [
  {
    id: 'great',
    emoji: '😄',
    label: 'Genial',
    color: '#2E9E6B',
    bgSoft: '#E6F7EF',
    isDistress: false,
  },
  {
    id: 'good',
    emoji: '🙂',
    label: 'Tranquilo',
    color: '#4B8BF4',
    bgSoft: '#EBF3FF',
    isDistress: false,
  },
  {
    id: 'meh',
    emoji: '😐',
    label: 'Regular',
    color: '#D99B26',
    bgSoft: '#FFF8E6',
    isDistress: false,
  },
  {
    id: 'low',
    emoji: '😔',
    label: 'Triste / Bajón',
    color: '#E06D53',
    bgSoft: '#FFF0EC',
    isDistress: true,
  },
  {
    id: 'overwhelmed',
    emoji: '😰',
    label: 'Abrumado',
    color: '#C94A6A',
    bgSoft: '#FCECEF',
    isDistress: true,
  },
];

const CONTEXT_TAGS = [
  '📚 Universidad',
  '🏠 Familia',
  '💤 Descanso',
  '💰 Economía',
  '🤝 Amigos',
  '💭 Pensamientos',
];

const WHATSAPP_PRESETS = [
  'Hola 👋 Últimamente no me he sentido muy bien y quería saber si tienes un momento para hablar o acompañarme.',
  'Hola, hoy ha sido un día pesado para mí y no quería quedarme callado/a. ¿Podemos conversar un rato?',
  'Hola, he tenido días difíciles con el estudio y mis ánimos. Te escribo porque confío mucho en ti.',
];

const INITIAL_ENTRIES: MoodEntry[] = [
  {
    id: 'entry-1',
    dateLabel: 'Ayer, 8:40 PM',
    mood: 'low',
    tags: ['📚 Universidad', '💤 Descanso'],
    note: 'Sentí que no me alcanzaba el tiempo para todo lo de la semana y dormí poco.',
  },
  {
    id: 'entry-2',
    dateLabel: 'Hace 2 días, 7:15 PM',
    mood: 'overwhelmed',
    tags: ['📚 Universidad', '🏠 Familia'],
    note: 'Mucha presión por los parciales y expectativas en casa.',
  },
];

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [entries, setEntries] = useState<MoodEntry[]>(INITIAL_ENTRIES);
  const [savedBanner, setSavedBanner] = useState(false);

  // WhatsApp trusted person state
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [customWaMessage, setCustomWaMessage] = useState(WHATSAPP_PRESETS[0]);

  const colors = {
    background: theme.background,
    card: theme.backgroundElement,
    border: theme.backgroundSelected,
    text: theme.text,
    secondary: theme.textSecondary,
    accent: '#EF7352',
    accentSoft: '#FFF0E9',
    whatsapp: '#25D366',
    whatsappSoft: '#E8FBF0',
    warningBg: '#FFF4EC',
    warningBorder: '#F7B28B',
    warningText: '#9C3B16',
    sosBg: '#FEECEC',
    sosText: '#C83232',
  };

  // Count how many recent entries show distress (low or overwhelmed)
  const distressCount = entries.filter((e) => {
    const opt = MOOD_OPTIONS.find((m) => m.id === e.mood);
    return opt?.isDistress;
  }).length;

  const showPersistentDistressAlert = distressCount >= 3;

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function handleSaveEntry() {
    if (!selectedMood) return;

    const newEntry: MoodEntry = {
      id: `entry-${Date.now()}`,
      dateLabel: 'Hoy, ahora mismo',
      mood: selectedMood,
      tags: selectedTags,
      note: note.trim() || 'Registro de estado de ánimo sin nota adicional.',
    };

    setEntries((prev) => [newEntry, ...prev]);
    setSelectedMood(null);
    setSelectedTags([]);
    setNote('');
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 4000);
  }

  function simulateBadStreak() {
    const extraEntry: MoodEntry = {
      id: `entry-sim-${Date.now()}`,
      dateLabel: 'Hoy (Registro reciente)',
      mood: 'low',
      tags: ['📚 Universidad', '💭 Pensamientos'],
      note: 'Llevo varios días sintiéndome agotado y sin mucha energía.',
    };
    setEntries((prev) => [extraEntry, ...prev]);
  }

  async function sendWhatsAppToTrustedContact() {
    const cleanPhone = contactPhone.replace(/[^\d]/g, '');
    const greeting = contactName.trim() ? `Hola ${contactName.trim()}. ` : '';
    const messageToSend = `${greeting}${customWaMessage.trim()}`;
    const encoded = encodeURIComponent(messageToSend);

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;

    try {
      await Linking.openURL(url);
    } catch {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        Alert.alert(
          'No se pudo abrir WhatsApp',
          'Verifica que tengas WhatsApp instalado o intenta desde el navegador.'
        );
      }
    }
  }

  function callEmergencyLine(number: string) {
    Linking.openURL(`tel:${number}`);
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {/* Top Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={[styles.logoBox, { backgroundColor: colors.accent }]}>
                <Text style={styles.logoText}>V</Text>
              </View>
              <View>
                <Text style={[styles.appTitle, { color: colors.text }]}>VibeCheck</Text>
                <Text style={[styles.appSubtitle, { color: colors.secondary }]}>
                  Tu registro diario y red de apoyo
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/explore')}
              style={({ pressed }) => [
                styles.sosButton,
                { backgroundColor: colors.sosBg, opacity: pressed ? 0.8 : 1 },
              ]}>
              <Text style={[styles.sosButtonText, { color: colors.sosText }]}>
                🚨 Líneas de Ayuda
              </Text>
            </Pressable>
          </View>

          {/* Quick Emergency Strip */}
          <View style={[styles.quickHelpBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.quickHelpCopy}>
              <Text style={[styles.quickHelpTitle, { color: colors.text }]}>
                ¿Necesitas ser escuchado hoy?
              </Text>
              <Text style={[styles.quickHelpSub, { color: colors.secondary }]}>
                Líneas gratuitas 24/7 y centros de escucha en tu ciudad.
              </Text>
            </View>
            <View style={styles.quickHelpActions}>
              <Pressable
                onPress={() => callEmergencyLine('106')}
                style={[styles.miniCallBtn, { backgroundColor: colors.accent }]}>
                <Text style={styles.miniCallBtnText}>📞 Línea 106</Text>
              </Pressable>
              <Pressable
                onPress={() => callEmergencyLine('123')}
                style={[styles.miniCallBtn, { backgroundColor: '#D94343' }]}>
                <Text style={styles.miniCallBtnText}>🚨 123</Text>
              </Pressable>
            </View>
          </View>

          {/* Persistent Distress Alert (Triggers when 3+ low/overwhelmed entries exist) */}
          {showPersistentDistressAlert ? (
            <View
              style={[
                styles.streakAlertCard,
                { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
              ]}>
              <View style={styles.streakHeader}>
                <Text style={styles.streakEmoji}>💛</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.streakTitle, { color: colors.warningText }]}>
                    Notamos que llevas varios días sintiéndote mal
                  </Text>
                  <Text style={[styles.streakBody, { color: colors.warningText }]}>
                    Has registrado {distressCount} momentos difíciles recientemente. Está bien no
                    poder con todo a solas; pedir ayuda es un acto de valentía.
                  </Text>
                </View>
              </View>
              <View style={styles.streakActions}>
                <Pressable
                  onPress={() => router.push('/explore')}
                  style={[styles.streakActionPrimary, { backgroundColor: colors.accent }]}>
                  <Text style={styles.streakActionPrimaryText}>
                    Buscar apoyo en mi ciudad
                  </Text>
                </Pressable>
                <Pressable
                  onPress={sendWhatsAppToTrustedContact}
                  style={[styles.streakActionSecondary, { backgroundColor: '#1FA855' }]}>
                  <Text style={styles.streakActionSecondaryText}>
                    💬 Escribir a un amigo
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={[styles.tipBanner, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.tipBannerText, { color: '#B84A29' }]}>
                💡 Si registras varios días difíciles seguidos, VibeCheck activará recomendaciones
                de cuidado y contacto rápido.
              </Text>
              <Pressable onPress={simulateBadStreak} style={styles.simulateLink}>
                <Text style={[styles.simulateLinkText, { color: colors.accent }]}>
                  Probar alerta ahora →
                </Text>
              </Pressable>
            </View>
          )}

          {/* Daily Check-in Card */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                1. ¿Cómo te sientes hoy?
              </Text>
              <Text style={[styles.dateBadge, { color: colors.secondary }]}>Registro diario</Text>
            </View>
            <Text style={[styles.sectionDescription, { color: colors.secondary }]}>
              Elige el estado que mejor describa tu momento actual y desahógate con confianza.
            </Text>

            <View style={styles.moodGrid}>
              {MOOD_OPTIONS.map((option) => {
                const isSelected = selectedMood === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setSelectedMood(option.id)}
                    style={[
                      styles.moodItem,
                      {
                        backgroundColor: isSelected ? option.bgSoft : colors.background,
                        borderColor: isSelected ? option.color : colors.border,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}>
                    <Text style={styles.moodEmoji}>{option.emoji}</Text>
                    <Text
                      style={[
                        styles.moodLabel,
                        { color: isSelected ? option.color : colors.text },
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.subLabel, { color: colors.text }]}>
              ¿Qué influye en cómo te sientes? (Opcional)
            </Text>
            <View style={styles.tagsWrap}>
              {CONTEXT_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    onPress={() => toggleTag(tag)}
                    style={[
                      styles.tagChip,
                      {
                        backgroundColor: active ? colors.accent : colors.background,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.tagChipText,
                        { color: active ? '#FFFFFF' : colors.text },
                      ]}>
                      {tag}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.subLabel, { color: colors.text }]}>
              Expresa lo que tienes en mente
            </Text>
            <TextInput
              multiline
              value={note}
              onChangeText={setNote}
              placeholder="Escribe aquí cómo ha ido tu día, qué te preocupa o qué lograste hoy..."
              placeholderTextColor={colors.secondary}
              style={[
                styles.textArea,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {savedBanner && (
              <View style={styles.savedNotification}>
                <Text style={styles.savedNotificationText}>
                  ✅ Tu registro de hoy fue guardado. ¡Gracias por escucharte!
                </Text>
              </View>
            )}

            <Pressable
              disabled={!selectedMood}
              onPress={handleSaveEntry}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: colors.accent,
                  opacity: !selectedMood ? 0.45 : pressed ? 0.8 : 1,
                },
              ]}>
              <Text style={styles.primaryButtonText}>Guardar en mi diario</Text>
            </Pressable>
          </View>

          {/* Connect with a Trusted Person via WhatsApp */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                2. Conectar con alguien de confianza
              </Text>
              <View style={[styles.waBadge, { backgroundColor: colors.whatsappSoft }]}>
                <Text style={styles.waBadgeText}>WhatsApp</Text>
              </View>
            </View>
            <Text style={[styles.sectionDescription, { color: colors.secondary }]}>
              A veces cuesta encontrar las palabras. Elige un mensaje predeterminado y envíaselo a
              un amigo, familiar o persona de apoyo por WhatsApp.
            </Text>

            <View style={styles.contactInputsRow}>
              <TextInput
                value={contactName}
                onChangeText={setContactName}
                placeholder="Nombre (ej. Mamá, Sebas)"
                placeholderTextColor={colors.secondary}
                style={[
                  styles.smallInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
              <TextInput
                value={contactPhone}
                onChangeText={setContactPhone}
                keyboardType="phone-pad"
                placeholder="Celular (ej. 573001234567)"
                placeholderTextColor={colors.secondary}
                style={[
                  styles.smallInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <Text style={[styles.subLabel, { color: colors.text }]}>
              Elige un mensaje predeterminado:
            </Text>
            <View style={styles.presetList}>
              {WHATSAPP_PRESETS.map((preset, idx) => {
                const selected = selectedPresetIdx === idx;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => {
                      setSelectedPresetIdx(idx);
                      setCustomWaMessage(preset);
                    }}
                    style={[
                      styles.presetItem,
                      {
                        backgroundColor: selected ? colors.whatsappSoft : colors.background,
                        borderColor: selected ? '#1FA855' : colors.border,
                      },
                    ]}>
                    <Text style={[styles.presetText, { color: selected ? '#135E32' : colors.text }]}>
                      “{preset}”
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.subLabel, { color: colors.text }]}>
              Personaliza tu mensaje si lo deseas:
            </Text>
            <TextInput
              multiline
              value={customWaMessage}
              onChangeText={setCustomWaMessage}
              style={[
                styles.waMessageInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Pressable
              onPress={sendWhatsAppToTrustedContact}
              style={({ pressed }) => [
                styles.whatsappButton,
                { opacity: pressed ? 0.85 : 1 },
              ]}>
              <Text style={styles.whatsappButtonText}>
                💬 Enviar mensaje por WhatsApp
              </Text>
            </Pressable>
          </View>

          {/* Shortcuts to other modules */}
          <View style={styles.shortcutsRow}>
            <Pressable
              onPress={() => router.push('/estudiantes')}
              style={[
                styles.shortcutCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <Text style={styles.shortcutEmoji}>🎓</Text>
              <Text style={[styles.shortcutTitle, { color: colors.text }]}>
                Módulo Estudiantil
              </Text>
              <Text style={[styles.shortcutDesc, { color: colors.secondary }]}>
                Tareas, pausas Pomodoro y manejo de estrés académico.
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/chatbot')}
              style={[
                styles.shortcutCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <Text style={styles.shortcutEmoji}>🤖</Text>
              <Text style={[styles.shortcutTitle, { color: colors.text }]}>
                Hablar con VibeBot
              </Text>
              <Text style={[styles.shortcutDesc, { color: colors.secondary }]}>
                Chistes, desahogo sin juicios y buena vibra.
              </Text>
            </Pressable>
          </View>

          {/* Mood History */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                3. Tu historial emocional
              </Text>
              <Text style={[styles.dateBadge, { color: colors.secondary }]}>
                {entries.length} registros
              </Text>
            </View>

            <View style={styles.historyList}>
              {entries.map((entry) => {
                const moodInfo =
                  MOOD_OPTIONS.find((m) => m.id === entry.mood) ?? MOOD_OPTIONS[2];
                return (
                  <View
                    key={entry.id}
                    style={[
                      styles.historyItem,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}>
                    <View style={styles.historyTop}>
                      <View style={styles.historyMoodBadge}>
                        <Text style={styles.historyEmoji}>{moodInfo.emoji}</Text>
                        <Text style={[styles.historyMoodLabel, { color: moodInfo.color }]}>
                          {moodInfo.label}
                        </Text>
                      </View>
                      <Text style={[styles.historyDate, { color: colors.secondary }]}>
                        {entry.dateLabel}
                      </Text>
                    </View>

                    {entry.tags.length > 0 && (
                      <View style={styles.historyTagsRow}>
                        {entry.tags.map((t) => (
                          <View
                            key={t}
                            style={[styles.historyTag, { backgroundColor: colors.card }]}>
                            <Text style={[styles.historyTagText, { color: colors.secondary }]}>
                              {t}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    <Text style={[styles.historyNote, { color: colors.text }]}>
                      {entry.note}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: BottomTabInset + 36,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  appTitle: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  appSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  sosButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  sosButtonText: {
    fontSize: 12,
    fontWeight: '800',
  },
  quickHelpBar: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickHelpCopy: {
    flex: 1,
    minWidth: 180,
  },
  quickHelpTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  quickHelpSub: {
    fontSize: 12,
    marginTop: 2,
  },
  quickHelpActions: {
    flexDirection: 'row',
    gap: 8,
  },
  miniCallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  miniCallBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  tipBanner: {
    borderRadius: 14,
    padding: 13,
    gap: 6,
  },
  tipBannerText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  simulateLink: {
    alignSelf: 'flex-start',
  },
  simulateLinkText: {
    fontSize: 12,
    fontWeight: '800',
  },
  streakAlertCard: {
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  streakHeader: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  streakEmoji: {
    fontSize: 26,
  },
  streakTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  streakBody: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
    fontWeight: '500',
  },
  streakActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  streakActionPrimary: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  streakActionPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  streakActionSecondary: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  streakActionSecondaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  dateBadge: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionDescription: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  moodItem: {
    flexGrow: 1,
    minWidth: 92,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    gap: 5,
  },
  moodEmoji: {
    fontSize: 26,
  },
  moodLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  tagChip: {
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 84,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  savedNotification: {
    backgroundColor: '#E6F7EF',
    padding: 10,
    borderRadius: 12,
  },
  savedNotificationText: {
    color: '#1E7A4C',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryButton: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  waBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  waBadgeText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '800',
  },
  contactInputsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallInput: {
    flex: 1,
    minWidth: 140,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  presetList: {
    gap: 8,
  },
  presetItem: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  presetText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  waMessageInput: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 68,
    padding: 11,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  whatsappButton: {
    backgroundColor: '#1FA855',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  shortcutsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  shortcutCard: {
    flex: 1,
    minWidth: 150,
    borderWidth: 1,
    borderRadius: 18,
    padding: 15,
    gap: 6,
  },
  shortcutEmoji: {
    fontSize: 26,
  },
  shortcutTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  shortcutDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  historyList: {
    gap: 10,
  },
  historyItem: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 8,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyMoodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyEmoji: {
    fontSize: 18,
  },
  historyMoodLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  historyDate: {
    fontSize: 11,
  },
  historyTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  historyTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  historyTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  historyNote: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});
