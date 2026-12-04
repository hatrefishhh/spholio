import { Ionicons } from '@expo/vector-icons';
import { Tabs, TabSlot, TabList, TabTrigger } from 'expo-router/ui';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/providers/AppProvider';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'> & {
  icon: ComponentProps<typeof Ionicons>['name'];
  activeIcon: ComponentProps<typeof Ionicons>['name'];
};

function TabButton({ children, isFocused, icon, activeIcon, ...props }: TabButtonProps) {
  const { colors, styles } = useAppContext();
  return <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={styles.tabButton}>
    <Ionicons name={isFocused ? activeIcon : icon} size={24} color={isFocused ? colors.accent : colors.muted} />
    <Text style={[styles.tabText, isFocused && styles.activeTabText]}>{children}</Text>
  </Pressable>;
}

export default function SpholioTabs() {
  const { styles, colors } = useAppContext();
  const insets = useSafeAreaInsets();
  return <Tabs style={styles.container}>
    <TabSlot style={{ flex: 1 }} />
    <TabList asChild>
      <View style={StyleSheet.flatten([styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right, backgroundColor: colors.card }])}>
        <TabTrigger name="genre-room" href="/" asChild>
          <TabButton icon="cube-outline" activeIcon="cube">GenreRoom</TabButton>
        </TabTrigger>
        <TabTrigger name="album-club" href="/album-club" asChild>
          <TabButton icon="disc-outline" activeIcon="disc">AlbumClub</TabButton>
        </TabTrigger>
        <TabTrigger name="daily-spholio" href="/daily-spholio" asChild>
          <TabButton icon="musical-notes-outline" activeIcon="musical-notes">DailySpholio</TabButton>
        </TabTrigger>
        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton icon="person-outline" activeIcon="person">Profile</TabButton>
        </TabTrigger>
      </View>
    </TabList>
  </Tabs>;
}
