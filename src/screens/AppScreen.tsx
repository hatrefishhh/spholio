import { useSession } from '@/hooks/use-session';
import { useSocialTheme } from '@/hooks/use-social-theme';
import {
  NotoSerif_400Regular,
  NotoSerif_600SemiBold,
  NotoSerif_700Bold,
} from "@expo-google-fonts/noto-serif";
import { useFonts } from "expo-font";
import {
  ActivityIndicator,
  StatusBar,
  Text,
  View
} from "react-native";
import { AuthScreen } from './AuthScreen';
import { SocialScreen } from './SocialScreen';
export default function HomeScreen() {
  const [fontsLoaded, fontError]=useFonts({
    NotoSerif_400Regular,
    NotoSerif_600SemiBold,
    NotoSerif_700Bold,
  });
  const { darkMode, toggleTheme, colors, styles, themeReady }=useSocialTheme();
  const { session, loading }=useSession();
  if(fontError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Font loading error: {fontError.message}
        </Text>
      </View>
    );
  }
  if(!fontsLoaded||!themeReady||loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={colors.accent}
        />
      </View>
    );
  }
  return (
    <>
      <StatusBar
        barStyle={
          darkMode? "light-content":"dark-content"
        }
      />
      {session? (
        <SocialScreen
          key={session.user.id}
          session={session}
          darkMode={darkMode}
          toggleTheme={toggleTheme}
          colors={colors}
          styles={styles}
        />
      ):(
        <AuthScreen
          darkMode={darkMode}
          toggleTheme={toggleTheme}
          colors={colors}
          styles={styles}
        />
      )}
    </>
  );
}
