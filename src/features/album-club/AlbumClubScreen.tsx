import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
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

import { ThemeButton } from "@/components/social/ThemeButton";
import { useAppContext } from "@/providers/AppProvider";
import { glowShadow, TYPE, type Palette } from "@/theme/social-theme";
import {
  getAllAlbums,
  searchAlbums,
  type MusicAlbum,
} from "../music-api/music-service";
import { addClub, getAllClubs } from "./club-service";
import type { Club } from "./types";
import { AlbumCover, formatClubDate, StatusPill } from "./ui";

export default function AlbumClubScreen() {
  const router = useRouter();
  const theme = useAppContext();
  const { colors } = theme;
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [clubs, setClubs] = useState<Club[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");

  const [albumQuery, setAlbumQuery] = useState("");
  const [selectedAlbum, setSelectedAlbum] =
    useState<MusicAlbum | null>(null);

  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const clubData = await getAllClubs();

      setClubs(clubData);
      setNow(Date.now());
    } catch (error) {
      console.error("Load album clubs error:", error);

      Alert.alert(
        "Loading Failed",
        "Unable to load clubs. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const activeClubs = clubs.filter(
    (club) =>
      club.status === "active" &&
      new Date(club.deadline).getTime() > now
  );

  const revealedClubs = clubs.filter(
    (club) =>
      club.status === "revealed" ||
      new Date(club.deadline).getTime() <= now
  );

  const searchResults = searchAlbums(albumQuery);

  const findAlbum = (albumId: string) =>
    getAllAlbums().find((item) => item.id === albumId);

  const selectAlbum = (album: MusicAlbum) => {
    setSelectedAlbum(album);
    setAlbumQuery("");
  };

  // Create a club
  const createClub = async () => {
    if (creating) return;

    if (!title.trim() || !selectedAlbum || !deadline.trim()) {
      Alert.alert(
        "Missing Information",
        "Please fill in all fields and select an album."
      );
      return;
    }

    const deadlineDate = new Date(deadline);

    if (Number.isNaN(deadlineDate.getTime())) {
      Alert.alert(
        "Invalid Date",
        "Please enter a valid deadline."
      );
      return;
    }

    const minimumDeadline = new Date(
      Date.now() + 72 * 60 * 60 * 1000
    );

    if (deadlineDate < minimumDeadline) {
      Alert.alert(
        "Invalid Deadline",
        "The deadline must be at least 72 hours from now."
      );
      return;
    }

    try {
      setCreating(true);

      await addClub({
        title: title.trim(),
        album_id: selectedAlbum.id,
        deadline: deadlineDate.toISOString(),
      });

      await loadData();

      setTitle("");
      setDeadline("");
      setAlbumQuery("");
      setSelectedAlbum(null);
      setShowForm(false);

      Alert.alert(
        "Success",
        "Your club has been created!"
      );
    } catch (error) {
      console.error("Create club error:", error);

      Alert.alert(
        "Create Failed",
        error instanceof Error
          ? error.message
          : "Unable to create your club. Please try again."
      );
    } finally {
      setCreating(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setTitle("");
    setDeadline("");
    setAlbumQuery("");
    setSelectedAlbum(null);
  };

  const openClubDetail = (clubId: string) => {
    router.push({
      pathname: "/album-club/[id]" as any,
      params: { id: clubId },
    });
  };

  const renderClub = (club: Club, revealed: boolean) => {
    const album = findAlbum(club.album_id);

    return (
      <Pressable
        key={club.id}
        style={({ pressed }) => [styles.clubCard, pressed && styles.pressed]}
        onPress={() => openClubDetail(club.id)}
        accessibilityRole="button"
      >
        <View style={styles.clubTop}>
          <AlbumCover album={album} albumId={club.album_id} size={56} radius={10} colors={colors} />
          <View style={styles.clubInfo}>
            <Text style={styles.clubTitle}>{club.title}</Text>
            <Text style={styles.clubMeta}>Album: {album?.title ?? club.album_id}</Text>
          </View>
        </View>

        {!revealed && (
          <View style={styles.deadlineRow}>
            <Ionicons name="time-outline" size={14} color={colors.caption} />
            <Text style={styles.deadlineText}>Deadline: {formatClubDate(club.deadline)}</Text>
          </View>
        )}

        <View style={styles.clubBottom}>
          <StatusPill revealed={revealed} colors={colors} />
          <View style={styles.viewDetail}>
            <Text style={styles.viewDetailText}>View Details</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.accent} />
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Album Club</Text>
          <ThemeButton {...theme} />
        </View>

        {/* Create Button */}
        {!showForm && (
          <TouchableOpacity style={styles.createButton} onPress={() => setShowForm(true)}>
            <Ionicons name="add" size={20} color={colors.buttonText} />
            <Text style={styles.createButtonText}>Create a Club</Text>
          </TouchableOpacity>
        )}

        {/* Create Club Form */}
        {showForm && (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Create a Club</Text>

            <Text style={styles.label}>Club Title</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter club title"
              placeholderTextColor={colors.placeholder}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Search Album</Text>
            <TextInput
              style={styles.input}
              placeholder="Search album or artist..."
              placeholderTextColor={colors.placeholder}
              value={albumQuery}
              onChangeText={(text) => {
                setAlbumQuery(text);
                setSelectedAlbum(null);
              }}
            />

            {selectedAlbum && (
              <View style={styles.selectedAlbum}>
                <Text style={styles.selectedLabel}>Selected Album</Text>
                <View style={styles.albumItemInner}>
                  <AlbumCover album={selectedAlbum} albumId={selectedAlbum.id} size={52} radius={8} colors={colors} />
                  <View style={styles.albumInfo}>
                    <Text style={styles.albumTitle}>{selectedAlbum.title}</Text>
                    <Text style={styles.albumArtist}>{selectedAlbum.artistNames.join(", ")}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSelectedAlbum(null)}>
                  <Text style={styles.changeAlbum}>Change Album</Text>
                </TouchableOpacity>
              </View>
            )}

            {!selectedAlbum && (
              <View style={styles.searchResults}>
                {searchResults.length > 0 ? (
                  searchResults.map((album) => (
                    <TouchableOpacity
                      key={album.id}
                      style={styles.albumItem}
                      onPress={() => selectAlbum(album)}
                    >
                      <AlbumCover album={album} albumId={album.id} size={52} radius={8} colors={colors} />
                      <View style={styles.albumInfo}>
                        <Text style={styles.albumTitle}>{album.title}</Text>
                        <Text style={styles.albumArtist}>{album.artistNames.join(", ")}</Text>
                        <Text style={styles.albumMeta}>
                          {album.releaseDate} · {album.totalTracks} tracks
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.emptyText}>No albums found.</Text>
                )}
              </View>
            )}

            <Text style={styles.label}>Deadline (YYYY-MM-DD HH:mm)</Text>
            <TextInput
              style={styles.input}
              placeholder="2026-12-10T20:00:00+08:00"
              placeholderTextColor={colors.placeholder}
              value={deadline}
              onChangeText={setDeadline}
            />

            <TouchableOpacity
              style={[styles.createButton, styles.formButton, creating && styles.disabledButton]}
              onPress={createClub}
              disabled={creating}
            >
              <Text style={styles.createButtonText}>{creating ? "Creating..." : "Create Club"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelButton} onPress={cancelForm} disabled={creating}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Loading */}
        {loading && (
          <ActivityIndicator size="large" color={colors.accent} style={styles.loading} />
        )}

        {!loading && (
          <>
            {/* Active Clubs */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Active Clubs</Text>
              </View>

              {activeClubs.length > 0 ? (
                activeClubs.map((club) => renderClub(club, false))
              ) : (
                <Text style={styles.emptyText}>No active clubs yet.</Text>
              )}
            </View>

            {/* Revealed Clubs */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Revealed Clubs</Text>
                <Text style={styles.sectionCount}>
                  {revealedClubs.length} {revealedClubs.length === 1 ? "club" : "clubs"}
                </Text>
              </View>

              {revealedClubs.length > 0 ? (
                revealedClubs.map((club) => renderClub(club, true))
              ) : (
                <Text style={styles.emptyText}>No revealed clubs yet.</Text>
              )}
            </View>
          </>
        )}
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
      paddingTop: 28,
      paddingHorizontal: 22,
      paddingBottom: 32,
      gap: 20,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 12,
    },
    title: {
      ...TYPE.title,
      color: c.text,
    },
    createButton: {
      height: 52,
      borderRadius: 14,
      backgroundColor: c.button,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      ...glowShadow(c),
    },
    formButton: {
      marginTop: 4,
    },
    createButtonText: {
      color: c.buttonText,
      fontSize: 15,
      fontWeight: "700",
    },
    disabledButton: {
      opacity: 0.5,
    },
    section: {
      gap: 12,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
    },
    sectionTitle: {
      ...TYPE.section,
      color: c.text,
    },
    sectionCount: {
      fontSize: 12,
      color: c.caption,
    },
    clubCard: {
      gap: 12,
      padding: 16,
      borderRadius: 16,
    },
    pressed: {
      backgroundColor: c.elevated,
    },
    clubTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    clubInfo: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    clubTitle: {
      ...TYPE.cardTitle,
      color: c.text,
    },
    clubMeta: {
      fontSize: 13,
      lineHeight: 18,
      color: c.caption,
    },
    deadlineRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    deadlineText: {
      fontSize: 12,
      lineHeight: 18,
      color: c.caption,
    },
    clubBottom: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    viewDetail: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
    },
    viewDetailText: {
      fontSize: 13,
      fontWeight: "600",
      color: c.accent,
    },
    emptyText: {
      fontSize: 13,
      lineHeight: 20,
      color: c.caption,
    },
    form: {
      backgroundColor: c.card,
      padding: 18,
      borderRadius: 16,
    },
    formTitle: {
      ...TYPE.section,
      color: c.text,
      marginBottom: 18,
    },
    label: {
      ...TYPE.label,
      color: c.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: c.background,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 14,
      marginBottom: 18,
    },
    searchResults: {
      marginBottom: 18,
      gap: 8,
    },
    albumItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: c.elevated,
      padding: 12,
      borderRadius: 12,
    },
    albumItemInner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    albumInfo: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    albumTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: c.text,
    },
    albumArtist: {
      fontSize: 13,
      color: c.caption,
    },
    albumMeta: {
      fontSize: 11,
      color: c.caption,
    },
    selectedAlbum: {
      backgroundColor: c.elevated,
      borderRadius: 12,
      padding: 14,
      marginBottom: 18,
    },
    selectedLabel: {
      fontSize: 12,
      color: c.caption,
      marginBottom: 10,
    },
    changeAlbum: {
      fontSize: 13,
      fontWeight: "600",
      color: c.accent,
      marginTop: 12,
    },
    cancelButton: {
      alignItems: "center",
      padding: 12,
      marginTop: 4,
    },
    cancelButtonText: {
      color: c.muted,
      fontSize: 15,
    },
    loading: {
      marginVertical: 30,
    },
  });
}
