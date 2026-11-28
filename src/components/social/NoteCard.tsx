import { getAvatarUrl } from '@/services/social';
import type { Note, ThemeProps } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  Text,
  TouchableOpacity,
  View
} from "react-native";
type Props=Pick<ThemeProps, 'colors'|'styles'>&{ item: Note; userId: string; avatarPaths: Record<string, string|null>; likedNotes: Set<string>; likingId: string|null; deleteNote: (id: string) => void; toggleLike: (id: string) => Promise<void> };
export function NoteCard({ item, userId, avatarPaths, likedNotes, likingId, deleteNote, toggleLike, colors, styles }: Props) {
  const isLiked=likedNotes.has(item.id);
  const isOwner=item.user_id===userId;
  const postAvatarUrl=item.user_id
    ? getAvatarUrl(avatarPaths[item.user_id])
    :null;
  return (
    <View style={styles.note}>
      {/* AUTHOR */}
      <View style={styles.noteHeader}>
        {postAvatarUrl? (
          <Image
            source={{ uri: postAvatarUrl }}
            style={styles.avatarImage}
          />
        ):(
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>
            {item.name}
          </Text>
          <Text style={styles.time}>
            {new Date(
              item.created_at
            ).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
              hourCycle: "h23",
            })}
          </Text>
        </View>
        {isOwner&&(
          <TouchableOpacity
            onPress={() => deleteNote(item.id)}
            accessibilityLabel="Delete post"
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={colors.muted}
            />
          </TouchableOpacity>
        )}
      </View>
      {/* POST CONTENT */}
      <Text style={styles.noteText}>
        {item.text}
      </Text>
      {/* LIKE BUTTON */}
      <View style={styles.noteFooter}>
        <TouchableOpacity
          style={[
            styles.likeButton,
            isLiked&&styles.likedButton,
          ]}
          onPress={() => toggleLike(item.id)}
          disabled={likingId!==null}
          accessibilityLabel={
            isLiked
              ? "Unlike post"
              :"Like post"
          }
        >
          <Ionicons
            name={
              isLiked
                ? "heart"
                :"heart-outline"
            }
            size={21}
            color={
              isLiked
                ? colors.heart
                :colors.muted
            }
          />
          <Text
            style={[
              styles.likeCount,
              isLiked&&styles.likedText,
            ]}
          >
            {item.likes}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
