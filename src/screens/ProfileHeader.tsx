
import { SpotifyConnection } from '@/features/music-api/SpotifyConnection';
import type { useSocial } from '@/hooks/use-social';
import type { ThemeProps } from '@/types/social';
import { Ionicons } from '@expo/vector-icons';
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import {
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

type Props = ThemeProps &
  ReturnType<typeof useSocial> & {
    session: Session;
  };

type ListeningStats = {
  total: number;
  today: number;
  week: number;
  month: number;
};

const PAGE_SIZE = 1000;

function getDayStart(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function getWeekStart(date: Date) {
  const start = getDayStart(date);
  const day = start.getDay();

  // Monday is the first day of the week
  const daysSinceMonday = (day + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);

  return start;
}

function formatTime(seconds: number) {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

export function ProfileHeader({
  changeAvatar,
  uploadingAvatar,
  profileAvatarUrl,
  username,
  session,
  visibleNotes,
  logout,
  colors,
  styles,
}: Props) {
  const [stats, setStats] = useState<ListeningStats>({
    total: 0,
    today: 0,
    week: 0,
    month: 0,
  });

  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  useEffect(() => {
    let active = true;
    let loading = false;

    async function loadListeningStats() {
      if (loading) return;
      loading = true;

      try {
        let allSessions: {
          started_at: string;
          listened_seconds: number;
        }[] = [];

        let from = 0;

        // Read all listening records in pages
        while (true) {
          const { data, error } = await supabase
            .from('spotify_listening_sessions')
            .select('started_at, listened_seconds')
            .eq('user_id', session.user.id)
            .order('started_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

          if (error) {
            throw error;
          }

          const rows = data ?? [];
          allSessions = allSessions.concat(rows);

          if (rows.length < PAGE_SIZE) {
            break;
          }

          from += PAGE_SIZE;
        }

        const now = new Date();
        const todayStart = getDayStart(now);
        const weekStart = getWeekStart(now);
        const monthStart = new Date(
          now.getFullYear(),
          now.getMonth(),
          1
        );

        let total = 0;
        let today = 0;
        let week = 0;
        let month = 0;

        for (const item of allSessions) {
          const seconds = Math.max(
            0,
            Number(item.listened_seconds) || 0
          );

          const startedAt = new Date(item.started_at);

          total += seconds;

          if (startedAt >= todayStart) {
            today += seconds;
          }

          if (startedAt >= weekStart) {
            week += seconds;
          }

          if (startedAt >= monthStart) {
            month += seconds;
          }
        }

        if (active) {
          setStats({
            total,
            today,
            week,
            month,
          });

          setStatsError(false);
        }
      } catch (error) {
        console.error('Failed to load listening stats:', error);

        if (active) {
          setStatsError(true);
        }
      } finally {
        loading = false;

        if (active) {
          setStatsLoading(false);
        }
      }
    }

    loadListeningStats();

    // Refresh statistics every minute
    const timer = setInterval(loadListeningStats, 60_000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session.user.id]);

  return (
    <>
      {/* PROFILE CARD */}
      <View style={styles.profileCard}>
        <TouchableOpacity
          onPress={changeAvatar}
          disabled={uploadingAvatar}
          style={styles.avatarPicker}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
        >
          {profileAvatarUrl ? (
            <Image
              source={{ uri: profileAvatarUrl }}
              style={styles.profileImage}
            />
          ) : (
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>
                {username.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}

          <Text style={styles.changePhotoText}>
            {uploadingAvatar ? 'Uploading...' : 'Change photo'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.profileName}>
          {username || 'Loading...'}
        </Text>

        <Text style={styles.profileEmail}>
          {session.user.email}
        </Text>

        <Text style={styles.profileCount}>
          {visibleNotes.length} published posts
        </Text>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
        >
          <Ionicons
            name="log-out-outline"
            size={17}
            color={colors.heart}
          />
          <Text style={styles.logoutText}>
            Sign out
          </Text>
        </TouchableOpacity>

        <SpotifyConnection
          key={session.user.id}
          userId={session.user.id}
          textColor={colors.text}
        />
      </View>
    </>
  );
}
