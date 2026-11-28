import type { useSocial } from '@/hooks/use-social';
import type { ThemeProps } from '@/types/social';
import type { Session } from "@supabase/supabase-js";
import {
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
type Props=ThemeProps&ReturnType<typeof useSocial>&{ session: Session };
export function FeedHeader({ username, profileAvatarUrl, input, setInput, darkMode, colors, styles, sending, addNote }: Props) {
  return (<>
    <Text style={styles.subtitle}>
      Welcome, {username||"friend"}.
    </Text>
    {/* POST COMPOSER */}
    <View style={styles.noteHeader}>
      {profileAvatarUrl ? (
        <Image
          source={{ uri: profileAvatarUrl }}
          style={styles.avatarImage}
          accessibilityLabel="Your profile photo"
        />
      ) : (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {username.slice(0, 1).toUpperCase()}
          </Text>
        </View>
      )}
      <Text style={styles.authorName}>
        {username || "Loading..."}
      </Text>
    </View>
    <View style={styles.composerRow}>
    <TextInput
      style={styles.composerInput}
      placeholder="say smth"
      placeholderTextColor={colors.placeholder}
      value={input}
      onChangeText={setInput}
      multiline
      maxLength={1000}
      keyboardAppearance={darkMode ? "dark" : "light"}
    />
    <TouchableOpacity
      style={[
        styles.publishButton,
        sending && styles.disabledButton,
      ]}
      onPress={addNote}
      disabled={sending}
      >
      <Text style={styles.publishButtonText}>
      {sending ? "publishing…" : "published"}
      </Text>
      </TouchableOpacity>
    </View>
  </>);
}
