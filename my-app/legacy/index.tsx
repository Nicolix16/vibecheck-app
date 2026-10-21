import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { UITheme } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type MoodOption = {
  id: string;
  label: string;
  face: string;
  tileBg: string;
  tileBorder: string;
  isDistress: boolean;
  feedback: string;
};

const MOODS: MoodOption[] = [
  {
    id: 'feliz',
    label: '¡Feliz!',
    face: '😄',
    tileBg: '#E0F2FE',
    tileBorder: '#38BDF8',
    isDistress: false,
    feedback: 'Registro guardado: Qué bueno ver que hoy te sientes feliz.',
  },
  {
    id: 'estresado',
    label: 'Estresado',
    face: '😥',
    tileBg: '#FFE4E6',
    tileBorder: '#FB7185',
    isDistress: true,
    feedback: 'Registro guardado: Tómate una pausa corta y divide tus pendientes.',
  },
  {
    id: 'cansado',
    label: 'Cansado',
    face: '😴',
    tileBg: '#FEF3C7',
    tileBorder: '#FBBF24',
    isDistress: true,
    feedback: 'Registro guardado: Escucha a tu cuerpo y prioriza descansar hoy.',
  },
  {
    id: 'emocionado',
    label: 'Emocionado',
    face: '🤩',
    tileBg: '#FCE7F3',
    tileBorder: '#F472B6',
    isDistress: false,
    feedback: 'Registro guardado: Aprovecha esa motivación para tus metas de hoy.',
  },
  {
    id: 'meh',
    label: 'Meh',
    face: '😐',
    tileBg: '#DCFCE7',
    tileBorder: '#4ADE80',
    isDistress: false,
    feedback: 'Registro guardado: Un día neutral también es parte del proceso.',
  },
];

const QUICK_DIRECTORY = [
  {
    id: 'd1',
    name: 'Línea de Urgencia 123',
    sub: 'Atención de emergencias y crisis en Villavicencio',
    phone: '123',
    city: 'Villavicencio',
    type: 'Urgencias',
  },
  {
    id: 'd2',
    name: 'Línea "Yo Te Escucho" (Alcaldía)',
    sub: 'Escucha activa y orientación psicológica',
    phone: '3168750876',
    city: 'Villavicencio',
    type: 'Líneas de escucha',
  },
  {
    id: 'd3',
    name: 'Centro de Escucha San Marcos',
    sub: 'Atención comunitaria y orientación presencial',
    phone: '6086817900',
    city: 'Villavicencio',
    type: 'Centros de escucha',
  },
  {
    id: 'd4',
    name: 'Urgencias Hospital Departamental',
    sub: 'Red pública hospitalaria del Meta',
    phone: '6086817900',
    city: 'Villavicencio',
    type: 'Servicios públicos',
  },
];

const SERVICE_FILTERS = [
  'Todos los servicios',
  'Líneas de escucha',
  'Centros de escucha',
  'Servicios públicos',
  'Urgencias',
];

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const isWide = width >= 980;

  // Mood state
  const [selectedMood, setSelectedMood] = useState<MoodOption | null>(MOODS[0]);
  const [moodNote, setMoodNote] = useState('');
  const [distressStreak, setDistressStreak] = useState(2);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Embedded VibeBot mini-chat state
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: number; from: 'bot' | 'user'; text: string }>
  >([
    {
      id: 1,
      from: 'bot',
      text: '¡Hola! ¿Necesitas un chiste, motivación, o solo desenredarte?',
    },
    {
      id: 2,
      from: 'bot',
      text: 'Estoy aquí para escuchar sin juicios ni diagnósticos.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Directory filter state
  const [dirSearch, setDirSearch] = useState('');
  const [dirFilter, setDirFilter] = useState('Todos los servicios');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Student bottom row state
  const [tasks, setTasks] = useState<
    Array<{ id: string | number; label: string; done: boolean }>
  >([
    { id: 1, label: 'Adelantar lectura del taller', done: true },
    { id: 2, label: 'Organizar apuntes de la semana', done: false },
    { id: 3, label: 'Hacer pausa activa de 10 min', done: false },
    { id: 4, label: 'Registrar avance del proyecto', done: false },
  ]);
  const [pomoSeconds, setPomoSeconds] = useState(11 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  // WhatsApp Support Modal state
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waPhone, setWaPhone] = useState('');

  useEffect(() => {
    async function loadFromSupabase() {
      if (!isSupabaseConfigured || !supabase) return;

      const { data: taskRows } = await supabase
        .from('student_tasks')
        .select('id, title, done')
        .order('created_at', { ascending: false })
        .limit(6);

      if (taskRows && taskRows.length > 0) {
        setTasks(
          taskRows.map((row) => ({
            id: row.id,
            label: row.title,
            done: Boolean(row.done),
          }))
        );
      }

      const { data: moodRows } = await supabase
        .from('mood_entries')
        .select('mood_id, is_distress')
        .order('created_at', { ascending: false })
        .limit(5);

      if (moodRows && moodRows.length > 0) {
        const distressTotal = moodRows.filter((r) => r.is_distress).length;
        setDistressStreak(distressTotal);
      }
    }
    loadFromSupabase();
  }, []);

  useEffect(() => {
    if (!pomoRunning) return;
    const timer = setInterval(() => {
      setPomoSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [pomoRunning]);

  async function handleSelectMood(m: MoodOption) {
    setSelectedMood(m);
    if (m.isDistress) {
      setDistressStreak((prev) => prev + 1);
    }
    setSavedNotice(m.feedback);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('mood_entries').insert({
        user_id: user?.id ?? null,
        mood_id: m.id,
        mood_label: m.label,
        note: moodNote.trim() || null,
        is_distress: m.isDistress,
      });
    }
  }

  function handleSendMiniChat() {
    const text = chatInput.trim();
    if (!text) return;

    const lower = text.toLowerCase();
    let reply =
      'Gracias por contármelo. Recuerda ir un paso a la vez hoy. Si quieres hablar más a fondo, abre la pestaña VibeBot.';
    if (lower.includes('chiste')) {
      reply =
        '¿Por qué el libro de matemáticas estaba estresado? Porque tenía demasiados problemas. ¡Respira hondo que hoy sí se logra!';
    } else if (lower.includes('estres') || lower.includes('estrés') || lower.includes('mal')) {
      reply =
        'Se vale sentirse cargado. Haz una pausa corta y recuerda que en el Directorio tienes canales oficiales de escucha gratuita.';
    }

    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), from: 'user', text },
      { id: Date.now() + 1, from: 'bot', text: reply },
    ]);
    setChatInput('');
  }

  async function toggleTask(id: string | number) {
    const target = tasks.find((t) => t.id === id);
    const nextDone = target ? !target.done : true;

    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: nextDone } : t))
    );

    if (isSupabaseConfigured && supabase && typeof id === 'string') {
      await supabase.from('student_tasks').update({ done: nextDone }).eq('id', id);
    }
  }

  function formatPomo(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function openWhatsApp(text: string, phone = '') {
    setWaModalOpen(false);
    const clean = phone.replace(/[^\d]/g, '');
    const encoded = encodeURIComponent(text);
    const url = clean
      ? `https://wa.me/${clean}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;

    try {
      await Linking.openURL(url);
    } catch {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      }
    }
  }

  const filteredDirectory = QUICK_DIRECTORY.filter((item) => {
    const matchesType =
      dirFilter === 'Todos los servicios' || item.type === dirFilter;
    const q = dirSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sub.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled">
      <View style={styles.dashboardContainer}>
        {/* TOP 3-COLUMN GRID */}
        <View style={[styles.topGrid, !isWide && styles.stackColumn]}>
          {/* COLUMN 1: Registro de Ánimo + Ayuda Institucional */}
          <View style={[styles.colLeft, !isWide && styles.fullWidth]}>
            {/* Card: Registro de Ánimo */}
            <View style={styles.whiteCard}>
              <Text style={styles.cardHeading}>Registro de Ánimo</Text>
              <Text style={styles.moodPromptTitle}>¿Cómo te sientes hoy?</Text>

              <View style={styles.moodTilesRow}>
                {MOODS.map((m) => {
                  const active = selectedMood?.id === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => handleSelectMood(m)}
                      style={styles.moodTileWrapper}>
                      <View
                        style={[
                          styles.moodSquare,
                          {
                            backgroundColor: m.tileBg,
                            borderColor: active ? UITheme.primary : m.tileBorder,
                            borderWidth: active ? 2.5 : 1,
                          },
                        ]}>
                        <Text style={styles.moodFaceText}>{m.face}</Text>
                      </View>
                      <Text
                        style={[
                          styles.moodTileLabel,
                          active && styles.moodTileLabelActive,
                        ]}>
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {savedNotice && (
                <View style={styles.feedbackBanner}>
                  <Text style={styles.feedbackBannerText}>{savedNotice}</Text>
                </View>
              )}

              {/* Daily Note Input */}
              <View style={styles.noteRow}>
                <TextInput
                  value={moodNote}
                  onChangeText={setMoodNote}
                  placeholder="Añade una nota sobre tu día (opcional)..."
                  placeholderTextColor={UITheme.textLight}
                  style={styles.noteInput}
                />
                {moodNote.trim().length > 0 && (
                  <Pressable
                    onPress={() => {
                      setSavedNotice('Nota diaria guardada en tu registro personal.');
                      setMoodNote('');
                    }}
                    style={styles.saveNoteBtn}>
                    <Text style={styles.saveNoteBtnText}>Guardar</Text>
                  </Pressable>
                )}
              </View>

              {/* Alert when user feels bad for several days */}
              {distressStreak >= 3 && (
                <View style={styles.distressAlert}>
                  <Text style={styles.distressAlertTitle}>
                    Has registrado varios días difíciles recientemente
                  </Text>
                  <Text style={styles.distressAlertSub}>
                    Te recomendamos contactar una línea de escucha o escribirle a una persona de confianza.
                  </Text>
                </View>
              )}
            </View>

            {/* Card: Ayuda Institucional */}
            <View style={styles.whiteCard}>
              <Text style={styles.cardHeading}>Ayuda Institucional</Text>

              <Pressable
                onPress={() => router.push('/estudiantes')}
                style={({ pressed }) => [
                  styles.actionRowCard,
                  pressed && { backgroundColor: '#F8FAFC' },
                ]}>
                <View style={[styles.actionIconBox, { backgroundColor: UITheme.primarySoft }]}>
                  <Text style={[styles.actionSymbol, { color: UITheme.primary }]}>✓</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionRowTitle}>Pausas Activas y Organización</Text>
                  <Text style={styles.actionRowSub}>
                    Temporizador Pomodoro y gestión de carga académica
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>

              <Pressable
                onPress={() => setWaModalOpen(true)}
                style={({ pressed }) => [
                  styles.actionRowCard,
                  pressed && { backgroundColor: '#F8FAFC' },
                ]}>
                <View style={[styles.actionIconBox, { backgroundColor: UITheme.tealSoft }]}>
                  <Text style={[styles.actionSymbol, { color: UITheme.teal }]}>✉</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionRowTitle}>Enviar Mensaje de Apoyo</Text>
                  <Text style={styles.actionRowSub}>
                    Conecta por WhatsApp con un contacto de confianza
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            </View>
          </View>

          {/* COLUMN 2: VibeBot Chat Card */}
          <View style={[styles.colCenter, !isWide && styles.fullWidth]}>
            <View style={styles.vibebotCard}>
              {/* Purple Header */}
              <View style={styles.vibebotHeader}>
                <View style={styles.vibebotHeaderLeft}>
                  <View style={styles.botBadgeCircle}>
                    <Text style={styles.botBadgeText}>VB</Text>
                  </View>
                  <View>
                    <Text style={styles.vibebotHeaderTitle}>VibeBot Chat</Text>
                    <Text style={styles.vibebotHeaderSub}>
                      Apoyo y humor sin diagnósticos
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => router.push('/chatbot')}
                  style={styles.expandChatBtn}>
                  <Text style={styles.expandChatBtnText}>Abrir chat</Text>
                </Pressable>
              </View>

              {/* Messages Area */}
              <View style={styles.miniChatBody}>
                <Text style={styles.todayLabel}>Hoy</Text>

                {chatMessages.slice(-3).map((msg) => {
                  const isUser = msg.from === 'user';
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.miniMsgRow,
                        isUser && styles.miniMsgRowUser,
                      ]}>
                      {!isUser && (
                        <View style={styles.miniBotDot}>
                          <Text style={styles.miniBotDotText}>v</Text>
                        </View>
                      )}
                      <View
                        style={[
                          styles.miniBubble,
                          isUser ? styles.miniBubbleUser : styles.miniBubbleBot,
                        ]}>
                        <Text
                          style={[
                            styles.miniBubbleText,
                            isUser && { color: '#FFFFFF' },
                          ]}>
                          {msg.text}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Input Row */}
              <View style={styles.miniChatComposer}>
                <TextInput
                  value={chatInput}
                  onChangeText={setChatInput}
                  onSubmitEditing={handleSendMiniChat}
                  placeholder="Escribe un mensaje o pide un chiste..."
                  placeholderTextColor={UITheme.textLight}
                  style={styles.miniChatInput}
                />
                <Pressable onPress={handleSendMiniChat} style={styles.miniSendBtn}>
                  <Text style={styles.miniSendBtnText}>➤</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* COLUMN 3: Directorio de Ayuda Institucional */}
          <View style={[styles.colRight, !isWide && styles.fullWidth]}>
            <View style={styles.whiteCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardHeading}>Directorio de Ayuda Institucional</Text>
                <Pressable onPress={() => router.push('/explore')}>
                  <Text style={styles.linkText}>Ver todo</Text>
                </Pressable>
              </View>

              {/* Search Input */}
              <View style={styles.searchBox}>
                <Text style={styles.searchSymbol}>⌕</Text>
                <TextInput
                  value={dirSearch}
                  onChangeText={setDirSearch}
                  placeholder="Buscar servicio o entidad..."
                  placeholderTextColor={UITheme.textLight}
                  style={styles.searchInput}
                />
              </View>

              {/* Filter Dropdown */}
              <Pressable
                onPress={() => setShowFilterMenu((v) => !v)}
                style={styles.filterSelect}>
                <Text style={styles.filterSelectText}>{dirFilter}</Text>
                <Text style={styles.filterSelectArrow}>▾</Text>
              </Pressable>

              {showFilterMenu && (
                <View style={styles.filterDropdownList}>
                  {SERVICE_FILTERS.map((f) => (
                    <Pressable
                      key={f}
                      onPress={() => {
                        setDirFilter(f);
                        setShowFilterMenu(false);
                      }}
                      style={styles.filterOptionItem}>
                      <Text
                        style={[
                          styles.filterOptionText,
                          dirFilter === f && {
                            color: UITheme.primary,
                            fontWeight: '700',
                          },
                        ]}>
                        {f}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Directory Items */}
              <View style={styles.dirCompactList}>
                {filteredDirectory.map((item) => (
                  <View key={item.id} style={styles.dirCompactCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dirItemTitle}>{item.name}</Text>
                      <Text style={styles.dirItemSub}>{item.sub}</Text>
                      <View style={styles.dirMetaRow}>
                        <Text style={styles.dirMetaText}>Tel: {item.phone}</Text>
                        <Text style={styles.dirMetaDot}>•</Text>
                        <Text style={styles.dirMetaText}>{item.city}</Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => Linking.openURL(`tel:${item.phone}`)}
                      style={styles.dirCallLink}>
                      <Text style={styles.dirCallLinkText}>Llamar</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* BOTTOM SECTION: Módulo Estudiantil */}
        <View style={styles.studentSectionBlock}>
          <View style={styles.sectionTitleBar}>
            <Text style={styles.sectionMainTitle}>Módulo Estudiantil</Text>
            <Pressable onPress={() => router.push('/estudiantes')}>
              <Text style={styles.linkText}>Ir al módulo completo ›</Text>
            </Pressable>
          </View>

          <View style={[styles.bottomGrid, !isWide && styles.stackColumn]}>
            {/* Subcard 1: Rutas Verificadas & Enlace Directo a WhatsApp */}
            <View style={[styles.whiteCard, styles.bottomCol]}>
              <Text style={styles.subCardTitle}>Rutas Verificadas</Text>
              <Pressable
                onPress={() => router.push('/explore')}
                style={styles.filterSelect}>
                <Text style={styles.filterSelectText}>Ciudad: Villavicencio</Text>
                <Text style={styles.filterSelectArrow}>▾</Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  openWhatsApp(
                    'Hola, me comunico desde VibeCheck y me gustaría recibir orientación.',
                    '573168750876'
                  )
                }
                style={styles.tealWaButton}>
                <View style={styles.tealWaBadge}>
                  <Text style={styles.tealWaBadgeText}>WA</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tealWaTitle}>ENLACE DIRECTO A WHATSAPP</Text>
                  <Text style={styles.tealWaSub}>
                    Atención en línea por WhatsApp oficial
                  </Text>
                </View>
              </Pressable>

              <Text style={styles.verifiedFootnote}>
                Fuente verificada: Alcaldía de Villavicencio y Secretaría de Salud.
              </Text>
            </View>

            {/* Subcard 2: Gestión de Tareas */}
            <View style={[styles.whiteCard, styles.bottomCol]}>
              <Text style={styles.subCardTitle}>Gestión de Tareas</Text>
              <View style={styles.checkListWrap}>
                {tasks.map((task) => (
                  <Pressable
                    key={task.id}
                    onPress={() => toggleTask(task.id)}
                    style={styles.checkRow}>
                    <View
                      style={[
                        styles.checkbox,
                        task.done && styles.checkboxChecked,
                      ]}>
                      {task.done && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                    <Text
                      style={[
                        styles.checkLabel,
                        task.done && styles.checkLabelDone,
                      ]}>
                      {task.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Subcard 3: Pausas Activas Pomodoro */}
            <View style={[styles.whiteCard, styles.bottomColCenter]}>
              <Text style={styles.subCardTitle}>Pausas Activas Pomodoro</Text>
              <View style={styles.pomoRing}>
                <Text style={styles.pomoTimeText}>{formatPomo(pomoSeconds)}</Text>
              </View>
              <Pressable
                onPress={() => setPomoRunning((r) => !r)}
                style={styles.pomoActionBtn}>
                <Text style={styles.pomoActionBtnText}>
                  {pomoRunning ? 'Pausar bloque' : 'Iniciar pausa / enfoque'}
                </Text>
              </Pressable>
            </View>

            {/* Subcard 4: Situaciones y Bienestar Estudiantil */}
            <View style={[styles.whiteCard, styles.bottomCol]}>
              <Text style={styles.subCardTitle}>Apoyo y Bienestar Estudiantil</Text>
              <Text style={styles.scheduleCaption}>
                Orientación ante situaciones académicas
              </Text>

              <View style={styles.eventsList}>
                <Pressable
                  onPress={() => router.push('/estudiantes')}
                  style={styles.eventItem}>
                  <View style={styles.eventBar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>
                      Sobrecarga académica y miedo a fracasar
                    </Text>
                    <Text style={styles.eventSub}>
                      Guías prácticas y manejo de tiempo
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/estudiantes')}
                  style={styles.eventItem}>
                  <View
                    style={[styles.eventBar, { backgroundColor: UITheme.primary }]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>
                      Presión familiar, economía y agotamiento
                    </Text>
                    <Text style={styles.eventSub}>
                      Rutas de Bienestar Universitario
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Modal: Enviar Mensaje Predeterminado por WhatsApp */}
      <Modal
        visible={waModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setWaModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTopRow}>
              <Text style={styles.modalTitle}>Enviar Mensaje de Apoyo por WhatsApp</Text>
              <Pressable onPress={() => setWaModalOpen(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </Pressable>
            </View>

            <Text style={styles.modalSubtitle}>
              Puedes ingresar el número de una persona de confianza o elegir directamente el contacto al abrir WhatsApp:
            </Text>

            <TextInput
              value={waPhone}
              onChangeText={setWaPhone}
              keyboardType="phone-pad"
              placeholder="Teléfono opcional (ej. 573001234567)"
              placeholderTextColor={UITheme.textLight}
              style={styles.modalInput}
            />

            <Pressable
              onPress={() =>
                openWhatsApp(
                  'Hola, últimamente he tenido días pesados y me gustaría hablar contigo un momento. ¿Tienes tiempo?',
                  waPhone
                )
              }
              style={styles.modalPresetBtn}>
              <Text style={styles.modalPresetTitle}>
                Mensaje para un amigo o familiar
              </Text>
              <Text style={styles.modalPresetText}>
                “Hola, últimamente he tenido días pesados y me gustaría hablar contigo un momento...”
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                openWhatsApp(
                  'Hola, me comunico desde VibeCheck y solicito orientación emocional.',
                  '573168750876'
                )
              }
              style={styles.modalPresetBtn}>
              <Text style={styles.modalPresetTitle}>
                Mensaje a Línea Oficial "Yo Te Escucho"
              </Text>
              <Text style={styles.modalPresetText}>
                “Hola, me comunico desde VibeCheck y solicito orientación emocional.”
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setWaModalOpen(false)}
              style={styles.modalCancelBtn}>
              <Text style={styles.modalCancelText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: UITheme.bg,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
  },
  dashboardContainer: {
    width: '100%',
    gap: 20,
  },
  topGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 18,
  },
  stackColumn: {
    flexDirection: 'column',
  },
  fullWidth: {
    width: '100%',
    flex: undefined,
  },
  colLeft: {
    flex: 1.1,
    gap: 18,
  },
  colCenter: {
    flex: 1,
  },
  colRight: {
    flex: 1.15,
  },
  whiteCard: {
    backgroundColor: UITheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UITheme.border,
    padding: 18,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeading: {
    color: UITheme.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  linkText: {
    color: UITheme.primary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  moodPromptTitle: {
    color: UITheme.text,
    fontSize: 14.5,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  moodTilesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: 4,
  },
  moodTileWrapper: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  moodSquare: {
    width: '100%',
    aspectRatio: 1,
    maxWidth: 62,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodFaceText: {
    fontSize: 24,
  },
  moodTileLabel: {
    color: UITheme.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  moodTileLabelActive: {
    color: UITheme.primary,
    fontWeight: '800',
  },
  feedbackBanner: {
    backgroundColor: UITheme.primarySoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  feedbackBannerText: {
    color: UITheme.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  noteRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  noteInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12.5,
    color: UITheme.text,
  },
  saveNoteBtn: {
    backgroundColor: UITheme.primary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveNoteBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  distressAlert: {
    backgroundColor: UITheme.warningSoft,
    borderRadius: 12,
    padding: 11,
    gap: 3,
  },
  distressAlertTitle: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '800',
  },
  distressAlertSub: {
    color: '#B45309',
    fontSize: 11.5,
    lineHeight: 16,
  },
  actionRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UITheme.border,
    backgroundColor: '#FFFFFF',
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSymbol: {
    fontSize: 16,
    fontWeight: '800',
  },
  actionRowTitle: {
    color: UITheme.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  actionRowSub: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    marginTop: 1,
  },
  chevron: {
    color: UITheme.textLight,
    fontSize: 20,
    fontWeight: '600',
  },
  vibebotCard: {
    flex: 1,
    minHeight: 340,
    backgroundColor: UITheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UITheme.border,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  vibebotHeader: {
    backgroundColor: UITheme.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vibebotHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botBadgeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  vibebotHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  vibebotHeaderSub: {
    color: '#E0E7FF',
    fontSize: 11,
  },
  expandChatBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  expandChatBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  miniChatBody: {
    flex: 1,
    padding: 16,
    gap: 10,
  },
  todayLabel: {
    textAlign: 'center',
    color: UITheme.textLight,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  miniMsgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  miniMsgRowUser: {
    justifyContent: 'flex-end',
  },
  miniBotDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: UITheme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBotDotText: {
    color: UITheme.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  miniBubble: {
    maxWidth: '82%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
  },
  miniBubbleBot: {
    backgroundColor: '#F1F5F9',
    borderBottomLeftRadius: 4,
  },
  miniBubbleUser: {
    backgroundColor: UITheme.primary,
    borderBottomRightRadius: 4,
  },
  miniBubbleText: {
    color: UITheme.text,
    fontSize: 12.5,
    lineHeight: 18,
  },
  miniChatComposer: {
    borderTopWidth: 1,
    borderTopColor: UITheme.border,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniChatInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 12.5,
    color: UITheme.text,
  },
  miniSendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: UITheme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniSendBtnText: {
    color: UITheme.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
  },
  searchSymbol: {
    color: UITheme.textLight,
    fontSize: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: UITheme.text,
    paddingVertical: 2,
  },
  filterSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  filterSelectText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  filterSelectArrow: {
    color: UITheme.textMuted,
    fontSize: 12,
  },
  filterDropdownList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingVertical: 4,
  },
  filterOptionItem: {
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterOptionText: {
    color: UITheme.text,
    fontSize: 12,
  },
  dirCompactList: {
    gap: 8,
  },
  dirCompactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UITheme.border,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  dirItemTitle: {
    color: UITheme.text,
    fontSize: 13,
    fontWeight: '700',
  },
  dirItemSub: {
    color: UITheme.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  dirMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dirMetaText: {
    color: UITheme.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  dirMetaDot: {
    color: UITheme.textLight,
    fontSize: 11,
  },
  dirCallLink: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: UITheme.primarySoft,
  },
  dirCallLinkText: {
    color: UITheme.primary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  studentSectionBlock: {
    gap: 12,
  },
  sectionTitleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionMainTitle: {
    color: UITheme.text,
    fontSize: 17,
    fontWeight: '800',
  },
  bottomGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
  },
  bottomCol: {
    flex: 1,
  },
  bottomColCenter: {
    flex: 0.85,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subCardTitle: {
    color: UITheme.text,
    fontSize: 14.5,
    fontWeight: '800',
  },
  tealWaButton: {
    backgroundColor: UITheme.teal,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tealWaBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tealWaBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  tealWaTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  tealWaSub: {
    color: '#CCFBF1',
    fontSize: 10.5,
    marginTop: 1,
  },
  verifiedFootnote: {
    color: UITheme.textLight,
    fontSize: 11,
    lineHeight: 15,
  },
  checkListWrap: {
    gap: 9,
    marginTop: 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: UITheme.primary,
    borderColor: UITheme.primary,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  checkLabel: {
    color: UITheme.text,
    fontSize: 12.5,
    flex: 1,
  },
  checkLabelDone: {
    color: UITheme.textLight,
    textDecorationLine: 'line-through',
  },
  pomoRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 7,
    borderColor: '#14B8A6',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  pomoTimeText: {
    color: UITheme.text,
    fontSize: 22,
    fontWeight: '800',
  },
  pomoActionBtn: {
    backgroundColor: UITheme.tealSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  pomoActionBtnText: {
    color: UITheme.teal,
    fontSize: 11.5,
    fontWeight: '700',
  },
  scheduleCaption: {
    color: UITheme.textMuted,
    fontSize: 11.5,
  },
  eventsList: {
    gap: 10,
    marginTop: 2,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
  },
  eventBar: {
    width: 4,
    height: 32,
    borderRadius: 2,
    backgroundColor: '#14B8A6',
  },
  eventTitle: {
    color: UITheme.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  eventSub: {
    color: UITheme.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    gap: 12,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    color: UITheme.text,
    fontSize: 15.5,
    fontWeight: '800',
  },
  modalClose: {
    color: UITheme.textMuted,
    fontSize: 16,
    fontWeight: '700',
  },
  modalSubtitle: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: UITheme.text,
  },
  modalPresetBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  modalPresetTitle: {
    color: UITheme.teal,
    fontSize: 12.5,
    fontWeight: '800',
  },
  modalPresetText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    fontStyle: 'italic',
  },
  modalCancelBtn: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
