import {
  ListeningDashboard,
  SpotifyConnectArea,
  useSpotifyProfile,
} from '@/features/music-api/SpotifyConnection';
import type { useSocial } from '@/hooks/use-social';
import type { ThemeProps } from '@/types/social';
import { Ionicons } from '@expo/vector-icons';
import type { Session } from '@supabase/supabase-js';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type Props = ThemeProps &
  ReturnType<typeof useSocial> & {
    session: Session;
  };

const SHEET_TITLE = 'Change your profile photo?';

export function ProfileHeader({
  changeAvatar,
  uploadingAvatar,
  profileAvatarUrl,
  username,
  session,
  logout,
  darkMode,
  colors,
  styles,
}: Props) {
  const spotify = useSpotifyProfile(session.user.id);

  // Tapping the avatar asks whether to change the photo.
  const openPhotoSheet = () => {
    if (uploadingAvatar) return;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: SHEET_TITLE,
          options: ['Cancel', 'Choose from library', 'Take photo'],
          cancelButtonIndex: 0,
          tintColor: colors.accent,
          userInterfaceStyle: darkMode ? 'dark' : 'light',
        },
        (index) => {
          if (index === 1) void changeAvatar('library');
          if (index === 2) void changeAvatar('camera');
        }
      );
      return;
    }

    Alert.alert(SHEET_TITLE, undefined, [
      { text: 'Choose from library', onPress: () => void changeAvatar('library') },
      { text: 'Take photo', onPress: () => void changeAvatar('camera') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <>
      {/* PROFILE CARD */}
      <View style={styles.profileCard}>
        <TouchableOpacity
          onPress={openPhotoSheet}
          disabled={uploadingAvatar}
          style={styles.avatarPicker}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
        >
          {profileAvatarUrl ? (
            <Image source={{ uri: profileAvatarUrl }} style={styles.profileImage} />
          ) : (
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>
                {username.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}

          {uploadingAvatar && (
            <View style={styles.avatarBusy}>
              <ActivityIndicator color="#ffffff" />
            </View>
          )}

          <View style={styles.avatarBadge} pointerEvents="none">
            <Ionicons name="camera" size={12} color={colors.buttonText} />
          </View>
        </TouchableOpacity>

        <Text style={styles.profileName}>{username || 'Loading...'}</Text>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Ionicons name="log-out-outline" size={17} color={colors.danger} />
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>

        <View style={styles.profileDivider} />

        <SpotifyConnectArea spotify={spotify} colors={colors} />
      </View>

      <ListeningDashboard spotify={spotify} colors={colors} />
    </>
  );
}
