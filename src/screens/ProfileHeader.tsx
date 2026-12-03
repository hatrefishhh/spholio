import type { useSocial } from '@/hooks/use-social';
import { SpotifyConnection } from '@/features/music-api/SpotifyConnection';
import type { ThemeProps } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import type { Session } from "@supabase/supabase-js";
import {
  Image,
  Text,
  TouchableOpacity,
  View
} from "react-native";
type Props=ThemeProps&ReturnType<typeof useSocial>&{ session: Session };
export function ProfileHeader({ changeAvatar, uploadingAvatar, profileAvatarUrl, username, session, visibleNotes, logout, colors, styles }: Props) {
  return (<>
    {/* PROFILE CARD */}
    <View style={styles.profileCard}>
      <TouchableOpacity
        onPress={changeAvatar}
        disabled={uploadingAvatar}
        style={styles.avatarPicker}
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
      >
        {profileAvatarUrl? (
          <Image
            source={{ uri: profileAvatarUrl }}
            style={styles.profileImage}
          />
        ):(
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>
              {username.slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <Text style={styles.changePhotoText}>
          {uploadingAvatar? "Uploading...":"Change photo"}
        </Text>
      </TouchableOpacity>
      <Text style={styles.profileName}>
        {username||"Loading..."}
      </Text>
      <Text style={styles.profileEmail}>
        {session.user.email}
      </Text>
      <Text style={styles.profileCount}>
        {visibleNotes.length} published posts
      </Text>
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={logout}
      >
        <Ionicons
          name="log-out-outline"
          size={17}
          color={colors.heart}
        />
        <Text style={styles.logoutText}>
          Sign out
        </Text>
      </TouchableOpacity>
      <SpotifyConnection key={session.user.id} userId={session.user.id} textColor={colors.text} />
    </View>
  </>);
}
