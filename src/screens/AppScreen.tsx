import { useAppContext, useSocialModel } from '@/providers/AppProvider';
import type { Tab } from '@/types/social';
import { AuthScreen } from './AuthScreen';
import { SocialScreen } from './SocialScreen';

export default function AppScreen({ tab = 'home' }: { tab?: Tab }) {
  const { session, ...theme } = useAppContext();
  const model = useSocialModel();
  return session && model
    ? <SocialScreen {...theme} session={session} model={model} tab={tab} />
    : <AuthScreen {...theme} />;
}
