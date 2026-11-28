import type { useSocial } from '@/hooks/use-social';
import type { ThemeProps } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import type { Session } from "@supabase/supabase-js";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
type Props=ThemeProps&ReturnType<typeof useSocial>&{ session: Session };
export function FeedHeader({ username, input, setInput, darkMode, colors, styles, sending, addNote }: Props) {
  return (<>
    <Text style={styles.subtitle}>
      Welcome, {username||"friend"}.
    </Text>
    {/* POST COMPOSER */}
    <View style={styles.composer}>
      <TextInput
        style={styles.postInput}
        placeholder="What's on your mind?"
        placeholderTextColor={
          colors.placeholder
        }
        value={input}
        onChangeText={setInput}
        multiline
        maxLength={1000}
        keyboardAppearance={
          darkMode? "dark":"light"
        }
      />
      <TouchableOpacity
        style={[
          styles.primaryButton,
          sending&&styles.disabledButton,
        ]}
        onPress={addNote}
        disabled={sending}
      >
        <Text style={styles.primaryButtonText}>
          {sending
            ? "Publishing..."
            :"Publish"}
        </Text>
        <Ionicons
          name="arrow-forward"
          size={18}
          color={colors.buttonText}
        />
      </TouchableOpacity>
    </View>
  </>);
}
