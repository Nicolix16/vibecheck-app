import { useState } from 'react';
import {
  Linking,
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

type ServiceCategory =
  | 'Todos'
  | 'Líneas telefónicas'
  | 'Centros de escucha'
  | 'Servicios públicos'
  | 'Urgencias';

type ServiceItem = {
  id: string;
  city: string;
  category: Exclude<ServiceCategory, 'Todos'>;
  name: string;
  description: string;
  phone: string;
  whatsapp?: string;
  entity: string;
  schedule: string;
};

const CITIES = ['Villavicencio', 'Bogotá', 'Medellín', 'Cali', 'Nacional'];

const CATEGORIES: ServiceCategory[] = [
  'Todos',
  'Líneas telefónicas',
  'Centros de escucha',
  'Servicios públicos',
  'Urgencias',
];

const SERVICES: ServiceItem[] = [
  {
    id: 'v1',
    city: 'Villavicencio',
    category: 'Urgencias',
    name: 'Línea de Urgencia 123',
    description: 'Atención e intervención inmediata en crisis y emergencias médicas.',
    phone: '123',
    entity: 'CRUE Meta y Policía Nacional',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'v2',
    city: 'Villavicencio',
    category: 'Líneas telefónicas',
    name: 'Línea "Yo Te Escucho" (Alcaldía)',
    description: 'Escucha activa, contención emocional y orientación psicológica gratuita.',
    phone: '3168750876',
    whatsapp: '573168750876',
    entity: 'Secretaría de Salud de Villavicencio',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'v3',
    city: 'Villavicencio',
    category: 'Centros de escucha',
    name: 'Centro de Escucha San Marcos',
    description: 'Orientación psicosocial comunitaria y acompañamiento presencial.',
    phone: '6086817900',
    whatsapp: '573168750876',
    entity: 'Red Comunitaria Villavicencio',
    schedule: 'Lunes a Viernes 8:00 AM - 5:00 PM',
  },
  {
    id: 'v4',
    city: 'Villavicencio',
    category: 'Servicios públicos',
    name: 'Urgencias Hospital Departamental de Villavicencio',
    description: 'Atención hospitalaria de urgencias médicas y de salud mental.',
    phone: '6086817900',
    entity: 'Red Pública Departamental del Meta',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'v5',
    city: 'Villavicencio',
    category: 'Centros de escucha',
    name: 'Bienestar Universitario Unillanos',
    description: 'Acompañamiento psicológico y académico para comunidad estudiantil.',
    phone: '6086616800',
    whatsapp: '573102485433',
    entity: 'Universidad de los Llanos',
    schedule: 'Lunes a Viernes horario institucional',
  },
  {
    id: 'b1',
    city: 'Bogotá',
    category: 'Líneas telefónicas',
    name: 'Línea 106 "El poder de ser escuchado"',
    description: 'Orientación psicológica gratuita para jóvenes y ciudadanía en Bogotá.',
    phone: '106',
    whatsapp: '573007548933',
    entity: 'Secretaría Distrital de Salud',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'm1',
    city: 'Medellín',
    category: 'Líneas telefónicas',
    name: 'Línea Amiga Saludable y Escuchaderos',
    description: 'Atención y orientación gratuita en salud mental para el Valle de Aburrá.',
    phone: '6044444448',
    whatsapp: '573007231123',
    entity: 'Alcaldía de Medellín',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'c1',
    city: 'Cali',
    category: 'Líneas telefónicas',
    name: 'Línea 106 Valle del Cauca',
    description: 'Orientación en salud mental y acompañamiento en crisis.',
    phone: '106',
    whatsapp: '573153002003',
    entity: 'Secretaría de Salud del Valle',
    schedule: '24 horas / 7 días',
  },
  {
    id: 'n1',
    city: 'Nacional',
    category: 'Servicios públicos',
    name: 'Línea 192 Opción 4 - Salud Mental',
    description: 'Primeros auxilios psicológicos y orientación en todo el país.',
    phone: '192',
    entity: 'Ministerio de Salud y Protección Social',
    schedule: '24 horas / 7 días',
  },
];

export default function DirectorioScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const [selectedCity, setSelectedCity] = useState('Villavicencio');
  const [customCity, setCustomCity] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = SERVICES.filter((s) => {
    const catMatch = selectedCategory === 'Todos' || s.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const searchMatch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.entity.toLowerCase().includes(q);

    if (customCity.trim()) {
      const cq = customCity.trim().toLowerCase();
      return (
        catMatch &&
        searchMatch &&
        (s.city.toLowerCase().includes(cq) || s.city === 'Nacional')
      );
    }

    const cityMatch =
      selectedCity === 'Nacional' || s.city === selectedCity || s.city === 'Nacional';
    return catMatch && searchMatch && cityMatch;
  });

  async function openWhatsApp(phone: string, serviceName: string) {
    const text = encodeURIComponent(
      `Hola, me comunico desde VibeCheck y solicito orientación en ${serviceName}.`
    );
    const url = `https://wa.me/${phone}?text=${text}`;
    try {
      await Linking.openURL(url);
    } catch {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      }
    }
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        {/* Top Filter & City Card */}
        <View style={styles.whiteCard}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.pageTitle}>Directorio de Ayuda Institucional</Text>
              <Text style={styles.pageSubtitle}>
                Servicios verificados según tu ciudad. Selección manual de ubicación sin obligar a usar GPS.
              </Text>
            </View>
          </View>

          {/* City Selector Row */}
          <View style={styles.cityRow}>
            <Text style={styles.fieldLabel}>Ciudad seleccionada:</Text>
            <View style={styles.cityPillsWrap}>
              {CITIES.map((city) => {
                const active = !customCity.trim() && selectedCity === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => {
                      setCustomCity('');
                      setSelectedCity(city);
                    }}
                    style={[styles.cityPill, active && styles.cityPillActive]}>
                    <Text
                      style={[
                        styles.cityPillText,
                        active && styles.cityPillTextActive,
                      ]}>
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Search & Manual City Inputs */}
          <View style={[styles.inputsGrid, !isWide && styles.stackCol]}>
            <View style={styles.searchBox}>
              <Text style={styles.searchSymbol}>⌕</Text>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar por nombre, servicio o entidad..."
                placeholderTextColor={UITheme.textLight}
                style={styles.textInput}
              />
            </View>

            <View style={styles.searchBox}>
              <TextInput
                value={customCity}
                onChangeText={setCustomCity}
                placeholder="O escribe otra ciudad manualmente..."
                placeholderTextColor={UITheme.textLight}
                style={styles.textInput}
              />
            </View>
          </View>

          {/* Category Tabs */}
          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catChip, active && styles.catChipActive]}>
                  <Text
                    style={[
                      styles.catChipText,
                      active && styles.catChipTextActive,
                    ]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Services Grid */}
        <View style={[styles.cardsGrid, !isWide && styles.stackCol]}>
          {filtered.map((item) => (
            <View
              key={item.id}
              style={[styles.serviceCard, isWide && styles.serviceCardHalf]}>
              <View style={styles.serviceTopRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{item.category}</Text>
                </View>
                <Text style={styles.cityTag}>{item.city}</Text>
              </View>

              <Text style={styles.serviceTitle}>{item.name}</Text>
              <Text style={styles.serviceDesc}>{item.description}</Text>

              <View style={styles.metaBlock}>
                <Text style={styles.metaText}>Entidad: {item.entity}</Text>
                <Text style={styles.metaText}>Horario: {item.schedule}</Text>
                <Text style={styles.metaPhone}>Teléfono: {item.phone}</Text>
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => Linking.openURL(`tel:${item.phone}`)}
                  style={styles.callBtn}>
                  <Text style={styles.callBtnText}>Llamar ({item.phone})</Text>
                </Pressable>

                {item.whatsapp && (
                  <Pressable
                    onPress={() => openWhatsApp(item.whatsapp!, item.name)}
                    style={styles.waBtn}>
                    <Text style={styles.waBtnText}>Enviar WhatsApp</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Bottom Direct WhatsApp Banner */}
        <Pressable
          onPress={() => openWhatsApp('573168750876', 'Línea Yo Te Escucho')}
          style={styles.bottomWaBanner}>
          <View style={styles.waBadge}>
            <Text style={styles.waBadgeText}>WA</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bottomWaTitle}>ENLACE DIRECTO A WHATSAPP OFICIAL</Text>
            <Text style={styles.bottomWaSub}>
              Inicia una conversación de orientación inmediata con los canales verificados de tu ciudad.
            </Text>
          </View>
        </Pressable>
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
  whiteCard: {
    backgroundColor: UITheme.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UITheme.border,
    padding: 20,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pageTitle: {
    color: UITheme.text,
    fontSize: 19,
    fontWeight: '800',
  },
  pageSubtitle: {
    color: UITheme.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
  cityRow: {
    gap: 8,
  },
  fieldLabel: {
    color: UITheme.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  cityPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  cityPillActive: {
    backgroundColor: UITheme.primary,
    borderColor: UITheme.primary,
  },
  cityPillText: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  cityPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  stackCol: {
    flexDirection: 'column',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchSymbol: {
    color: UITheme.textLight,
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: UITheme.text,
    paddingVertical: 2,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
  },
  catChipActive: {
    backgroundColor: UITheme.primarySoft,
    borderColor: UITheme.primary,
  },
  catChipText: {
    color: UITheme.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  catChipTextActive: {
    color: UITheme.primary,
    fontWeight: '700',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  serviceCard: {
    backgroundColor: UITheme.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UITheme.border,
    padding: 18,
    gap: 10,
    width: '100%',
  },
  serviceCardHalf: {
    width: '48.8%',
  },
  serviceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryBadge: {
    backgroundColor: UITheme.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    color: UITheme.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  cityTag: {
    color: UITheme.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  serviceTitle: {
    color: UITheme.text,
    fontSize: 15.5,
    fontWeight: '800',
  },
  serviceDesc: {
    color: UITheme.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  metaBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  metaText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
  },
  metaPhone: {
    color: UITheme.text,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  callBtn: {
    flex: 1,
    backgroundColor: UITheme.primary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  callBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  waBtn: {
    flex: 1,
    backgroundColor: UITheme.teal,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  waBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  bottomWaBanner: {
    backgroundColor: UITheme.teal,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  waBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  bottomWaTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bottomWaSub: {
    color: '#CCFBF1',
    fontSize: 12,
    marginTop: 2,
  },
});
