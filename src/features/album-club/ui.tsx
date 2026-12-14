import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, View } from "react-native";

import { coverTint, COVER_ICON, type Palette } from "@/theme/social-theme";
import type { MusicAlbum } from "../music-api/music-service";

// Club times are shown in Taiwan time as 2026/12/15 20:00.
export function formatClubDate(value: string) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return value;

  const taipei = new Date(time + 8 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");

  return `${taipei.getUTCFullYear()}/${pad(taipei.getUTCMonth() + 1)}/${pad(taipei.getUTCDate())} ${pad(taipei.getUTCHours())}:${pad(taipei.getUTCMinutes())}`;
}

export function StatusPill({ revealed, colors }: { revealed: boolean; colors: Palette }) {
  const background = revealed ? colors.successSoft : colors.accentSoft;
  const color = revealed ? colors.success : colors.accentInk;

  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.pillText, { color }]}>
        {revealed ? "Reviews Revealed" : "In Progress"}
      </Text>
    </View>
  );
}

export function AlbumCover({
  album,
  albumId,
  size,
  radius,
  colors,
  ring = false,
}: {
  album?: MusicAlbum;
  albumId: string;
  size: number;
  radius: number;
  colors: Palette;
  ring?: boolean;
}) {
  const frame = {
    width: size,
    height: size,
    borderRadius: radius,
    borderWidth: ring ? 1 : 0,
    borderColor: colors.accentLine,
  };

  if (album?.artworkUrl) {
    return <Image source={{ uri: album.artworkUrl }} style={frame} />;
  }

  return (
    <View style={[frame, styles.cover, { backgroundColor: coverTint(albumId) }]}>
      <Ionicons name="disc-outline" size={Math.round(size * 0.42)} color={COVER_ICON} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cover: {
    alignItems: "center",
    justifyContent: "center",
  },
});
