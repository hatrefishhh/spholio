import { NoteCard } from '@/components/social/NoteCard';
import { ThemeButton } from '@/components/social/ThemeButton';
import type { useSocial } from '@/hooks/use-social';
import { APP_NAME } from '@/theme/social-theme';
import type { SocialProps, Tab } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import {
  FlatList,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FeedHeader } from './FeedHeader';
import { ProfileHeader } from './ProfileHeader';
export function SocialScreen({
  model: sharedModel,
  tab,
  session,
  darkMode,
  toggleTheme,
  colors,
  styles,
}: SocialProps & { model: ReturnType<typeof useSocial>; tab: Tab }) {
  const model = { ...sharedModel, visibleNotes: tab === "home" ? sharedModel.notes : sharedModel.notes.filter((note) => note.user_id === session.user.id) };
  const { avatarPaths, likedNotes, likingId, refreshing, refreshNotes, visibleNotes }=model;
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* =====================================
          FULLY SCROLLABLE PAGE
          Header, composer, section title,
          and posts are ALL in one FlatList.
          ===================================== */}
      <FlatList
        key={tab}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={visibleNotes}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={refreshNotes}
        extraData={{
          likedNotes,
          likingId,
          darkMode,
          avatarPaths,
        }}
        // ==================================
        // SCROLLABLE HEADER
        // ==================================
        ListHeaderComponent={
          <View style={styles.headerContent}>
            {/* TOP BAR */}
            <View style={styles.headingRow}>
              <View style={styles.headingText}>
                <Text style={styles.title}>
                  {tab==="home"
                    ? APP_NAME
                    :"My Profile"}
                </Text>
              </View>
              <ThemeButton
                darkMode={darkMode}
                toggleTheme={toggleTheme}
                colors={colors}
                styles={styles}
              />
            </View>
            {tab==="home"? (
              <FeedHeader {...model} session={session} darkMode={darkMode} toggleTheme={toggleTheme} colors={colors} styles={styles} />
            ):(
              <ProfileHeader {...model} session={session} darkMode={darkMode} toggleTheme={toggleTheme} colors={colors} styles={styles} />
            )}
            {/* SECTION HEADING:
                ALSO SCROLLS WITH POSTS */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {tab==="home"
                  ? "The Feed"
                  :"My Posts"}
              </Text>
              <Text style={styles.sectionCount}>
                {visibleNotes.length} posts
              </Text>
            </View>
          </View>
        }
        // ==================================
        // POST CARD
        // ==================================
        renderItem={({ item }) => {
          return <NoteCard item={item} {...model} colors={colors} styles={styles} />;
        }}
        // ==================================
        // EMPTY STATE
        // ==================================
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="document-text-outline"
              size={30}
              color={colors.placeholder}
            />
            <Text style={styles.empty}>
              {tab==="home"
                ? "No posts yet. Start the conversation."
                :"You haven't shared anything yet."}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
