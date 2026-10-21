import { Image } from 'expo-image';
import { Slot, usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AuthScreen from '@/components/auth-screen';
import { UITheme } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

type NavItem = {
  key: string;
  label: string;
  href: '/' | '/chatbot' | '/explore' | '/estudiantes';
  symbol: string;
};

const NAV_ITEMS: NavItem[] = [
  {
    key: 'inicio',
    label: 'Inicio',
    href: '/',
    symbol: '⌂',
  },
  {
    key: 'vibebot',
    label: 'VibeBot',
    href: '/chatbot',
    symbol: '◉',
  },
  {
    key: 'directorio',
    label: 'Directorio',
    href: '/explore',
    symbol: '▤',
  },
  {
    key: 'estudiante',
    label: 'Estudiante',
    href: '/estudiantes',
    symbol: '◈',
  },
];

export default function AppTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const { user, isGuest, displayName, displayCity, signOut } = useAuth();

  if (!user && !isGuest) {
    return <AuthScreen />;
  }

  const isDesktop = width >= 860;

  function isRouteActive(item: NavItem) {
    if (item.href === '/') {
      return pathname === '/' || pathname === '/index' || pathname === '';
    }
    return pathname.startsWith(item.href);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Navigation Bar */}
      <View style={styles.topHeader}>
        <Pressable onPress={() => router.push('/')} style={styles.brandGroup}>
          <View style={styles.logoBadge}>
            <View style={styles.logoInnerDot} />
          </View>
          <Text style={styles.brandTitle}>VibeCheck</Text>
        </Pressable>

        {isDesktop && (
          <View style={styles.topNavPills}>
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => router.push(item.href)}
                  style={({ pressed }) => [
                    styles.topNavBtn,
                    active && styles.topNavBtnActive,
                    pressed && { opacity: 0.75 },
                  ]}>
                  <Text
                    style={[
                      styles.topNavBtnText,
                      active && styles.topNavBtnTextActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.profileGroup}>
          <Pressable
            onPress={() => router.push('/explore')}
            style={styles.userInfoRow}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
              }}
              style={styles.avatar}
            />
            <View>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileCity}>{displayCity}</Text>
            </View>
          </Pressable>

          <Pressable onPress={signOut} style={styles.logoutBtn}>
            <Text style={styles.logoutBtnText}>Salir</Text>
          </Pressable>
        </View>
      </View>

      {/* Main Layout Body */}
      <View style={styles.bodyWrapper}>
        {isDesktop && (
          <View style={styles.sidebar}>
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => router.push(item.href)}
                  style={({ pressed }) => [
                    styles.sidebarItem,
                    active && styles.sidebarItemActive,
                    pressed && { opacity: 0.8 },
                  ]}>
                  <View
                    style={[
                      styles.sidebarIconBox,
                      active && styles.sidebarIconBoxActive,
                    ]}>
                    <Text
                      style={[
                        styles.sidebarSymbol,
                        active && styles.sidebarSymbolActive,
                      ]}>
                      {item.symbol}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.sidebarLabel,
                      active && styles.sidebarLabelActive,
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}

            <View style={styles.sidebarFooterCard}>
              <Text style={styles.sidebarFooterTitle}>Línea de Emergencia</Text>
              <Text style={styles.sidebarFooterSub}>
                Atención inmediata 24/7 en Villavicencio
              </Text>
              <Pressable
                onPress={() => router.push('/explore')}
                style={styles.sidebarFooterBtn}>
                <Text style={styles.sidebarFooterBtnText}>Ver líneas 123 / 106</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.contentSlot}>
          <Slot />
        </View>
      </View>

      {!isDesktop && (
        <View style={styles.bottomBar}>
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item);
            return (
              <Pressable
                key={item.key}
                onPress={() => router.push(item.href)}
                style={({ pressed }) => [
                  styles.bottomTabItem,
                  pressed && { opacity: 0.7 },
                ]}>
                <View
                  style={[
                    styles.bottomIconPill,
                    active && styles.bottomIconPillActive,
                  ]}>
                  <Text
                    style={[
                      styles.bottomSymbol,
                      active && styles.bottomSymbolActive,
                    ]}>
                    {item.symbol}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.bottomLabel,
                    active && styles.bottomLabelActive,
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UITheme.bg,
  },
  topHeader: {
    height: 64,
    backgroundColor: UITheme.card,
    borderBottomWidth: 1,
    borderBottomColor: UITheme.border,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: UITheme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoInnerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#5EEAD4',
  },
  brandTitle: {
    color: '#1E1B4B',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  topNavPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topNavBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  topNavBtnActive: {
    backgroundColor: UITheme.primarySoft,
  },
  topNavBtnText: {
    color: UITheme.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  topNavBtnTextActive: {
    color: UITheme.primary,
    fontWeight: '700',
  },
  profileGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: UITheme.border,
  },
  profileName: {
    color: UITheme.text,
    fontSize: 13,
    fontWeight: '700',
  },
  profileCity: {
    color: UITheme.textMuted,
    fontSize: 11,
  },
  logoutBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutBtnText: {
    color: UITheme.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  bodyWrapper: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 215,
    backgroundColor: UITheme.card,
    borderRightWidth: 1,
    borderRightColor: UITheme.border,
    paddingVertical: 18,
    paddingHorizontal: 14,
    gap: 6,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  sidebarItemActive: {
    backgroundColor: UITheme.primarySoft,
  },
  sidebarIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarIconBoxActive: {
    backgroundColor: UITheme.primary,
  },
  sidebarSymbol: {
    fontSize: 14,
    color: UITheme.textMuted,
    fontWeight: '700',
  },
  sidebarSymbolActive: {
    color: '#FFFFFF',
  },
  sidebarLabel: {
    color: UITheme.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  sidebarLabelActive: {
    color: UITheme.primary,
    fontWeight: '700',
  },
  sidebarFooterCard: {
    marginTop: 'auto',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: UITheme.border,
    borderRadius: 14,
    padding: 13,
    gap: 5,
  },
  sidebarFooterTitle: {
    color: UITheme.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  sidebarFooterSub: {
    color: UITheme.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
  sidebarFooterBtn: {
    marginTop: 4,
    backgroundColor: UITheme.teal,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  sidebarFooterBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  contentSlot: {
    flex: 1,
    backgroundColor: UITheme.bg,
  },
  bottomBar: {
    height: 64,
    backgroundColor: UITheme.card,
    borderTopWidth: 1,
    borderTopColor: UITheme.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  bottomTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  bottomIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 12,
  },
  bottomIconPillActive: {
    backgroundColor: UITheme.primarySoft,
  },
  bottomSymbol: {
    fontSize: 16,
    color: UITheme.textMuted,
    fontWeight: '700',
  },
  bottomSymbolActive: {
    color: UITheme.primary,
  },
  bottomLabel: {
    fontSize: 11,
    color: UITheme.textMuted,
    fontWeight: '600',
  },
  bottomLabelActive: {
    color: UITheme.primary,
    fontWeight: '700',
  },
});
