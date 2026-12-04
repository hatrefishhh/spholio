import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeButton } from '@/components/social/ThemeButton';
import { useAppContext } from '@/providers/AppProvider';

export default function DailySpholioScreen() {
  const theme = useAppContext();
  const { styles } = theme;
  return <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
    <View style={[styles.headerContent, { paddingTop: 22 }]}>
      <View style={styles.headingRow}>
        <Text style={[styles.title, styles.headingText]}>DailySpholio</Text>
        <ThemeButton {...theme} />
      </View>
    </View>
    <View style={styles.center}><Text style={styles.empty}>*developing*</Text></View>
  </SafeAreaView>;
}
