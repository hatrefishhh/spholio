import type { createStyles } from '@/theme/social-styles';
import type { Palette } from '@/theme/social-theme';
import type { Session } from '@supabase/supabase-js';
export type Note={
  id: string;
  name: string;
  text: string;
  created_at: string;
  likes: number;
  user_id: string|null;
};
export type Tab="home"|"profile";
export type AppStyles=ReturnType<typeof createStyles>;
export type ThemeProps={
  darkMode: boolean;
  toggleTheme: () => void;
  colors: Palette;
  styles: AppStyles;
};
export type SocialProps=ThemeProps&{
  session: Session;
};
