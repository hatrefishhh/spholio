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
  // Posts are only shown in the feed; the profile page no longer lists them.
  const showPosts = tab === "home";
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
        contentInsetAdjustmentBehavior="automatic"
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={showPosts ? visibleNotes : []}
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
            {/* TOP BAR (Profile draws its own, with the settings menu) */}
            {tab==="home" && (
              <View style={styles.headingRow}>
                <View style={styles.headingText}>
                  <Text style={styles.title}>{APP_NAME}</Text>
                </View>
                <ThemeButton
                  darkMode={darkMode}
                  toggleTheme={toggleTheme}
                  colors={colors}
                  styles={styles}
                />
              </View>
            )}
            {tab==="home"? (
              <FeedHeader {...model} session={session} darkMode={darkMode} toggleTheme={toggleTheme} colors={colors} styles={styles} />
            ):(
              <ProfileHeader {...model} session={session} darkMode={darkMode} toggleTheme={toggleTheme} colors={colors} styles={styles} />
            )}
            {/* SECTION HEADING:
                ALSO SCROLLS WITH POSTS */}
            {showPosts && (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>The Feed</Text>
                <Text style={styles.sectionCount}>
                  {visibleNotes.length} posts
                </Text>
              </View>
            )}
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
        ListEmptyComponent={showPosts ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="document-text-outline"
              size={30}
              color={colors.placeholder}
            />
            <Text style={styles.empty}>
              No posts yet. Start the conversation.
            </Text>
          </View>
        ) : undefined}
      />
    </SafeAreaView>
  );
}
