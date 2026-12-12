import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AlbumCover, formatClubDate, StatusPill } from "@/features/album-club/ui";
import { useAppContext } from "@/providers/AppProvider";
import { glowShadow, TYPE, type Palette } from "@/theme/social-theme";
import { getAllAlbums } from "../../features/music-api/music-service";
import {
  getClubDetail,
  joinClub,
  saveClubReview,
  type ClubDetailData,
} from "../../features/album-club/club-detail-service";

export default function AlbumClubDetailRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const clubId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [detail, setDetail] = useState<ClubDetailData | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const theme = useAppContext();
  const { colors } = theme;
  const styles = useMemo(() => createStyles(colors), [colors]);

  const loadData = useCallback(async () => {
    if (!clubId) {
      setLoadError("Couldn't find this club.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");

      const result = await getClubDetail(clubId);
      setDetail(result);
      setNow(Date.now());

      const ownReview = result.reviews.find(
        (review) => review.user_id === result.currentUserId
      );

      setDraft(ownReview?.content ?? "");
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load this club."
      );
    } finally {
      setLoading(false);
    }
  }, [clubId]);

  useEffect(() => {
    // Load after the first paint so the effect itself sets no state.
    const timer = setTimeout(() => void loadData(), 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleJoin = async () => {
    if (!clubId) return;

    try {
      setJoining(true);
      await joinClub(clubId);
      await loadData();
      Alert.alert("Joined", "You've joined this Album Club!");
    } catch (error) {
      Alert.alert(
        "Couldn't join",
        error instanceof Error ? error.message : "Please try again later."
      );
    } finally {
      setJoining(false);
    }
  };

  const handleSaveReview = async () => {
    if (!clubId) return;

    if (!draft.trim()) {
      Alert.alert("Review is empty", "Please write your review first.");
      return;
    }

    try {
      setSaving(true);
      await saveClubReview(clubId, draft);
      await loadData();
      Alert.alert("Saved", "Your review has been saved.");
    } catch (error) {
      Alert.alert(
        "Couldn't save",
        error instanceof Error ? error.message : "Please try again later."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading Album Club...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{loadError || "Unable to load this club."}</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.primaryButton, styles.retryButton]} onPress={() => void loadData()}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { club, participants, reviews, currentUserId, isParticipant } = detail;

  const album = getAllAlbums().find((item) => item.id === club.album_id);
  const deadlineTime = new Date(club.deadline).getTime();
  const deadlinePassed = Number.isFinite(deadlineTime) && deadlineTime <= now;
  const isRevealed = club.status === "revealed" || deadlinePassed;
  const canJoin = !isParticipant && !isRevealed && club.status === "active";
  const canReview = isParticipant && !isRevealed && club.status === "active";

  const host = participants.find((participant) => participant.user_id === club.host_id);
  const ownReview = reviews.find((review) => review.user_id === currentUserId);
  // Before the deadline your own review lives in the editor; after it, everyone's is listed.
  const visibleReviews = isRevealed ? reviews : [];

  const memberLabel = (userId: string, username: string) => {
    const name = userId === currentUserId ? "You" : username;
    return userId === club.host_id ? `${name} · Host` : name;
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="link">
          <Ionicons name="chevron-back" size={18} color={colors.accent} />
          <Text style={styles.backText}>Return to Album Club</Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.title}>{club.title}</Text>
          <StatusPill revealed={isRevealed} colors={colors} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>information𐙚 ‧₊˚ ⋅</Text>
          <View style={styles.infoRows}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Hoster</Text>
              <Text style={styles.infoValue}>{host?.username ?? "Host"}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Deadline</Text>
              <Text style={styles.infoValue}>{formatClubDate(club.deadline)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Participants</Text>
              <Text style={styles.infoValue}>
                {participants.length} {participants.length === 1 ? "person" : "people"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Album</Text>
          <View style={styles.albumRow}>
            <AlbumCover album={album} albumId={club.album_id} size={72} radius={12} colors={colors} ring />
            <View style={styles.albumInfo}>
              <Text style={styles.albumTitle}>{album?.title ?? club.album_id}</Text>
              <Text style={styles.albumArtist}>{album?.artistNames.join(", ") ?? "Album info"}</Text>
              {album && (
                <Text style={styles.albumMeta}>
                  {album.releaseDate} · {album.totalTracks} tracks
                </Text>
              )}
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Members ({participants.length})</Text>

          {participants.length === 0 ? (
            <Text style={styles.mutedText}>No members yet.</Text>
          ) : (
            <View style={styles.memberList}>
              {participants.map((participant) => {
                const isHost = participant.user_id === club.host_id;
                return (
                  <View key={participant.user_id} style={styles.memberRow}>
                    <View style={[styles.avatar, isHost && styles.hostAvatar]}>
                      <Text style={[styles.avatarText, isHost && styles.hostAvatarText]}>
                        {participant.username.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.memberName}>
                      {memberLabel(participant.user_id, participant.username)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {canJoin && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => void handleJoin()}
              disabled={joining}
            >
              <Text style={styles.primaryButtonText}>{joining ? "Joining..." : "Join this Club"}</Text>
            </TouchableOpacity>
          )}

          {!isParticipant && isRevealed && (
            <Text style={styles.mutedText}>This club has ended, so you can&apos;t join anymore.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Reviews</Text>

          <View style={styles.notice}>
            <Ionicons name={isRevealed ? "lock-open-outline" : "lock-closed-outline"} size={16} color={colors.caption} />
            <Text style={styles.noticeText}>
              {isRevealed
                ? "The deadline has passed. Reviews you can read are shown below."
                : "Other members' reviews stay hidden until the deadline."}
            </Text>
          </View>

          {canReview && (
            <View style={styles.reviewEditor}>
              <Text style={styles.label}>Your review</Text>
              <TextInput
                style={styles.reviewInput}
                value={draft}
                onChangeText={setDraft}
                placeholder="How did this album make you feel?"
                placeholderTextColor={colors.placeholder}
                multiline
                textAlignVertical="top"
                maxLength={5000}
              />
              <Text style={styles.characterCount}>{draft.length} / 5000</Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => void handleSaveReview()}
                disabled={saving}
              >
                <Text style={styles.primaryButtonText}>
                  {saving ? "Saving..." : ownReview ? "Update review" : "Submit review"}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {!isParticipant && !isRevealed && (
            <Text style={styles.mutedText}>Join this club to post your review.</Text>
          )}

          {isRevealed && !isParticipant && (
            <Text style={styles.mutedText}>
              You&apos;re not a member of this club, so there are no reviews to show.
            </Text>
          )}

          {isRevealed && isParticipant && visibleReviews.length === 0 && (
            <Text style={styles.mutedText}>No reviews to show yet.</Text>
          )}

          {visibleReviews.map((review) => {
            const participant = participants.find((item) => item.user_id === review.user_id);
            return (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewAuthor}>
                    {participant?.username ?? "User"}
                    {review.user_id === currentUserId ? " · You" : ""}
                  </Text>
                  <Text style={styles.reviewDate}>{formatClubDate(review.updated_at)}</Text>
                </View>
                <Text style={styles.reviewContent}>{review.content}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(c: Palette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    content: {
      paddingTop: 20,
      paddingHorizontal: 22,
      paddingBottom: 32,
      gap: 16,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
      backgroundColor: c.background,
    },
    loadingText: {
      marginTop: 12,
      color: c.caption,
    },
    errorText: {
      color: c.danger,
      textAlign: "center",
      marginBottom: 16,
    },
    backButton: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 44,
    },
    backText: {
      color: c.accent,
      fontSize: 14,
      fontWeight: "600",
    },
    header: {
      alignItems: "flex-start",
      gap: 8,
    },
    title: {
      ...TYPE.headline,
      color: c.text,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 6,
      padding: 18,
      gap: 14,
    },
    cardTitle: {
      ...TYPE.cardTitle,
      color: c.text,
    },
    infoRows: {
      gap: 12,
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    infoLabel: {
      fontSize: 13,
      color: c.caption,
    },
    infoValue: {
      fontSize: 14,
      fontWeight: "600",
      color: c.text,
    },
    albumRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    albumInfo: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    albumTitle: {
      ...TYPE.cardTitle,
      color: c.text,
    },
    albumArtist: {
      fontSize: 13,
      lineHeight: 18,
      color: c.caption,
    },
    albumMeta: {
      fontSize: 12,
      lineHeight: 16,
      color: c.caption,
    },
    memberList: {
      gap: 12,
    },
    memberRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: c.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    hostAvatar: {
      backgroundColor: c.accentSoft,
    },
    avatarText: {
      fontSize: 15,
      fontWeight: "700",
      color: c.text,
    },
    hostAvatarText: {
      color: c.accentInk,
    },
    memberName: {
      flex: 1,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "600",
      color: c.text,
    },
    primaryButton: {
      height: 52,
      borderRadius: 14,
      backgroundColor: c.button,
      alignItems: "center",
      justifyContent: "center",
      ...glowShadow(c),
    },
    retryButton: {
      alignSelf: "stretch",
    },
    primaryButtonText: {
      color: c.buttonText,
      fontSize: 15,
      fontWeight: "700",
    },
    secondaryButton: {
      padding: 12,
      marginBottom: 8,
    },
    secondaryButtonText: {
      color: c.accent,
      fontWeight: "600",
    },
    mutedText: {
      color: c.caption,
      fontSize: 13,
      lineHeight: 20,
    },
    notice: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderRadius: 12,
      backgroundColor: c.elevated,
    },
    noticeText: {
      flex: 1,
      color: c.caption,
      fontSize: 13,
      lineHeight: 20,
    },
    reviewEditor: {
      gap: 8,
    },
    label: {
      ...TYPE.label,
      color: c.text,
    },
    reviewInput: {
      minHeight: 120,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      padding: 14,
      fontSize: 14,
      lineHeight: 22,
      color: c.text,
      backgroundColor: c.background,
    },
    characterCount: {
      color: c.caption,
      fontSize: 12,
      textAlign: "right",
      marginBottom: 6,
    },
    reviewCard: {
      gap: 8,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background,
    },
    reviewHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 8,
    },
    reviewAuthor: {
      color: c.text,
      fontSize: 14,
      fontWeight: "600",
    },
    reviewDate: {
      color: c.caption,
      fontSize: 12,
    },
    reviewContent: {
      color: c.text,
      fontSize: 14,
      lineHeight: 22,
    },
  });
}
