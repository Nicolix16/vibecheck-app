import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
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

type StudentSituation = {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  validation: string;
  tips: string[];
  resourceHint: string;
};

type TaskItem = {
  id: string;
  title: string;
  course: string;
  priority: 'Alta' | 'Media' | 'Baja';
  done: boolean;
  microSteps: string[];
  expanded: boolean;
};

const STUDENT_SITUATIONS: StudentSituation[] = [
  {
    id: 'sobrecarga',
    emoji: '📚',
    title: 'Sobrecarga académica',
    subtitle: 'Cuando sientes que tienes más entregas que horas en el día',
    validation:
      'Es completamente normal sentirte bloqueado cuando todo parece urgente al mismo tiempo.',
    tips: [
      'Aplica la regla de "Una sola cosa": elige la entrega más cercana y trabaja solo 25 minutos en su primer borrador.',
      'No busques perfección desde el minuto uno; un borrador incompleto es mejor que una página en blanco.',
      'Habla con tus docentes a tiempo si necesitas aclarar alcances o pedir una prórroga justificada.',
    ],
    resourceHint: 'Apóyate en tutorías académicas o monitores de tu facultad.',
  },
  {
    id: 'fracaso',
    emoji: '🎯',
    title: 'Miedo a fracasar',
    subtitle: 'Ansiedad por las notas, parciales o temor a decepcionar',
    validation:
      'Una calificación mide el resultado de una prueba puntual, nunca tu valor como persona ni tu futuro profesional.',
    tips: [
      'Cambia la pregunta "¿Y si repruebo?" por "¿Qué es lo que sí está bajo mi control estudiar hoy?".',
      'Reconoce el síndrome del impostor: estar aprendiendo significa equivocarse en el proceso.',
      'Celebra los avances pequeños, no únicamente las notas finales.',
    ],
    resourceHint: 'Los talleres de manejo de ansiedad ante exámenes en Bienestar Universitario son gratuitos.',
  },
  {
    id: 'familia',
    emoji: '🏠',
    title: 'Presión familiar',
    subtitle: 'Expectativas altas en casa, comparaciones o falta de comprensión',
    validation:
      'Llevar el peso de las expectativas familiares mientras construyes tu propio camino agota emocionalmente.',
    tips: [
      'Expresa cómo te sientes usando frases en primera persona: "Me siento muy presionado con los tiempos de la carrera".',
      'Establece horarios y espacios de estudio claros si convives con tu familia.',
      'Recuerda que tu salud mental va primero que cumplir metas ajenas.',
    ],
    resourceHint: 'En consejería estudiantil pueden ayudarte a preparar conversaciones difíciles con tu familia.',
  },
  {
    id: 'economia',
    emoji: '💰',
    title: 'Dificultades económicas',
    subtitle: 'Preocupación por matrícula, transporte, sostenimiento o trabajar y estudiar',
    validation:
      'Estudiar mientras te preocupa el dinero o trabajas requiere el doble de energía. No estás solo en esto.',
    tips: [
      'Consulta en Bienestar Universitario los programas de auxilio alimentario, becas de transporte y monitorías remuneradas.',
      'Revisa convenios de financiación, fondos públicos (Jóvenes en Acción / Renta Joven) o descuentos por votación.',
      'Informa a tu director de programa si tu horario laboral choca con actividades académicas.',
    ],
    resourceHint: 'Acércate a la oficina de Trabajo Social o Apoyo Socioeconómico de tu institución.',
  },
  {
    id: 'agotamiento',
    emoji: '🔋',
    title: 'Agotamiento (Burnout)',
    subtitle: 'Cansancio extremo, apatía, insomnio o sensación de no dar más',
    validation:
      'El agotamiento no se quita "echándole más ganas"; tu cuerpo y tu mente te están pidiendo una pausa real.',
    tips: [
      'Programa descansos sin pantallas y sin culpa: descansar también es parte de rendir.',
      'Cuida lo básico primero: hidratarte, comer a horas y dormir al menos un bloque reparador.',
      'Si el agotamiento dura más de dos semanas, pide una cita prioritaria en psicología.',
    ],
    resourceHint: 'Usa el Directorio de esta app para contactar líneas de escucha o Bienestar Universitario.',
  },
];

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 't1',
    title: 'Avanzar introducción del proyecto final',
    course: 'Ingeniería / Proyecto',
    priority: 'Alta',
    done: false,
    microSteps: [
      '1. Abrir el documento y escribir 3 ideas clave',
      '2. Redactar dos párrafos sin corregir aún',
      '3. Revisar formato y guardar',
    ],
    expanded: true,
  },
  {
    id: 't2',
    title: 'Repasar ejercicios para el parcial',
    course: 'Cálculo / Materias base',
    priority: 'Media',
    done: false,
    microSteps: [
      '1. Reunir apuntes de clase',
      '2. Resolver 2 ejercicios tipo',
      '3. Anotar dudas para preguntar en clase',
    ],
    expanded: false,
  },
];

const TIMER_MODES = [
  { id: 'pomodoro', label: '🍅 Enfoque (25m)', seconds: 25 * 60, tip: 'Elige una sola tarea y silencia notificaciones.' },
  { id: 'short', label: '☕ Pausa corta (5m)', seconds: 5 * 60, tip: 'Levántate de la silla, toma agua y estira los hombros.' },
  { id: 'long', label: '🌿 Pausa larga (15m)', seconds: 15 * 60, tip: 'Aléjate de las pantallas, camina un poco o escucha música.' },
  { id: 'breathe', label: '🌬️ Calma rápida (1m)', seconds: 60, tip: 'Inhala 4 seg, sostén 4 seg y exhala lento por 4 seg.' },
];

export default function EstudiantesScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [selectedSituationId, setSelectedSituationId] = useState<string>('sobrecarga');

  // Task organizer state
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCourse, setNewTaskCourse] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'Alta' | 'Media' | 'Baja'>('Alta');

  // Pause & Pomodoro Timer state
  const [activeTimerMode, setActiveTimerMode] = useState(TIMER_MODES[0]);
  const [secondsLeft, setSecondsLeft] = useState(TIMER_MODES[0].seconds);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const colors = {
    background: theme.background,
    card: theme.backgroundElement,
    border: theme.backgroundSelected,
    text: theme.text,
    secondary: theme.textSecondary,
    accent: '#EF7352',
    accentSoft: '#FFF0E9',
    blue: '#3B76F6',
    blueSoft: '#EBF2FF',
    green: '#2E9E6B',
    greenSoft: '#E6F7EF',
  };

  const activeSituation =
    STUDENT_SITUATIONS.find((s) => s.id === selectedSituationId) ?? STUDENT_SITUATIONS[0];

  function selectTimerMode(mode: (typeof TIMER_MODES)[number]) {
    setIsRunning(false);
    setActiveTimerMode(mode);
    setSecondsLeft(mode.seconds);
  }

  function formatTime(totalSeconds: number) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function handleAddTask() {
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    const item: TaskItem = {
      id: `task-${Date.now()}`,
      title: trimmed,
      course: newTaskCourse.trim() || 'General',
      priority: newTaskPriority,
      done: false,
      microSteps: [
        '1. Definir qué necesito para empezar (5 min)',
        '2. Avanzar la primera mitad en un bloque de enfoque',
        '3. Revisar detalles y dar por terminado',
      ],
      expanded: true,
    };
    setTasks((prev) => [item, ...prev]);
    setNewTaskTitle('');
    setNewTaskCourse('');
  }

  function toggleTaskDone(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function toggleTaskExpanded(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, expanded: !t.expanded } : t))
    );
  }

  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.eyebrow, { color: colors.accent }]}>
                BIENESTAR Y VIDA ACADÉMICA
              </Text>
              <Text style={[styles.pageTitle, { color: colors.text }]}>
                Módulo Estudiantil 🎓
              </Text>
              <Text style={[styles.pageSubtitle, { color: colors.secondary }]}>
                Herramientas para la universidad, manejo de pausas y orientación emocional.
              </Text>
            </View>
          </View>

          {/* Section 1: Situaciones que afectan a los estudiantes */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              1. ¿Qué situación estás viviendo hoy?
            </Text>
            <Text style={[styles.sectionDesc, { color: colors.secondary }]}>
              Selecciona el tema que más resuene contigo para ver estrategias prácticas y apoyo:
            </Text>

            <View style={styles.situationChips}>
              {STUDENT_SITUATIONS.map((sit) => {
                const selected = sit.id === selectedSituationId;
                return (
                  <Pressable
                    key={sit.id}
                    onPress={() => setSelectedSituationId(sit.id)}
                    style={[
                      styles.situationChip,
                      {
                        backgroundColor: selected ? colors.accent : colors.background,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text style={styles.situationChipEmoji}>{sit.emoji}</Text>
                    <Text
                      style={[
                        styles.situationChipLabel,
                        { color: selected ? '#FFFFFF' : colors.text },
                      ]}>
                      {sit.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Active Situation Detail Box */}
            <View
              style={[
                styles.situationDetailBox,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}>
              <View style={styles.situationDetailHeader}>
                <Text style={styles.situationBigEmoji}>{activeSituation.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.situationDetailTitle, { color: colors.text }]}>
                    {activeSituation.title}
                  </Text>
                  <Text style={[styles.situationDetailSub, { color: colors.secondary }]}>
                    {activeSituation.subtitle}
                  </Text>
                </View>
              </View>

              <View style={[styles.validationBox, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.validationText, { color: '#9C3B16' }]}>
                  💬 {activeSituation.validation}
                </Text>
              </View>

              <Text style={[styles.subHeading, { color: colors.text }]}>
                Pasos prácticos recomendados:
              </Text>
              <View style={styles.tipsList}>
                {activeSituation.tips.map((tip, i) => (
                  <View key={i} style={styles.tipRow}>
                    <Text style={[styles.tipBullet, { color: colors.accent }]}>•</Text>
                    <Text style={[styles.tipText, { color: colors.text }]}>{tip}</Text>
                  </View>
                ))}
              </View>

              <View style={[styles.resourceBox, { backgroundColor: colors.blueSoft }]}>
                <Text style={[styles.resourceText, { color: '#1E40AF' }]}>
                  🧭 Orientación: {activeSituation.resourceHint}
                </Text>
              </View>
            </View>
          </View>

          {/* Section 2: Gestionar Pausas (Pomodoro & Descanso) */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.headerRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                2. Gestor de Pausas y Enfoque
              </Text>
              <Text style={[styles.badgeText, { color: colors.accent }]}>Sin agotarte</Text>
            </View>
            <Text style={[styles.sectionDesc, { color: colors.secondary }]}>
              Alterna bloques cortos de concentración con pausas conscientes para proteger tu mente.
            </Text>

            <View style={styles.timerModesRow}>
              {TIMER_MODES.map((m) => {
                const active = m.id === activeTimerMode.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => selectTimerMode(m)}
                    style={[
                      styles.timerModeChip,
                      {
                        backgroundColor: active ? colors.accentSoft : colors.background,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.timerModeText,
                        { color: active ? '#B84A29' : colors.text },
                      ]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.timerDisplayCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}>
              <Text style={[styles.timerDigits, { color: colors.text }]}>
                {formatTime(secondsLeft)}
              </Text>
              <Text style={[styles.timerTip, { color: colors.secondary }]}>
                {activeTimerMode.tip}
              </Text>

              <View style={styles.timerControls}>
                <Pressable
                  onPress={() => setIsRunning((r) => !r)}
                  style={[
                    styles.timerPrimaryBtn,
                    { backgroundColor: isRunning ? '#D97706' : colors.accent },
                  ]}>
                  <Text style={styles.timerPrimaryBtnText}>
                    {isRunning ? '⏸ Pausar' : '▶ Iniciar bloque'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setIsRunning(false);
                    setSecondsLeft(activeTimerMode.seconds);
                  }}
                  style={[
                    styles.timerSecondaryBtn,
                    { borderColor: colors.border, backgroundColor: colors.card },
                  ]}>
                  <Text style={[styles.timerSecondaryBtnText, { color: colors.text }]}>
                    ↺ Reiniciar
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Section 3: Organizador de Tareas en Micro-pasos */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.headerRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                3. Organizador de Tareas
              </Text>
              <Text style={[styles.badgeText, { color: colors.green }]}>
                {completedCount}/{tasks.length} listas
              </Text>
            </View>
            <Text style={[styles.sectionDesc, { color: colors.secondary }]}>
              Divide tus entregas grandes en micro-pasos pequeños para quitarles el peso encima.
            </Text>

            <View style={styles.addTaskBox}>
              <TextInput
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                placeholder="¿Qué entrega o tarea tienes pendiente?"
                placeholderTextColor={colors.secondary}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
              <View style={styles.taskMetaRow}>
                <TextInput
                  value={newTaskCourse}
                  onChangeText={setNewTaskCourse}
                  placeholder="Materia (opcional)"
                  placeholderTextColor={colors.secondary}
                  style={[
                    styles.courseInput,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <View style={styles.prioritySelector}>
                  {(['Alta', 'Media', 'Baja'] as const).map((p) => {
                    const active = newTaskPriority === p;
                    return (
                      <Pressable
                        key={p}
                        onPress={() => setNewTaskPriority(p)}
                        style={[
                          styles.priorityChip,
                          {
                            backgroundColor: active ? colors.accent : colors.background,
                            borderColor: active ? colors.accent : colors.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.priorityChipText,
                            { color: active ? '#FFFFFF' : colors.text },
                          ]}>
                          {p}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                onPress={handleAddTask}
                disabled={!newTaskTitle.trim()}
                style={({ pressed }) => [
                  styles.addBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: !newTaskTitle.trim() ? 0.45 : pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={styles.addBtnText}>+ Agregar y dividir en micro-pasos</Text>
              </Pressable>
            </View>

            <View style={styles.taskList}>
              {tasks.map((task) => (
                <View
                  key={task.id}
                  style={[
                    styles.taskCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      opacity: task.done ? 0.65 : 1,
                    },
                  ]}>
                  <View style={styles.taskTopRow}>
                    <Pressable
                      onPress={() => toggleTaskDone(task.id)}
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor: task.done ? colors.green : 'transparent',
                          borderColor: task.done ? colors.green : colors.secondary,
                        },
                      ]}>
                      {task.done && <Text style={styles.checkmark}>✓</Text>}
                    </Pressable>

                    <Pressable
                      style={{ flex: 1 }}
                      onPress={() => toggleTaskExpanded(task.id)}>
                      <Text
                        style={[
                          styles.taskTitle,
                          {
                            color: colors.text,
                            textDecorationLine: task.done ? 'line-through' : 'none',
                          },
                        ]}>
                        {task.title}
                      </Text>
                      <Text style={[styles.taskMeta, { color: colors.secondary }]}>
                        {task.course} • Prioridad {task.priority}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => toggleTaskExpanded(task.id)}
                      style={styles.expandBtn}>
                      <Text style={[styles.expandBtnText, { color: colors.accent }]}>
                        {task.expanded ? 'Ocultar pasos ▲' : 'Micro-pasos ▼'}
                      </Text>
                    </Pressable>
                  </View>

                  {task.expanded && (
                    <View style={[styles.microStepsBox, { backgroundColor: colors.card }]}>
                      <Text style={[styles.microStepsTitle, { color: colors.secondary }]}>
                        PASO A PASO SUGERIDO PARA NO ABRUMARTE:
                      </Text>
                      {task.microSteps.map((step, idx) => (
                        <Text key={idx} style={[styles.microStepItem, { color: colors.text }]}>
                          {step}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Section 4: Orientación Psicológica y Apoyo Estudiantil */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              4. Orientación Psicológica y Apoyo Estudiantil
            </Text>
            <Text style={[styles.sectionDesc, { color: colors.secondary }]}>
              Todas las universidades e instituciones cuentan con rutas de acompañamiento gratuito y
              confidencial:
            </Text>

            <View style={styles.supportGrid}>
              <View
                style={[
                  styles.supportItem,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}>
                <Text style={styles.supportEmoji}>🧠</Text>
                <Text style={[styles.supportItemTitle, { color: colors.text }]}>
                  Psicología en Bienestar Universitario
                </Text>
                <Text style={[styles.supportItemDesc, { color: colors.secondary }]}>
                  Solicita escucha activa, primeros auxilios psicológicos o acompañamiento por estrés
                  académico sin costo.
                </Text>
              </View>

              <View
                style={[
                  styles.supportItem,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}>
                <Text style={styles.supportEmoji}>🤝</Text>
                <Text style={[styles.supportItemTitle, { color: colors.text }]}>
                  Consejería y Tutorías Pares
                </Text>
                <Text style={[styles.supportItemDesc, { color: colors.secondary }]}>
                  Estudiantes de semestres avanzados y orientadores que te ayudan a organizar tu
                  semestre y métodos de estudio.
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push('/explore')}
              style={[styles.directoryBtn, { backgroundColor: colors.accent }]}>
              <Text style={styles.directoryBtnText}>
                📍 Ver Directorio de Ayuda Verificada en mi Ciudad
              </Text>
            </Pressable>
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
    paddingTop: 12,
    gap: 16,
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  situationChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  situationChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  situationChipEmoji: {
    fontSize: 16,
  },
  situationChipLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  situationDetailBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 10,
    marginTop: 4,
  },
  situationDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  situationBigEmoji: {
    fontSize: 30,
  },
  situationDetailTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  situationDetailSub: {
    fontSize: 12,
    marginTop: 2,
  },
  validationBox: {
    borderRadius: 12,
    padding: 11,
  },
  validationText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  tipsList: {
    gap: 6,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  tipBullet: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  resourceBox: {
    borderRadius: 12,
    padding: 11,
    marginTop: 2,
  },
  resourceText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  timerModesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  timerModeChip: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  timerModeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  timerDisplayCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  timerDigits: {
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timerTip: {
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 320,
  },
  timerControls: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  timerPrimaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  timerPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  timerSecondaryBtn: {
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 12,
  },
  timerSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  addTaskBox: {
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  taskMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  courseInput: {
    flex: 1,
    minWidth: 140,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  prioritySelector: {
    flexDirection: 'row',
    gap: 6,
  },
  priorityChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  priorityChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  addBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  taskList: {
    gap: 10,
    marginTop: 4,
  },
  taskCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 10,
  },
  taskTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  taskTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  taskMeta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  expandBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  expandBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  microStepsBox: {
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  microStepsTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  microStepItem: {
    fontSize: 12,
    lineHeight: 17,
  },
  supportGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  supportItem: {
    flex: 1,
    minWidth: 180,
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    gap: 5,
  },
  supportEmoji: {
    fontSize: 24,
  },
  supportItemTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  supportItemDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  directoryBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  directoryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
