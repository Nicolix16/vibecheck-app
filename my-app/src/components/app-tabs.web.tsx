import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>📓 Inicio</TabButton>
          </TabTrigger>
          <TabTrigger name="estudiantes" href="/estudiantes" asChild>
            <TabButton>🎓 Estudiantes</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>📍 Directorio</TabButton>
          </TabTrigger>
          <TabTrigger name="chatbot" href="/chatbot" asChild>
            <TabButton>🤖 VibeBot</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref: _ref, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
      <View
        style={[
          styles.tabButtonView,
          {
            backgroundColor: isFocused ? '#EF7352' : 'transparent',
          },
        ]}>
        <Text
          style={[
            styles.tabButtonText,
            { color: isFocused ? '#FFFFFF' : '#60646C', fontWeight: isFocused ? '800' : '600' },
          ]}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View {...props} style={styles.tabListContainer}>
      <ThemedView
        type="backgroundElement"
        style={[styles.innerContainer, { borderColor: colors.backgroundSelected }]}>
        <ThemedText type="smallBold" style={styles.brandText}>
          VibeCheck
        </ThemedText>

        <View style={styles.tabsGroup}>{props.children}</View>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'fixed' as 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    width: '100%',
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    zIndex: 50,
  },
  innerContainer: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexGrow: 1,
    flexWrap: 'wrap',
    gap: 8,
    maxWidth: MaxContentWidth,
  },
  brandText: {
    marginRight: 8,
    color: '#EF7352',
    fontWeight: '800',
  },
  tabsGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 16,
  },
  tabButtonText: {
    fontSize: 13,
  },
});
