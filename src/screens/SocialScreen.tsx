import { NoteCard } from '@/components/social/NoteCard';
import { ThemeButton } from '@/components/social/ThemeButton';
import { useSocial } from '@/hooks/use-social';
import { APP_NAME } from '@/theme/social-theme';
import type { SocialProps } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import {
  FlatList,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FeedHeader } from './FeedHeader';
import { ProfileHeader } from './ProfileHeader';
export function SocialScreen({
  session,
  darkMode,
  toggleTheme,
  colors,
  styles,
}: SocialProps) {
  const model=useSocial(session);
  const { tab, setTab, avatarPaths, likedNotes, likingId, refreshing, refreshNotes, visibleNotes }=model;
  return (
    <SafeAreaView style={styles.container}>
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
      {/* =====================================
          FIXED BOTTOM NAVIGATION
          This is OUTSIDE FlatList,
          so it stays visible.
          ===================================== */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setTab("home")}
          accessibilityLabel="Home"
        >
          <Ionicons
            name={
              tab==="home"
                ? "home"
                :"home-outline"
            }
            size={24}
            color={
              tab==="home"
                ? colors.accent
                :colors.muted
            }
          />
          <Text
            style={[
              styles.tabText,
              tab==="home"&&styles.activeTabText,
            ]}
          >
            Home
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => setTab("profile")}
          accessibilityLabel="Profile"
        >
          <Ionicons
            name={
              tab==="profile"
                ? "person"
                :"person-outline"
            }
            size={24}
            color={
              tab==="profile"
                ? colors.accent
                :colors.muted
            }
          />
          <Text
            style={[
              styles.tabText,
              tab==="profile"&&styles.activeTabText,
            ]}
          >
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
