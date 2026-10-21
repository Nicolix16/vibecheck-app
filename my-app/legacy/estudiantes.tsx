import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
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

type Task = {
  id: string | number;
  text: string;
  done: boolean;
};

type StudentSituation = {
  id: string;
  title: string;
  subtitle: string;
  guidance: string;
  steps: string[];
  supportRoute: string;
};

const SITUATIONS: StudentSituation[] = [
  {
    id: 'sobrecarga',
    title: 'Sobrecarga académica',
    subtitle: 'Acumulación de entregas, talleres y exámenes',
    guidance:
      'Cuando todo parece urgente al mismo tiempo, intentar abarcar todo genera bloqueo. Prioriza una sola entrega y divídela en bloques cortos.',
    steps: [
      'Anota todas las entregas pendientes en la lista de Gestión de Tareas.',
      'Elige únicamente la entrega más próxima y dedica un bloque de 25 minutos.',
      'Comunica con anticipación a tus docentes si necesitas orientación sobre una entrega.',
    ],
    supportRoute: 'Tutorías académicas y consejería estudiantil de tu facultad.',
  },
  {
    id: 'fracaso',
    title: 'Miedo a fracasar',
    subtitle: 'Ansiedad ante calificaciones o temor a equivocarse',
    guidance:
      'Una calificación refleja el resultado de una prueba puntual, no tu capacidad ni tu valor personal. Equivocarse hace parte de aprender.',
    steps: [
      'Enfócate en los temas que puedes repasar hoy en lugar de anticipar escenarios negativos.',
      'Divide el estudio por temas concretos y haz pausas activas entre cada bloque.',
      'Busca grupos de estudio o monitorías para resolver dudas puntuales.',
    ],
    supportRoute: 'Talleres de manejo de ansiedad ante exámenes en Bienestar Universitario.',
  },
  {
    id: 'familia',
    title: 'Presión familiar',
    subtitle: 'Altas expectativas en el hogar o falta de comprensión',
    guidance:
      'Sostener expectativas familiares mientras estudias puede resultar agotador. Expresar tus límites con claridad ayuda a reducir la tensión.',
    steps: [
      'Comunica tus horarios de estudio y periodos de exámenes en casa.',
      'Habla en primera persona sobre cómo te sientes sin entrar en discusiones.',
      'Apóyate en orientación psicológica para construir herramientas de comunicación.',
    ],
    supportRoute: 'Psicología de Bienestar Universitario y Centros de Escucha.',
  },
  {
    id: 'economia',
    title: 'Dificultades económicas',
    subtitle: 'Preocupación por matrícula, transporte, sostenimiento o trabajo',
    guidance:
      'Estudiar mientras trabajas o enfrentas dificultades económicas demanda el doble de energía. Las instituciones cuentan con programas de apoyo.',
    steps: [
      'Consulta convocatorias de auxilio alimentario, transporte y becas internas.',
      'Postúlate a monitorías académicas o administrativas remuneradas.',
      'Acércate a Trabajo Social en Bienestar Universitario para conocer convenios vigentes.',
    ],
    supportRoute: 'Oficina de Apoyo Socioeconómico / Bienestar Estudiantil.',
  },
  {
    id: 'agotamiento',
    title: 'Agotamiento (Burnout)',
    subtitle: 'Cansancio constante, falta de concentración o desmotivación',
    guidance:
      'El agotamiento mental y físico no se resuelve forzándote más. Descansar a tiempo es indispensable para recuperar claridad.',
    steps: [
      'Respeta las pausas de 5 y 15 minutos entre sesiones de estudio.',
      'Prioriza tus horas de sueño y desconexión de pantallas por la noche.',
      'Si el agotamiento persiste por varios días, solicita acompañamiento psicológico.',
    ],
    supportRoute: 'Línea "Yo Te Escucho" y Psicología en Bienestar Universitario.',
  },
];

export default function EstudiantesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const isWide = width >= 920;

  const [selectedSituationId, setSelectedSituationId] = useState('sobrecarga');

  // Task manager state
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, text: 'Adelantar lectura del taller', done: true },
    { id: 2, text: 'Organizar apuntes de la semana', done: false },
    { id: 3, text: 'Hacer pausa activa de 10 minutos', done: false },
    { id: 4, text: 'Registrar avance del proyecto', done: false },
  ]);
  const [newTaskText, setNewTaskText] = useState('');

  // Pomodoro state
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [modeName, setModeName] = useState('Enfoque (25 min)');

  useEffect(() => {
    async function fetchTasks() {
      if (!isSupabaseConfigured || !supabase) return;
      const { data } = await supabase
        .from('student_tasks')
        .select('id, title, done')
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        setTasks(
          data.map((r) => ({
            id: r.id,
            text: r.title,
            done: Boolean(r.done),
          }))
        );
      }
    }
    fetchTasks();
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  function selectMode(mins: number, label: string) {
    setIsRunning(false);
    setTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
    setModeName(label);
  }

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function addTask() {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const tempId = Date.now();
    setTasks((prev) => [{ id: tempId, text: trimmed, done: false }, ...prev]);
    setNewTaskText('');

    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('student_tasks')
        .insert({
          user_id: user?.id ?? null,
          title: trimmed,
          done: false,
        })
        .select('id, title, done')
        .single();

      if (data) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === tempId ? { id: data.id, text: data.title, done: Boolean(data.done) } : t
          )
        );
      }
    }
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

  async function removeTask(id: string | number) {
    setTasks((prev) => prev.filter((t) => t.id !== id));

    if (isSupabaseConfigured && supabase && typeof id === 'string') {
      await supabase.from('student_tasks').delete().eq('id', id);
    }
  }

  const activeSituation =
    SITUATIONS.find((s) => s.id === selectedSituationId) ?? SITUATIONS[0];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        {/* Top Row: Gestión de Tareas + Pausas Activas Pomodoro */}
        <View style={[styles.topRow, !isWide && styles.stackCol]}>
          {/* Card 1: Gestión de Tareas */}
          <View style={[styles.whiteCard, { flex: 1.2 }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Gestión de Tareas</Text>
              <Text style={styles.mutedCounter}>
                {tasks.filter((t) => !t.done).length} pendientes
              </Text>
            </View>

            <View style={styles.addRow}>
              <TextInput
                value={newTaskText}
                onChangeText={setNewTaskText}
                onSubmitEditing={addTask}
                placeholder="Agregar nueva tarea o entrega..."
                placeholderTextColor={UITheme.textLight}
                style={styles.input}
              />
              <Pressable onPress={addTask} style={styles.addBtn}>
                <Text style={styles.addBtnText}>Agregar</Text>
              </Pressable>
            </View>

            <View style={styles.tasksList}>
              {tasks.map((task) => (
                <View key={task.id} style={styles.taskRow}>
                  <Pressable
                    onPress={() => toggleTask(task.id)}
                    style={styles.taskCheckGroup}>
                    <View
                      style={[
                        styles.checkbox,
                        task.done && styles.checkboxChecked,
                      ]}>
                      {task.done && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                    <Text
                      style={[
                        styles.taskLabel,
                        task.done && styles.taskLabelDone,
                      ]}>
                      {task.text}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => removeTask(task.id)}
                    style={styles.deleteBtn}>
                    <Text style={styles.deleteBtnText}>Quitar</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          {/* Card 2: Pausas Activas Pomodoro */}
          <View style={[styles.whiteCard, { flex: 1, alignItems: 'center' }]}>
            <Text style={styles.cardTitle}>Pausas Activas Pomodoro</Text>
            <Text style={styles.modeCaption}>{modeName}</Text>

            <View style={styles.pomoCircle}>
              <Text style={styles.pomoDigits}>{formatTime(secondsLeft)}</Text>
            </View>

            <View style={styles.pomoControls}>
              <Pressable
                onPress={() => setIsRunning((r) => !r)}
                style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>
                  {isRunning ? 'Pausar' : 'Iniciar'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setIsRunning(false);
                  setSecondsLeft(totalSeconds);
                }}
                style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Reiniciar</Text>
              </Pressable>
            </View>

            <View style={styles.modeButtonsRow}>
              <Pressable
                onPress={() => selectMode(25, 'Enfoque (25 min)')}
                style={[
                  styles.modeChip,
                  totalSeconds === 25 * 60 && styles.modeChipActive,
                ]}>
                <Text
                  style={[
                    styles.modeChipText,
                    totalSeconds === 25 * 60 && styles.modeChipTextActive,
                  ]}>
                  25m Estudio
                </Text>
              </Pressable>
              <Pressable
                onPress={() => selectMode(5, 'Pausa corta (5 min)')}
                style={[
                  styles.modeChip,
                  totalSeconds === 5 * 60 && styles.modeChipActive,
                ]}>
                <Text
                  style={[
                    styles.modeChipText,
                    totalSeconds === 5 * 60 && styles.modeChipTextActive,
                  ]}>
                  5m Pausa
                </Text>
              </Pressable>
              <Pressable
                onPress={() => selectMode(15, 'Pausa larga (15 min)')}
                style={[
                  styles.modeChip,
                  totalSeconds === 15 * 60 && styles.modeChipActive,
                ]}>
                <Text
                  style={[
                    styles.modeChipText,
                    totalSeconds === 15 * 60 && styles.modeChipTextActive,
                  ]}>
                  15m Descanso
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Bottom Section: Situaciones que afectan a los estudiantes */}
        <View style={styles.whiteCard}>
          <Text style={styles.cardTitle}>
            Situaciones Académicas y Orientación Estudiantil
          </Text>
          <Text style={styles.sectionSub}>
            Selecciona una situación para ver recomendaciones prácticas y rutas de apoyo institucional:
          </Text>

          <View style={styles.situationTabs}>
            {SITUATIONS.map((sit) => {
              const active = sit.id === selectedSituationId;
              return (
                <Pressable
                  key={sit.id}
                  onPress={() => setSelectedSituationId(sit.id)}
                  style={[
                    styles.situationTabBtn,
                    active && styles.situationTabBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.situationTabText,
                      active && styles.situationTabTextActive,
                    ]}>
                    {sit.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.situationDetailCard}>
            <Text style={styles.detailTitle}>{activeSituation.title}</Text>
            <Text style={styles.detailSubtitle}>{activeSituation.subtitle}</Text>
            <Text style={styles.detailGuidance}>{activeSituation.guidance}</Text>

            <Text style={styles.stepsHeading}>Acciones recomendadas:</Text>
            <View style={styles.stepsList}>
              {activeSituation.steps.map((step, index) => (
                <View key={index} style={styles.stepItem}>
                  <View style={styles.stepDot} />
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>

            <View style={styles.routeBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.routeLabel}>Ruta de apoyo sugerida:</Text>
                <Text style={styles.routeValue}>{activeSituation.supportRoute}</Text>
              </View>
              <Pressable
                onPress={() => router.push('/explore')}
                style={styles.routeBtn}>
                <Text style={styles.routeBtnText}>Ver Directorio</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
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
  container: {
    width: '100%',
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    gap: 18,
  },
  stackCol: {
    flexDirection: 'column',
  },
  whiteCard: {
    backgroundColor: UITheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UITheme.border,
    padding: 20,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: UITheme.text,
    fontSize: 17,
    fontWeight: '800',
  },
  mutedCounter: {
    color: UITheme.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 9,
    fontSize: 13,
    color: UITheme.text,
  },
  addBtn: {
    backgroundColor: UITheme.primary,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  tasksList: {
    gap: 10,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  taskCheckGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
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
  taskLabel: {
    color: UITheme.text,
    fontSize: 13,
    flex: 1,
  },
  taskLabelDone: {
    color: UITheme.textLight,
    textDecorationLine: 'line-through',
  },
  deleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteBtnText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  modeCaption: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    marginTop: -6,
  },
  pomoCircle: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 8,
    borderColor: '#14B8A6',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  pomoDigits: {
    color: UITheme.text,
    fontSize: 28,
    fontWeight: '800',
  },
  pomoControls: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    backgroundColor: UITheme.teal,
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  secondaryBtnText: {
    color: UITheme.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  modeButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  modeChip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modeChipActive: {
    backgroundColor: UITheme.tealSoft,
    borderColor: UITheme.teal,
  },
  modeChipText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  modeChipTextActive: {
    color: UITheme.teal,
    fontWeight: '700',
  },
  sectionSub: {
    color: UITheme.textMuted,
    fontSize: 13,
    marginTop: -6,
  },
  situationTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  situationTabBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  situationTabBtnActive: {
    backgroundColor: UITheme.primary,
    borderColor: UITheme.primary,
  },
  situationTabText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  situationTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  situationDetailCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 14,
    padding: 18,
    gap: 10,
  },
  detailTitle: {
    color: UITheme.text,
    fontSize: 16,
    fontWeight: '800',
  },
  detailSubtitle: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    marginTop: -4,
  },
  detailGuidance: {
    color: UITheme.text,
    fontSize: 13,
    lineHeight: 20,
  },
  stepsHeading: {
    color: UITheme.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  stepsList: {
    gap: 7,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: UITheme.primary,
  },
  stepText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    flex: 1,
    lineHeight: 18,
  },
  routeBox: {
    marginTop: 6,
    backgroundColor: UITheme.primarySoft,
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  routeLabel: {
    color: UITheme.primaryDark,
    fontSize: 11.5,
    fontWeight: '700',
  },
  routeValue: {
    color: UITheme.text,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  routeBtn: {
    backgroundColor: UITheme.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  routeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
