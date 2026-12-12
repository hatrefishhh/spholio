import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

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

  const loadData = useCallback(async () => {
    if (!clubId) {
      setLoadError("找不到活動 ID。");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");

      const result = await getClubDetail(clubId);
      setDetail(result);

      const ownReview = result.reviews.find(
        (review) => review.user_id === result.currentUserId
      );

      setDraft(ownReview?.content ?? "");
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "讀取活動失敗。"
      );
    } finally {
      setLoading(false);
    }
  }, [clubId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleJoin = async () => {
    if (!clubId) return;

    try {
      setJoining(true);
      await joinClub(clubId);
      await loadData();
      Alert.alert("加入成功", "你已經加入這個 Album Club！");
    } catch (error) {
      Alert.alert(
        "加入失敗",
        error instanceof Error ? error.message : "請稍後再試。"
      );
    } finally {
      setJoining(false);
    }
  };

  const handleSaveReview = async () => {
    if (!clubId) return;

    if (!draft.trim()) {
      Alert.alert("提醒", "請先輸入心得內容。");
      return;
    }

    try {
      setSaving(true);
      await saveClubReview(clubId, draft);
      await loadData();
      Alert.alert("儲存成功", "你的心得已經儲存。");
    } catch (error) {
      Alert.alert(
        "儲存失敗",
        error instanceof Error ? error.message : "請稍後再試。"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#333333" />
        <Text style={styles.loadingText}>Loading Album Club...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {loadError || "無法讀取活動資料。"}
        </Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>返回</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryButton} onPress={() => void loadData()}>
          <Text style={styles.primaryButtonText}>重新載入</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { club, participants, reviews, currentUserId, isParticipant } = detail;

  const album = getAllAlbums().find((item) => item.id === club.album_id);
  const deadlineTime = new Date(club.deadline).getTime();
  const deadlinePassed = Number.isFinite(deadlineTime) && deadlineTime <= Date.now();
  const isRevealed = club.status === "revealed" || deadlinePassed;
  const canJoin = !isParticipant && !isRevealed && club.status === "active";
  const canReview = isParticipant && !isRevealed && club.status === "active";

  const host = participants.find(
    (participant) => participant.user_id === club.host_id
  );

  const ownReview = reviews.find(
    (review) => review.user_id === currentUserId
  );

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>‹  返回 Album Club</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.eyebrow}>ALBUM CLUB</Text>
        <Text style={styles.title}>{club.title}</Text>

        <View style={styles.statusPill}>
          <Text style={styles.statusText}>
            {isRevealed ? "心得已公開" : "活動進行中"}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>活動資訊</Text>

        <Text style={styles.infoLabel}>主辦人</Text>
        <Text style={styles.infoValue}>{host?.username ?? "主辦人"}</Text>

        <Text style={styles.infoLabel}>截止時間</Text>
        <Text style={styles.infoValue}>{formatDate(club.deadline)}</Text>

        <Text style={styles.infoLabel}>參與人數</Text>
        <Text style={styles.infoValue}>{participants.length} 人</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>本次聆聽專輯</Text>
        <Text style={styles.albumTitle}>
          {album?.title ?? club.album_id}
        </Text>
        <Text style={styles.albumArtist}>
          {album?.artistNames.join(", ") ?? "專輯資訊"}
        </Text>

        {album && (
          <Text style={styles.albumMeta}>
            {album.releaseDate} · {album.totalTracks} tracks
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          參與者 ({participants.length})
        </Text>

        {participants.length === 0 ? (
          <Text style={styles.mutedText}>目前還沒有參與者。</Text>
        ) : (
          participants.map((participant, index) => (
            <View key={participant.user_id} style={styles.participantRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {participant.username.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.participantInfo}>
                <Text style={styles.participantName}>
                  {participant.username}
                  {participant.user_id === club.host_id ? " · 主辦人" : ""}
                </Text>
                <Text style={styles.participantDate}>
                  加入於 {formatDate(participant.joined_at)}
                </Text>
              </View>
            </View>
          ))
        )}

        {canJoin && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => void handleJoin()}
            disabled={joining}
          >
            <Text style={styles.primaryButtonText}>
              {joining ? "加入中..." : "加入這個 Club"}
            </Text>
          </TouchableOpacity>
        )}

        {!isParticipant && isRevealed && (
          <Text style={styles.mutedText}>
            活動已截止，目前無法加入。
          </Text>
        )}

        {isParticipant && (
          <Text style={styles.joinedText}>✓ 你已經加入這個活動</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>聆聽心得</Text>

        {!isRevealed && (
          <Text style={styles.notice}>
            截止前，其他人的心得會保持隱藏。
          </Text>
        )}

        {isRevealed && (
          <Text style={styles.notice}>
            活動已截止，以下顯示目前帳號有權限讀取的心得。
          </Text>
        )}

        {canReview && (
          <View style={styles.reviewEditor}>
            <Text style={styles.infoLabel}>
              {ownReview ? "修改你的心得" : "寫下你的心得"}
            </Text>

            <TextInput
              style={styles.reviewInput}
              value={draft}
              onChangeText={setDraft}
              placeholder="分享你對這張專輯的感受..."
              multiline
              textAlignVertical="top"
              maxLength={5000}
            />

            <Text style={styles.characterCount}>
              {draft.length} / 5000
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => void handleSaveReview()}
              disabled={saving}
            >
              <Text style={styles.primaryButtonText}>
                {saving ? "儲存中..." : ownReview ? "更新心得" : "提交心得"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {!isParticipant && !isRevealed && (
          <Text style={styles.mutedText}>
            加入活動後，就可以提交自己的心得。
          </Text>
        )}

        {isRevealed && !isParticipant && (
          <Text style={styles.mutedText}>
            你不是這個活動的參與者，目前沒有可讀取的心得。
          </Text>
        )}

        {reviews.length === 0 ? (
          <Text style={styles.mutedText}>
            {isRevealed ? "目前沒有可顯示的心得。" : "目前還沒有心得。"}
          </Text>
        ) : (
          reviews.map((review) => {
            const participant = participants.find(
              (item) => item.user_id === review.user_id
            );

            return (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewAuthor}>
                    {participant?.username ?? "User"}
                    {review.user_id === currentUserId ? " · 你" : ""}
                  </Text>
                  <Text style={styles.reviewDate}>
                    {formatDate(review.updated_at)}
                  </Text>
                </View>
                <Text style={styles.reviewContent}>{review.content}</Text>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eeeeee",
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#eeeeee",
  },
  loadingText: {
    marginTop: 12,
    color: "#666666",
  },
  errorText: {
    color: "#a33a3a",
    textAlign: "center",
    marginBottom: 16,
  },
  backButton: {
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  backText: {
    color: "#555555",
    fontSize: 15,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    color: "#888888",
    fontSize: 11,
    letterSpacing: 3,
    marginBottom: 10,
  },
  title: {
    color: "#222222",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },
  statusPill: {
    alignSelf: "flex-start",
    backgroundColor: "#dddddd",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    color: "#444444",
    fontSize: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#222222",
    marginBottom: 16,
  },
  infoLabel: {
    color: "#888888",
    fontSize: 12,
    marginTop: 10,
    marginBottom: 4,
  },
  infoValue: {
    color: "#333333",
    fontSize: 15,
  },
  albumTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222222",
  },
  albumArtist: {
    fontSize: 15,
    color: "#666666",
    marginTop: 6,
  },
  albumMeta: {
    fontSize: 12,
    color: "#999999",
    marginTop: 10,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#dddddd",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#444444",
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 14,
    color: "#333333",
    fontWeight: "600",
  },
  participantDate: {
    fontSize: 11,
    color: "#999999",
    marginTop: 3,
  },
  primaryButton: {
    backgroundColor: "#222222",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 16,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryButton: {
    padding: 12,
    marginBottom: 8,
  },
  secondaryButtonText: {
    color: "#444444",
  },
  joinedText: {
    color: "#47734d",
    fontSize: 13,
    marginTop: 14,
  },
  mutedText: {
    color: "#888888",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  notice: {
    color: "#777777",
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 12,
  },
  reviewEditor: {
    marginTop: 8,
    marginBottom: 18,
  },
  reviewInput: {
    minHeight: 130,
    borderWidth: 1,
    borderColor: "#dddddd",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: "#333333",
    backgroundColor: "#fafafa",
  },
  characterCount: {
    color: "#999999",
    fontSize: 11,
    textAlign: "right",
    marginTop: 6,
  },
  reviewCard: {
    borderTopWidth: 1,
    borderTopColor: "#eeeeee",
    paddingTop: 14,
    marginTop: 14,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  reviewAuthor: {
    color: "#333333",
    fontSize: 13,
    fontWeight: "700",
  },
  reviewDate: {
    color: "#999999",
    fontSize: 10,
  },
  reviewContent: {
    color: "#555555",
    fontSize: 14,
    lineHeight: 22,
  },
});