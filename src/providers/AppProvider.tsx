import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import { NotoSerif_400Regular, NotoSerif_600SemiBold, NotoSerif_700Bold } from '@expo-google-fonts/noto-serif';
import { ActivityIndicator, StatusBar, Text, View } from 'react-native';
import { useSession } from '@/hooks/use-session';
import { useSocial } from '@/hooks/use-social';
import { useSocialTheme } from '@/hooks/use-social-theme';

type AppContextValue = ReturnType<typeof useSocialTheme> & ReturnType<typeof useSession>;
const AppContext = createContext<AppContextValue | null>(null);
const SocialContext = createContext<ReturnType<typeof useSocial> | null>(null);

function SocialData({ session, children }: { session: Session; children: ReactNode }) {
  const model = useSocial(session);
  return <SocialContext.Provider value={model}>{children}</SocialContext.Provider>;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const theme = useSocialTheme();
  const auth = useSession();
  const [fontsLoaded, fontError] = useFonts({ NotoSerif_400Regular, NotoSerif_600SemiBold, NotoSerif_700Bold });
  const content = fontError ? <View style={theme.styles.center}><Text style={theme.styles.errorText}>Font loading error: {fontError.message}</Text></View>
    : !fontsLoaded || !theme.themeReady || auth.loading ? <View style={theme.styles.center}><ActivityIndicator size="large" color={theme.colors.accent} /></View>
    : children;
  return <AppContext.Provider value={{ ...theme, ...auth }}>
    <StatusBar barStyle={theme.darkMode ? 'light-content' : 'dark-content'} />
    {auth.session ? <SocialData key={auth.session.user.id} session={auth.session}>{content}</SocialData> : content}
  </AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('AppProvider is missing');
  return context;
}

export function useSocialModel() { return useContext(SocialContext); }
