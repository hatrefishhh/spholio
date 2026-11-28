import { createStyles } from '@/theme/social-styles';
import { THEME_KEY, DARK, LIGHT } from '@/theme/social-theme';
import Storage from "expo-sqlite/kv-store";
import {
  useEffect,
  useMemo,
  useState
} from "react";
import {
  Appearance
} from "react-native";
export function useSocialTheme() {
  const [darkMode, setDarkMode]=useState(
    Appearance.getColorScheme()==="dark"
  );
  const [themeReady, setThemeReady]=
    useState(false);
  // ----------------------------------------
  // LOAD SAVED THEME

  // ----------------------------------------
  useEffect(() => {
    let active=true;
    const loadTheme=async () => {
      try {
        const saved=await Storage.getItem(THEME_KEY);
        if(!active) return;
        if(saved==="dark") {
          setDarkMode(true);
        } else if(saved==="light") {
          setDarkMode(false);
        }
      } catch(error) {
        console.warn("Unable to load theme:", error);
      } finally {
        if(active) {
          setThemeReady(true);
        }
      }
    };
    loadTheme();
    return () => {
      active=false;
    };
  }, []);

  // ----------------------------------------
  // TOGGLE AND SAVE THEME

  // ----------------------------------------
  const toggleTheme=() => {
    const nextMode=!darkMode;
    setDarkMode(nextMode);
    Storage.setItem(
      THEME_KEY,
      nextMode? "dark":"light"
    ).catch((error) => {
      console.warn("Unable to save theme:", error);
    });
  };

  const colors=darkMode? DARK:LIGHT;
  const styles=useMemo(
    () => createStyles(colors),
    [colors]
  );
  return { darkMode, toggleTheme, colors, styles, themeReady };
}
