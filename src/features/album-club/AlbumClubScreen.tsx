import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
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
import { searchAlbums, type MusicAlbum } from "../music-api/music-service";
import { useAlbumLookup, useSpotifySearch } from "../music-api/spotify-catalog";
import { addClub, getAllClubs } from "./club-service";
import type { Club } from "./types";
import { AlbumCover, formatClubDate, StatusPill } from "./ui";

// How far ahead a club's deadline must be. 15 minutes for testing; the
// planned value is 72 hours (72 * 60). The messages below follow this number.
const MIN_DEADLINE_MINUTES = 15;

function formatMinimumDeadline() {
  const minutes = MIN_DEADLINE_MINUTES;
  if (minutes % 60 !== 0) return `${minutes} minutes`;
  const hours = minutes / 60;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

function minimumDeadline() {
  return new Date(Date.now() + MIN_DEADLINE_MINUTES * 60 * 1000);
}

// Suggested deadline: one week from today at 20:00 (phone's local time).
function defaultDeadline() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(20, 0, 0, 0);
  return date;
}

export default function AlbumClubScreen() {
  const router = useRouter();
  const theme = useAppContext();
  const { colors, darkMode } = theme;
  // Clubs are shared between users, so they are only readable when logged in.
  const loggedIn = !!theme.session;
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [clubs, setClubs] = useState<Club[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState(() => defaultDeadline());
  const [minDeadline, setMinDeadline] = useState(() => minimumDeadline());
  const [pickerOpen, setPickerOpen] = useState(false);

  const [albumQuery, setAlbumQuery] = useState("");
  const [selectedAlbum, setSelectedAlbum] =
    useState<MusicAlbum | null>(null);

  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    // Logged out: nothing to load (the database refuses it); the log-in prompt shows instead.
    if (!loggedIn) {
      setClubs([]);
      setLoading(false);
      return;
    }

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
  }, [loggedIn]);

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

  // Album search: Spotify first, sample albums when Spotify can't be used.
  const albumSearch = useSpotifySearch<MusicAlbum>("album", albumQuery);
  const usingSampleAlbums = !!albumSearch.fallbackReason;
  const searchResults = usingSampleAlbums ? searchAlbums(albumQuery) : albumSearch.results;
  const albumQueryTooShort = albumQuery.trim().length > 0 && !albumSearch.searching;

  // Albums can be sample albums or Spotify albums (looked up by id).
  const findAlbum = useAlbumLookup(clubs.map((club) => club.album_id));

  const selectAlbum = (album: MusicAlbum) => {
    setSelectedAlbum(album);
    setAlbumQuery("");
  };

  // Create a club
  const createClub = async () => {
    if (creating) return;

    if (!title.trim() || !selectedAlbum) {
      Alert.alert(
        "Missing Information",
        "Please fill in all fields and select an album."
      );
      return;
    }

    const deadlineDate = deadline;

    if (deadlineDate < minimumDeadline()) {
      Alert.alert(
        "Invalid Deadline",
        `The deadline must be at least ${formatMinimumDeadline()} from now.`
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
      setAlbumQuery("");
      setSelectedAlbum(null);
      setPickerOpen(false);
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
    setAlbumQuery("");
    setSelectedAlbum(null);
    setPickerOpen(false);
  };

  const openForm = () => {
    setMinDeadline(minimumDeadline());
    setDeadline(defaultDeadline());
    setShowForm(true);
  };

  // iOS: calendar + time shown inline under the field.
  // Android: the system date dialog, then the time dialog.
  const openDeadlinePicker = () => {
    if (Platform.OS !== "android") {
      setPickerOpen((open) => !open);
      return;
    }

    DateTimePickerAndroid.open({
      value: deadline,
      mode: "date",
      minimumDate: minDeadline,
      onChange: (event, date) => {
        if (event.type !== "set" || !date) return;

        DateTimePickerAndroid.open({
          value: date,
          mode: "time",
          is24Hour: true,
          onChange: (timeEvent, time) => {
            if (timeEvent.type === "set" && time) setDeadline(time);
          },
        });
      },
    });
  };

  const onPickDeadline = (_event: DateTimePickerEvent, date?: Date) => {
    if (date) setDeadline(date);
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
        accessibilityHint="Opens the club details"
      >
        <View style={styles.clubTop}>
          <AlbumCover album={album} albumId={club.album_id} size={56} radius={10} colors={colors} />
          <View style={styles.clubInfo}>
            {/* "Album by Artist" first; the name the host gave the club underneath.
                Until the album is found, the club name stands in as the title. */}
            <Text style={styles.clubTitle}>
              {album?.title ?? club.title}
              {!!album?.artistNames.length && (
                <Text style={styles.clubArtist}> by {album.artistNames.join(", ")}</Text>
              )}
            </Text>
            {!!album?.title && <Text style={styles.clubMeta}>{club.title}</Text>}
          </View>
        </View>

        {!revealed && (
          <View style={styles.deadlineRow}>
            <Ionicons name="time-outline" size={14} color={colors.caption} />
            <Text style={styles.deadlineText}>Deadline: {formatClubDate(club.deadline)}</Text>
          </View>
        )}

        <StatusPill revealed={revealed} colors={colors} />
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Album Club⭑.ᐟ</Text>
          <ThemeButton {...theme} />
        </View>

        {/* Logged out: ask to log in instead of loading clubs */}
        {!loggedIn && (
          <View style={styles.signInCard}>
            <Ionicons name="lock-closed-outline" size={26} color={colors.caption} />
            <Text style={styles.signInTitle}>Log in to join Album Clubs</Text>
            <Text style={styles.signInText}>
              Clubs are shared with other Spholio listeners, so you need to be logged in to see or create one.
            </Text>
            <TouchableOpacity
              style={[styles.createButton, styles.signInButton]}
              onPress={() => router.navigate("/profile")}
            >
              <Text style={styles.createButtonText}>Log in on Profile</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Create Button */}
        {loggedIn && !showForm && (
          <TouchableOpacity style={styles.createButton} onPress={openForm}>
            <Ionicons name="add" size={20} color={colors.buttonText} />
            <Text style={styles.createButtonText}>Create a Club</Text>
          </TouchableOpacity>
        )}

        {/* Create Club Form */}
        {loggedIn && showForm && (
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
                {usingSampleAlbums && (
                  <Text style={styles.fieldHint}>
                    {albumSearch.fallbackReason} Showing sample albums for now.
                  </Text>
                )}

                {albumQuery.trim().length === 0 ? (
                  <Text style={styles.emptyText}>Search Spotify for the album your club will listen to.</Text>
                ) : albumQueryTooShort ? (
                  <Text style={styles.emptyText}>Type at least 2 letters to search.</Text>
                ) : albumSearch.loading ? (
                  <ActivityIndicator color={colors.accent} />
                ) : searchResults.length > 0 ? (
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

            <Text style={styles.label}>Deadline</Text>
            <View style={styles.deadlineField}>
              <Pressable
                style={[styles.input, styles.dateInput]}
                onPress={openDeadlinePicker}
                accessibilityRole="button"
                accessibilityLabel={`Deadline, ${formatClubDate(deadline.toISOString())}`}
                accessibilityState={{ expanded: pickerOpen }}
              >
                <Ionicons name="calendar-outline" size={18} color={colors.accent} />
                <Text style={styles.dateText}>{formatClubDate(deadline.toISOString())}</Text>
                {Platform.OS === "ios" && (
                  <Ionicons
                    name={pickerOpen ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.muted}
                  />
                )}
              </Pressable>

              <Text style={styles.fieldHint}>At least {formatMinimumDeadline()} from now.</Text>

              {Platform.OS === "ios" && pickerOpen && (
                <View style={styles.pickerBox}>
                  <DateTimePicker
                    value={deadline}
                    mode="datetime"
                    display="inline"
                    minimumDate={minDeadline}
                    onChange={onPickDeadline}
                    themeVariant={darkMode ? "dark" : "light"}
                    accentColor={colors.accent}
                  />
                </View>
              )}
            </View>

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
        {loggedIn && loading && (
          <ActivityIndicator size="large" color={colors.accent} style={styles.loading} />
        )}

        {loggedIn && !loading && (
          <>
            {/* Active Clubs */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Active Clubs๋࣭. ⭑</Text>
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
                <Text style={styles.sectionTitle}>{"Revealed Clubs \u200Eꫂ᭪݁"}</Text>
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
    clubArtist: {
      fontWeight: "400",
      color: c.caption,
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
    deadlineField: {
      gap: 8,
      marginBottom: 18,
    },
    dateInput: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 0,
    },
    dateText: {
      flex: 1,
      color: c.text,
      fontSize: 14,
    },
    fieldHint: {
      fontSize: 12,
      lineHeight: 16,
      color: c.caption,
    },
    pickerBox: {
      borderRadius: 12,
      backgroundColor: c.background,
      overflow: "hidden",
      paddingHorizontal: 4,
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
    signInCard: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 22,
      alignItems: "center",
      gap: 10,
    },
    signInTitle: {
      ...TYPE.section,
      color: c.text,
      textAlign: "center",
    },
    signInText: {
      fontSize: 13,
      lineHeight: 20,
      color: c.caption,
      textAlign: "center",
    },
    signInButton: {
      alignSelf: "stretch",
      marginTop: 8,
    },
  });
}
