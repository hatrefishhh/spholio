import type { ThemeProps } from '@/types/social';
import { Ionicons } from "@expo/vector-icons";
import {
  TouchableOpacity
} from "react-native";
export function ThemeButton({
  darkMode,
  toggleTheme,
  colors,
  styles,
}: ThemeProps) {
  return (
    <TouchableOpacity
      style={styles.themeButton}
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={
        darkMode
          ? "Switch to light mode"
          :"Switch to dark mode"
      }
    >
      <Ionicons
        name={
          darkMode
            ? "sunny-outline"
            :"moon-outline"
        }
        size={22}
        color={colors.accent}
      />
    </TouchableOpacity>
  );
}
