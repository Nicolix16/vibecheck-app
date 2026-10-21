import { useState } from 'react';
import {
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

type ServiceCategory =
  | 'Todos'
  | 'Líneas telefónicas'
  | 'Centros de escucha'
  | 'Servicios públicos'
  | 'Urgencias';

type VerifiedService = {
  id: string;
  name: string;
  city: string;
  category: Exclude<ServiceCategory, 'Todos'>;
  schedule: string;
  description: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  verifiedBy: string;
};

const CITIES = [
  'Villavicencio',
  'Bogotá',
  'Medellín',
  'Cali',
  'Barranquilla',
  'Nacional',
];

const CATEGORIES: ServiceCategory[] = [
  'Todos',
  'Líneas telefónicas',
  'Centros de escucha',
  'Servicios públicos',
  'Urgencias',
];

const VERIFIED_SERVICES: VerifiedService[] = [
  // Villavicencio
  {
    id: 'v1',
    name: 'Programa “Yo Te Escucho” - Secretaría de Salud',
    city: 'Villavicencio',
    category: 'Centros de escucha',
    schedule: '24 horas / 7 días',
    description:
      'Orientación psicológica gratuita, centros de escucha comunitarios y acompañamiento emocional en Villavicencio.',
    phone: '3102485433',
    whatsapp: '573102485433',
    verifiedBy: 'Alcaldía de Villavicencio - Secretaría de Salud',
  },
  {
    id: 'v2',
    name: 'Línea Amiga de Salud Mental del Meta',
    city: 'Villavicencio',
    category: 'Líneas telefónicas',
    schedule: '24 horas / 7 días',
    description:
      'Atención en crisis emocional, escucha activa y canalización a servicios de salud mental en el departamento del Meta.',
    phone: '3125751135',
    whatsapp: '573125751135',
    verifiedBy: 'Secretaría de Salud del Meta',
  },
  {
    id: 'v3',
    name: 'ESE Municipal de Villavicencio / Red Pública',
    city: 'Villavicencio',
    category: 'Servicios públicos',
    schedule: 'Atención continua en centros de salud',
    description:
      'Consulta prioritaria y activación de ruta de salud mental en centros de salud públicos del municipio.',
    address: 'Centros de Salud Recreo, Morichal, Esperanza y Porfía',
    phone: '6086817900',
    verifiedBy: 'ESE Municipal Villavicencio',
  },
  {
    id: 'v4',
    name: 'Hospital Departamental de Villavicencio - Urgencias',
    city: 'Villavicencio',
    category: 'Urgencias',
    schedule: '24 horas / 7 días',
    description:
      'Atención inmediata de urgencias médicas y psiquiátricas ante situaciones de riesgo vital.',
    address: 'Calle 37A # 28-53, Barzal Alto, Villavicencio',
    phone: '123',
    verifiedBy: 'Red de Urgencias Meta',
  },

  // Bogotá
  {
    id: 'b1',
    name: 'Línea 106 “El poder de ser escuchado”',
    city: 'Bogotá',
    category: 'Líneas telefónicas',
    schedule: '24 horas / 7 días',
    description:
      'Espacio confidencial de escucha y apoyo psicológico para jóvenes, estudiantes y ciudadanía en general.',
    phone: '106',
    whatsapp: '573007548933',
    verifiedBy: 'Secretaría Distrital de Salud de Bogotá',
  },
  {
    id: 'b2',
    name: 'Línea Calma (01 8000 423 614) y Centros de Escucha',
    city: 'Bogotá',
    category: 'Centros de escucha',
    schedule: 'Lunes a Domingo',
    description:
      'Espacio de escucha emocional, manejo de crisis afectivas y desahogo sin juicios.',
    phone: '018000423614',
    verifiedBy: 'Alcaldía Mayor de Bogotá',
  },
  {
    id: 'b3',
    name: 'Subredes Integradas de Servicios de Salud',
    city: 'Bogotá',
    category: 'Servicios públicos',
    schedule: '24 horas en hospitales públicos',
    description:
      'Atención pública en salud mental y psicología clínica en las subredes Norte, Sur, Centro Oriente y Sur Occidente.',
    phone: '123',
    verifiedBy: 'Red Pública Distrital',
  },

  // Medellín
  {
    id: 'm1',
    name: 'Línea Amiga Saludable Medellín',
    city: 'Medellín',
    category: 'Líneas telefónicas',
    schedule: '24 horas / 7 días',
    description:
      'Orientación gratuita por profesionales en psicología para habitantes del Valle de Aburrá.',
    phone: '6044444448',
    whatsapp: '573007231123',
    verifiedBy: 'Alcaldía de Medellín - Secretaría de Salud',
  },
  {
    id: 'm2',
    name: 'Escuchaderos de Medellín',
    city: 'Medellín',
    category: 'Centros de escucha',
    schedule: 'Lunes a Sábado 9:00 AM - 5:00 PM',
    description:
      'Puntos presenciales y gratuitos en estaciones del Metro, universidades y comunas con psicólogos listos para escucharte.',
    phone: '6044444448',
    verifiedBy: 'Programa Escuchaderos Medellín',
  },

  // Cali
  {
    id: 'c1',
    name: 'Línea 106 Valle del Cauca - Te Escuchamos',
    city: 'Cali',
    category: 'Líneas telefónicas',
    schedule: '24 horas / 7 días',
    description:
      'Línea gratuita de orientación en salud mental y acompañamiento emocional en Cali y el Valle.',
    phone: '106',
    whatsapp: '573153002003',
    verifiedBy: 'Secretaría de Salud del Valle',
  },

  // Barranquilla
  {
    id: 'ba1',
    name: 'Línea de la Vida Barranquilla',
    city: 'Barranquilla',
    category: 'Líneas telefónicas',
    schedule: '24 horas / 7 días',
    description:
      'Atención psicológica inmediata y acompañamiento en crisis para ciudadanos de Barranquilla.',
    phone: '6053399999',
    whatsapp: '573153002003',
    verifiedBy: 'Alcaldía de Barranquilla',
  },

  // Nacional
  {
    id: 'n1',
    name: 'Línea Nacional de Emergencias 123',
    city: 'Nacional',
    category: 'Urgencias',
    schedule: '24 horas / Todo el país',
    description:
      'Atención inmediata de emergencias médicas, ambulancias, policía y urgencias en salud mental en cualquier ciudad.',
    phone: '123',
    verifiedBy: 'Sistema Nacional de Emergencias',
  },
  {
    id: 'n2',
    name: 'Línea 192 Opción 4 - Salud Mental MinSalud',
    city: 'Nacional',
    category: 'Servicios públicos',
    schedule: '24 horas / Todo el país',
    description:
      'Primeros auxilios psicológicos y orientación en salud mental del Ministerio de Salud en todo el territorio nacional.',
    phone: '192',
    verifiedBy: 'Ministerio de Salud y Protección Social',
  },
];

export default function DirectorioScreen() {
  const theme = useTheme();
  const [selectedCity, setSelectedCity] = useState('Villavicencio');
  const [manualCityQuery, setManualCityQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('Todos');

  const colors = {
    background: theme.background,
    card: theme.backgroundElement,
    border: theme.backgroundSelected,
    text: theme.text,
    secondary: theme.textSecondary,
    accent: '#EF7352',
    accentSoft: '#FFF0E9',
    whatsapp: '#1FA855',
    urgent: '#D94343',
    urgentSoft: '#FEECEC',
    verifiedBg: '#E6F7EF',
    verifiedText: '#1E7A4C',
  };

  const activeCityName = manualCityQuery.trim() || selectedCity;

  const filteredServices = VERIFIED_SERVICES.filter((service) => {
    const matchesCategory =
      selectedCategory === 'Todos' || service.category === selectedCategory;

    if (manualCityQuery.trim()) {
      const q = manualCityQuery.trim().toLowerCase();
      const matchesTypedCity =
        service.city.toLowerCase().includes(q) ||
        service.name.toLowerCase().includes(q) ||
        service.city === 'Nacional';
      return matchesCategory && matchesTypedCity;
    }

    const matchesSelectedCity =
      selectedCity === 'Nacional' ||
      service.city === selectedCity ||
      service.city === 'Nacional';

    return matchesCategory && matchesSelectedCity;
  });

  function handleCall(phone: string) {
    Linking.openURL(`tel:${phone}`);
  }

  async function handleWhatsApp(waNumber: string, serviceName: string) {
    const text = encodeURIComponent(
      `Hola, me comunico desde la app VibeCheck. Me gustaría recibir orientación en ${serviceName}.`
    );
    const url = `https://wa.me/${waNumber}?text=${text}`;
    try {
      await Linking.openURL(url);
    } catch {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      }
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>
              DIRECTORIO VERIFICADO POR CIUDAD
            </Text>
            <Text style={[styles.pageTitle, { color: colors.text }]}>
              Red de Apoyo y Ayuda 📍
            </Text>
            <Text style={[styles.pageSubtitle, { color: colors.secondary }]}>
              Líneas telefónicas, centros de escucha, servicios públicos y urgencias cerca de ti.
            </Text>
          </View>

          {/* Manual Location Card (Privacy-first, no forced GPS) */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.privacyHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Selecciona o escribe tu ciudad
              </Text>
              <View style={[styles.privacyBadge, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.privacyBadgeText, { color: '#B84A29' }]}>
                  🔒 Sin GPS obligatorio
                </Text>
              </View>
            </View>
            <Text style={[styles.privacyDescription, { color: colors.secondary }]}>
              No necesitas compartir tu ubicación exacta. Elige tu ciudad o escríbela manualmente:
            </Text>

            <View style={styles.cityChipsRow}>
              {CITIES.map((city) => {
                const isSelected = !manualCityQuery.trim() && selectedCity === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => {
                      setManualCityQuery('');
                      setSelectedCity(city);
                    }}
                    style={[
                      styles.cityChip,
                      {
                        backgroundColor: isSelected ? colors.accent : colors.background,
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.cityChipText,
                        { color: isSelected ? '#FFFFFF' : colors.text },
                      ]}>
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={manualCityQuery}
              onChangeText={setManualCityQuery}
              placeholder="O escribe tu ciudad / municipio manualmente..."
              placeholderTextColor={colors.secondary}
              style={[
                styles.cityInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          {/* Category Filter */}
          <View style={styles.categorySection}>
            <Text style={[styles.filterLabel, { color: colors.secondary }]}>
              FILTRAR POR TIPO DE SERVICIO EN {activeCityName.toUpperCase()}:
            </Text>
            <View style={styles.categoryChips}>
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: active ? colors.text : colors.card,
                        borderColor: active ? colors.text : colors.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.categoryChipText,
                        { color: active ? colors.background : colors.text },
                      ]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Services List */}
          <View style={styles.servicesList}>
            {filteredServices.map((service) => {
              const isUrgent = service.category === 'Urgencias';
              return (
                <View
                  key={service.id}
                  style={[
                    styles.serviceCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: isUrgent ? colors.urgent : colors.border,
                    },
                  ]}>
                  <View style={styles.serviceTopRow}>
                    <View
                      style={[
                        styles.categoryPill,
                        {
                          backgroundColor: isUrgent ? colors.urgentSoft : colors.accentSoft,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.categoryPillText,
                          { color: isUrgent ? colors.urgent : '#B84A29' },
                        ]}>
                        {service.category} • {service.city}
                      </Text>
                    </View>

                    <View style={[styles.verifiedPill, { backgroundColor: colors.verifiedBg }]}>
                      <Text style={[styles.verifiedPillText, { color: colors.verifiedText }]}>
                        ✓ Verificado
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.serviceName, { color: colors.text }]}>
                    {service.name}
                  </Text>
                  <Text style={[styles.serviceDescription, { color: colors.secondary }]}>
                    {service.description}
                  </Text>

                  <View style={styles.metaList}>
                    <Text style={[styles.metaItem, { color: colors.text }]}>
                      🕒 <Text style={styles.metaBold}>Horario:</Text> {service.schedule}
                    </Text>
                    {service.address && (
                      <Text style={[styles.metaItem, { color: colors.text }]}>
                        📍 <Text style={styles.metaBold}>Dirección:</Text> {service.address}
                      </Text>
                    )}
                    <Text style={[styles.metaItem, { color: colors.secondary }]}>
                      🏛️ Entidad: {service.verifiedBy}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    {service.phone && (
                      <Pressable
                        onPress={() => handleCall(service.phone!)}
                        style={[
                          styles.callButton,
                          { backgroundColor: isUrgent ? colors.urgent : colors.accent },
                        ]}>
                        <Text style={styles.callButtonText}>
                          📞 Llamar ({service.phone})
                        </Text>
                      </Pressable>
                    )}

                    {service.whatsapp && (
                      <Pressable
                        onPress={() => handleWhatsApp(service.whatsapp!, service.name)}
                        style={[styles.waButton, { backgroundColor: colors.whatsapp }]}>
                        <Text style={styles.waButtonText}>💬 WhatsApp Oficial</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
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
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  privacyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  privacyBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  privacyDescription: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  cityChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  cityChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cityInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13,
  },
  categorySection: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  categoryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  servicesList: {
    gap: 12,
  },
  serviceCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  serviceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  verifiedPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  verifiedPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  serviceDescription: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  metaList: {
    gap: 4,
    marginTop: 2,
  },
  metaItem: {
    fontSize: 12,
    lineHeight: 17,
  },
  metaBold: {
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  callButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  waButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  waButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
});
