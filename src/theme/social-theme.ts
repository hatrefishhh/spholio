import type { TextStyle, ViewStyle } from "react-native";

export const APP_NAME = "Spholio";
export const THEME_KEY = "default";

// Colours from the "Spholio Neon Night" design system.
// Dark is the primary theme; Light keeps the same structure for daytime.
export type Palette = {
  background: string;
  card: string;
  elevated: string;
  border: string;
  text: string;
  caption: string;
  muted: string;
  placeholder: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  accentGlow: string;
  accentLine: string;
  button: string;
  buttonText: string;
  heart: string;
  danger: string;
  success: string;
  successSoft: string;
  spotify: string;
  onSpotify: string;
  glow: string;
};

export const DARK: Palette = {
  background: "#000000",
  card: "#272727",
  elevated: "#202020",
  border: "#929292",
  text: "#ffffff",
  caption: "#ffffff",
  muted: "#ffffff",
  placeholder: "#ffffff",
  accent: "#1ed760",
  accentSoft: "#1ed76029",
  accentInk: "#1ed760",
  accentGlow: "#6aff5f61",
  accentLine: "#40cd4573",
  button: "#1ed760",
  buttonText: "#000000",
  heart: "#ff006b",
  danger: "#ff002a",
  success: "#ff00ae",
  successSoft: "#000000",
  spotify: "#1ed760",
  onSpotify: "#0b0a12",
  glow: "#6aff5f61",
};

export const LIGHT: Palette = {
  background: "#f6f4fb",
  card: "#ffffff",
  elevated: "#eeeaf6",
  border: "#e2deec",
  text: "#1c1830",
  caption: "#1c1830",
  muted: "#625c7a",
  placeholder: "#6f6988",
  accent: "#1ed760",
  accentSoft: "#1ed760",
  accentInk: "#000000",
  accentGlow: "rgba(216, 27, 114, 0.25)",
  accentLine: "rgba(216, 27, 114, 0.35)",
  button: "#1ed760",
  buttonText: "#000000",
  heart: "#d81b72",
  danger: "#c2334d",
  success: "#0b7a6a",
  successSoft: "#ddf3ef",
  spotify: "#1ed760",
  onSpotify: "#0b0a12",
  glow: "#1bd81b40",
};

// Type scale (the phone's own system font).
export const TYPE = {
  title: { fontSize: 28, lineHeight: 36, fontWeight: "700", letterSpacing: -0.3 },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: "700", letterSpacing: -0.3 },
  section: { fontSize: 19, lineHeight: 26, fontWeight: "700" },
  cardTitle: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 22, fontWeight: "400" },
  label: { fontSize: 13, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "400" },
  eyebrow: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 2 },
} satisfies Record<string, TextStyle>;

export const SPACE = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, gutter: 22 };
export const RADIUS = { sm: 8, md: 12, lg: 16, pill: 999 };

// Shadow under primary buttons only.
export function glowShadow(c: Palette): ViewStyle {
  return {
    shadowColor: c.glow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 6,
  };
}

// Album and song covers are placeholders until real artwork comes from the
// music API: deep, desaturated tiles with a music icon.
const COVER_TINTS = ["#3B2A5C", "#24324F", "#4A2343", "#2E3B3A", "#1F3A4D", "#43304F"];
export const COVER_ICON = "#E6E0F7";

export function coverTint(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return COVER_TINTS[Math.abs(hash) % COVER_TINTS.length];
}
