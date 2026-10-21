import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UITheme } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

const CITIES = [
  'Villavicencio, Meta',
  'Bogotá, D.C.',
  'Medellín, Antioquia',
  'Cali, Valle',
  'Barranquilla, Atlántico',
];

export default function AuthScreen() {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 880;

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState(CITIES[0]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit() {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Por favor ingresa tu correo electrónico y contraseña.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(
            res.error.includes('Invalid login credentials')
              ? 'Credenciales incorrectas. Verifica tu correo y contraseña o crea una cuenta.'
              : res.error
          );
        }
      } else {
        const res = await signUp(email, password, fullName, city);
        if (res.error) {
          setErrorMsg(res.error);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={[styles.mainWrapper, !isWide && styles.stackColumn]}>
            {/* Left Info Panel */}
            <View style={[styles.brandPanel, !isWide && styles.brandPanelCompact]}>
              <View style={styles.brandRow}>
                <View style={styles.logoBadge}>
                  <View style={styles.logoInnerDot} />
                </View>
                <Text style={styles.brandName}>VibeCheck</Text>
              </View>

              <Text style={styles.heroTitle}>
                Tu espacio seguro de bienestar emocional y apoyo estudiantil
              </Text>
              <Text style={styles.heroSubtitle}>
                Registra cómo te sientes día a día, organiza tu carga académica, conversa con VibeBot y encuentra rutas verificadas de atención en tu ciudad.
              </Text>

              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>
                    Registro diario de estado de ánimo sincronizado con Supabase
                  </Text>
                </View>
                <View style={styles.featureItem}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>
                    Módulo estudiantil con temporizador Pomodoro y gestión de tareas
                  </Text>
                </View>
                <View style={styles.featureItem}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>
                    Directorio verificado por ciudad sin obligar a compartir GPS
                  </Text>
                </View>
              </View>
            </View>

            {/* Right Auth Form Card */}
            <View style={styles.authCard}>
              {/* Mode Switch Tabs */}
              <View style={styles.modeTabs}>
                <Pressable
                  onPress={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  style={[
                    styles.modeTabBtn,
                    mode === 'login' && styles.modeTabBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'login' && styles.modeTabTextActive,
                    ]}>
                    Iniciar Sesión
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  style={[
                    styles.modeTabBtn,
                    mode === 'register' && styles.modeTabBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'register' && styles.modeTabTextActive,
                    ]}>
                      Crear Cuenta
                  </Text>
                </Pressable>
              </View>

              <View style={styles.cardHeader}>
                <Text style={styles.formTitle}>
                  {mode === 'login'
                    ? 'Bienvenido de nuevo'
                    : 'Crea tu cuenta en VibeCheck'}
                </Text>
                <Text style={styles.formSubtitle}>
                  {mode === 'login'
                    ? 'Ingresa con tu cuenta de Supabase para sincronizar tu diario y tareas.'
                    : 'Regístrate para guardar tu progreso emocional y académico en la nube.'}
                </Text>
              </View>

              {mode === 'register' && (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Nombre completo</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Ej. Nicolás Cabezas"
                      placeholderTextColor={UITheme.textLight}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Ciudad (Ubicación manual)</Text>
                    <View style={styles.citiesWrap}>
                      {CITIES.map((c) => {
                        const active = city === c;
                        return (
                          <Pressable
                            key={c}
                            onPress={() => setCity(c)}
                            style={[
                              styles.cityChip,
                              active && styles.cityChipActive,
                            ]}>
                            <Text
                              style={[
                                styles.cityChipText,
                                active && styles.cityChipTextActive,
                              ]}>
                              {c}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Correo electrónico</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="correo@ejemplo.com"
                  placeholderTextColor={UITheme.textLight}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Contraseña</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={UITheme.textLight}
                  onSubmitEditing={handleSubmit}
                  style={styles.input}
                />
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              {infoMsg && (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>{infoMsg}</Text>
                </View>
              )}

              <Pressable
                disabled={submitting}
                onPress={handleSubmit}
                style={({ pressed }) => [
                  styles.submitBtn,
                  (submitting || pressed) && { opacity: 0.8 },
                ]}>
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? 'Conectando con Supabase...'
                    : mode === 'login'
                      ? 'Iniciar Sesión'
                      : 'Registrarme con Supabase'}
                </Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>o también puedes</Text>
                <View style={styles.dividerLine} />
              </View>

              <Pressable
                onPress={() => {
                  setMode('login');
                  setEmail('nicolas@vibecheck.com');
                  setPassword('123456');
                }}
                style={styles.guestBtn}>
                <Text style={styles.guestBtnText}>
                  Autocompletar cuenta de prueba (nicolas@vibecheck.com / 123456)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => continueAsGuest(fullName, city)}
                style={styles.guestBtn}>
                <Text style={styles.guestBtnText}>
                  Entrar directo en modo Invitado
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UITheme.bg,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1020,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 24,
  },
  stackColumn: {
    flexDirection: 'column',
  },
  brandPanel: {
    flex: 1,
    backgroundColor: UITheme.primary,
    borderRadius: 22,
    padding: 32,
    justifyContent: 'center',
    gap: 18,
  },
  brandPanelCompact: {
    padding: 22,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoInnerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#5EEAD4',
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    color: '#E0E7FF',
    fontSize: 14,
    lineHeight: 21,
  },
  featuresList: {
    gap: 11,
    marginTop: 6,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#5EEAD4',
  },
  featureText: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  authCard: {
    flex: 1,
    backgroundColor: UITheme.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: UITheme.border,
    padding: 28,
    gap: 14,
    justifyContent: 'center',
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  modeTabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeTabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  modeTabText: {
    color: UITheme.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  modeTabTextActive: {
    color: UITheme.primary,
    fontWeight: '800',
  },
  cardHeader: {
    gap: 4,
  },
  formTitle: {
    color: UITheme.text,
    fontSize: 20,
    fontWeight: '800',
  },
  formSubtitle: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: UITheme.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13.5,
    color: UITheme.text,
  },
  citiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cityChip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cityChipActive: {
    backgroundColor: UITheme.primarySoft,
    borderColor: UITheme.primary,
  },
  cityChipText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: UITheme.primary,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: UITheme.dangerSoft,
    borderRadius: 10,
    padding: 11,
  },
  errorText: {
    color: UITheme.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: UITheme.tealSoft,
    borderRadius: 10,
    padding: 11,
  },
  infoText: {
    color: UITheme.teal,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  submitBtn: {
    backgroundColor: UITheme.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: UITheme.border,
  },
  dividerText: {
    color: UITheme.textLight,
    fontSize: 11.5,
  },
  guestBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  guestBtnText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
