import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { Colors, MaxContentWidth } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <CustomBottomTabBar>
          <TabTrigger name="index" href="/" asChild>
            <MobileTabButton emoji="📓" label="Inicio" />
          </TabTrigger>
          <TabTrigger name="estudiantes" href="/estudiantes" asChild>
            <MobileTabButton emoji="🎓" label="Estudiantes" />
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <MobileTabButton emoji="📍" label="Directorio" />
          </TabTrigger>
          <TabTrigger name="chatbot" href="/chatbot" asChild>
            <MobileTabButton emoji="🤖" label="VibeBot" />
          </TabTrigger>
        </CustomBottomTabBar>
      </TabList>
    </Tabs>
  );
}

function MobileTabButton({
  emoji,
  label,
  isFocused,
  ref: _ref,
  ...props
}: TabTriggerSlotProps & { emoji: string; label: string }) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const accent = '#EF7352';

  return (
    <Pressable {...props} style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: isFocused ? '#FFF0E9' : 'transparent',
          },
        ]}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text
          style={[
            styles.label,
            {
              color: isFocused ? accent : colors.textSecondary,
              fontWeight: isFocused ? '800' : '600',
            },
          ]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

function CustomBottomTabBar(props: TabListProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      {...props}
      style={[
        styles.barWrapper,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.backgroundSelected,
        },
      ]}>
      <View style={styles.barInner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrapper: {
    borderTopWidth: 1,
    width: '100%',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  barInner: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MaxContentWidth,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    gap: 2,
  },
  emoji: {
    fontSize: 18,
  },
  label: {
    fontSize: 11,
  },
  pressed: {
    opacity: 0.7,
  },
});
