import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeTabs } from 'expo-router/native-tabs';

import { useAppContext } from '@/providers/AppProvider';

// iOS draws SF Symbols, which are built in and ready at once. Android gets one
// Ionicon per tab (tinted when selected): giving it a second, selected image would
// load two images separately, and react-native-screens throws if the selected one
// arrives first.
const TABS = [
  { name: 'index', label: 'GenreRoom', sf: { default: 'cube', selected: 'cube.fill' }, android: 'cube' },
  {
    name: 'album-club',
    label: 'AlbumClub',
    sf: { default: 'record.circle', selected: 'record.circle.fill' },
    android: 'disc',
  },
  { name: 'daily-spholio', label: 'DailySpholio', sf: 'music.note', android: 'musical-notes' },
  { name: 'profile', label: 'Profile', sf: { default: 'person', selected: 'person.fill' }, android: 'person' },
] as const;

// The system tab bar: on iOS 26 it is the floating Liquid Glass capsule, with the
// selection lens sliding between icons. Icons only, as in the reference video.
export default function SpholioTabs() {
  const { colors } = useAppContext();

  return (
    <NativeTabs
      tintColor={colors.accent}
      iconColor={{ default: colors.muted, selected: colors.accent }}
      minimizeBehavior="never"
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          {/* Hidden label still names the tab for VoiceOver. */}
          <NativeTabs.Trigger.Label hidden>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={tab.sf}
            src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name={tab.android} />}
            renderingMode="template"
          />
        </NativeTabs.Trigger>
      ))}
      {/* Old links that only redirect to the room: keep them out of the bar. */}
      <NativeTabs.Trigger name="genre-room" hidden />
      <NativeTabs.Trigger name="lighting-test" hidden />
    </NativeTabs>
  );
}
