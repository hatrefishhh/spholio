
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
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

import {
    getAllAlbums,
    searchAlbums,
    type MusicAlbum,
} from "../music-api/music-service";

import {
    addClub,
    getAllClubs,
    getCurrentUserName,
} from "./club-service";

import type { Club } from "./types";

export default function AlbumClubScreen() {
  const router = useRouter();

  const [clubs, setClubs] = useState<Club[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");

  const [albumQuery, setAlbumQuery] = useState("");
  const [selectedAlbum, setSelectedAlbum] =
    useState<MusicAlbum | null>(null);

  const [currentUserName, setCurrentUserName] = useState("Loading...");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [clubData, userName] = await Promise.all([
        getAllClubs(),
        getCurrentUserName(),
      ]);

      setClubs(clubData);
      setCurrentUserName(userName);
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
      new Date(club.deadline).getTime() > Date.now()
  );

  const revealedClubs = clubs.filter(
    (club) =>
      club.status === "revealed" ||
      new Date(club.deadline).getTime() <= Date.now()
  );

  const searchResults = searchAlbums(albumQuery);

  const getAlbumTitle = (albumId: string) => {
    const album = getAllAlbums().find(
      (item) => item.id === albumId
    );

    return album ? album.title : albumId;
  };

  const selectAlbum = (album: MusicAlbum) => {
    setSelectedAlbum(album);
    setAlbumQuery("");
  };

  // 撱箇♪芸?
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

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Album Club</Text>
        <Text style={styles.subtitle}>
          Discover music together.
        </Text>
      </View>

      {/* Current Account */}
      <View style={styles.accountCard}>
        <Text style={styles.accountTitle}>
          Current Account
        </Text>

        <Text style={styles.accountSubtitle}>
          Logged in as: {currentUserName}
        </Text>
      </View>

      {/* Create Button */}
      {!showForm && (
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setShowForm(true)}
        >
          <Text style={styles.createButtonText}>
            + Create a Club
          </Text>
        </TouchableOpacity>
      )}

      {/* Create Club Form */}
      {showForm && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>
            Create a Club
          </Text>

          <Text style={styles.label}>Club Title</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter club title"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Search Album</Text>
          <TextInput
            style={styles.input}
            placeholder="Search album or artist..."
            value={albumQuery}
            onChangeText={(text) => {
              setAlbumQuery(text);
              setSelectedAlbum(null);
            }}
          />

          {selectedAlbum && (
            <View style={styles.selectedAlbum}>
              <Text style={styles.selectedLabel}>
                Selected Album
              </Text>

              <Text style={styles.albumTitle}>
                {selectedAlbum.title}
              </Text>

              <Text style={styles.albumArtist}>
                {selectedAlbum.artistNames.join(", ")}
              </Text>

              <TouchableOpacity
                onPress={() => setSelectedAlbum(null)}
              >
                <Text style={styles.changeAlbum}>
                  Change Album
                </Text>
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
                    <View style={styles.albumArtwork}>
                      <Text style={styles.albumArtworkText}>
                        ♪                      </Text>
                    </View>

                    <View style={styles.albumInfo}>
                      <Text style={styles.albumTitle}>
                        {album.title}
                      </Text>

                      <Text style={styles.albumArtist}>
                        {album.artistNames.join(", ")}
                      </Text>

                      <Text style={styles.albumMeta}>
                        {album.releaseDate} · {album.totalTracks} tracks
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyText}>
                  No albums found.
                </Text>
              )}
            </View>
          )}

          <Text style={styles.label}>
            Deadline (YYYY-MM-DD HH:mm)
          </Text>

          <TextInput
            style={styles.input}
            placeholder="2026-12-10T20:00:00+08:00"
            value={deadline}
            onChangeText={setDeadline}
          />

          <TouchableOpacity
            style={[
              styles.createButton,
              creating && styles.disabledButton,
            ]}
            onPress={createClub}
            disabled={creating}
          >
            <Text style={styles.createButtonText}>
              {creating ? "Creating..." : "Create Club"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={cancelForm}
            disabled={creating}
          >
            <Text style={styles.cancelButtonText}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <ActivityIndicator
          size="large"
          color="#222222"
          style={styles.loading}
        />
      )}

      {!loading && (
        <>
          {/* Active Clubs */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Active Clubs
            </Text>

            {activeClubs.length > 0 ? (
              activeClubs.map((club) => (
                <TouchableOpacity
                  key={club.id}
                  style={styles.clubCard}
                  onPress={() => openClubDetail(club.id)}
                >
                  <Text style={styles.clubTitle}>
                    {club.title}
                  </Text>

                  <Text style={styles.clubMeta}>
                    Album: {getAlbumTitle(club.album_id)}
                  </Text>

                  <Text style={styles.clubMeta}>
                    Deadline:{" "}
                    {new Date(club.deadline).toLocaleString()}
                  </Text>

                  <Text style={styles.clubStatus}>
                    In Progress
                  </Text>

                  <Text style={styles.viewDetail}>
                    View Details ♪                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.emptyText}>
                No active clubs yet.
              </Text>
            )}
          </View>

          {/* Revealed Clubs */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Revealed Clubs
            </Text>

            {revealedClubs.length > 0 ? (
              revealedClubs.map((club) => (
                <TouchableOpacity
                  key={club.id}
                  style={styles.clubCard}
                  onPress={() => openClubDetail(club.id)}
                >
                  <Text style={styles.clubTitle}>
                    {club.title}
                  </Text>

                  <Text style={styles.clubMeta}>
                    Album: {getAlbumTitle(club.album_id)}
                  </Text>

                  <Text style={styles.revealedStatus}>
                    Reviews Revealed
                  </Text>

                  <Text style={styles.viewDetail}>
                    View Details ♪                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.emptyText}>
                No revealed clubs yet.
              </Text>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#222222",
  },
  subtitle: {
    fontSize: 15,
    color: "#888888",
    marginTop: 8,
  },
  accountCard: {
    backgroundColor: "#F7F7F7",
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  accountTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#222222",
  },
  accountSubtitle: {
    fontSize: 13,
    color: "#888888",
    marginTop: 8,
  },
  createButton: {
    backgroundColor: "#222222",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 24,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.5,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222222",
    marginBottom: 16,
  },
  clubCard: {
    backgroundColor: "#F7F7F7",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  clubTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#222222",
  },
  clubMeta: {
    fontSize: 13,
    color: "#888888",
    marginTop: 8,
  },
  clubStatus: {
    fontSize: 13,
    color: "#4A8B68",
    marginTop: 8,
    fontWeight: "600",
  },
  revealedStatus: {
    fontSize: 13,
    color: "#777777",
    marginTop: 8,
    fontWeight: "600",
  },
  viewDetail: {
    fontSize: 13,
    color: "#4A6FA5",
    marginTop: 12,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    color: "#AAAAAA",
    marginVertical: 8,
  },
  form: {
    backgroundColor: "#F7F7F7",
    padding: 20,
    borderRadius: 16,
    marginBottom: 28,
  },
  formTitle: {
    fontSize: 21,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#222222",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444444",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
    marginBottom: 18,
  },
  searchResults: {
    marginBottom: 20,
  },
  albumItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  albumArtwork: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: "#E8E8E8",
    alignItems: "center",
    justifyContent: "center",
  },
  albumArtworkText: {
    fontSize: 28,
    color: "#777777",
  },
  albumInfo: {
    flex: 1,
    marginLeft: 12,
  },
  albumTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#222222",
  },
  albumArtist: {
    fontSize: 13,
    color: "#777777",
    marginTop: 4,
  },
  albumMeta: {
    fontSize: 11,
    color: "#AAAAAA",
    marginTop: 4,
  },
  selectedAlbum: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  selectedLabel: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 8,
  },
  changeAlbum: {
    fontSize: 13,
    color: "#4A6FA5",
    marginTop: 10,
  },
  cancelButton: {
    alignItems: "center",
    padding: 12,
  },
  cancelButtonText: {
    color: "#777777",
    fontSize: 15,
  },
  loading: {
    marginVertical: 30,
  },
});
