import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import type { DailySongStore } from '@/features/daily-spholio/services/daily-song-service';
import { formatTaipeiDate, getTaipeiDateKey } from '@/features/daily-spholio/services/daily-song-service';
import { useAppContext } from '@/providers/AppProvider';
import type { Palette } from '@/theme/social-theme';

type Props = {
  songsByDate: DailySongStore;
  // First day of the shown month, in UTC.
  month: Date;
  onChangeMonth: (month: Date) => void;
};

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function makeDateKey(year: number, month: number, day: number) {
  return [
    year,
    String(month + 1).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
}

export function SongCalendar({ songsByDate, month: currentMonth, onChangeMonth }: Props) {
  const { colors } = useAppContext();
  const ui = useMemo(() => createStyles(colors), [colors]);
  const [todayKey] = useState(() => getTaipeiDateKey());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const year = currentMonth.getUTCFullYear();
  const month = currentMonth.getUTCMonth();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const weeks: (number | null)[][] = [];
  for (let start = 0; start < totalCells; start += 7) {
    weeks.push(
      Array.from({ length: 7 }, (_, offset) => {
        const day = start + offset - firstWeekday + 1;
        return day >= 1 && day <= daysInMonth ? day : null;
      })
    );
  }

  const monthLabel = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(currentMonth);

  const changeMonth = (offset: number) => {
    const nextMonth = new Date(Date.UTC(year, month + offset, 1));
    onChangeMonth(nextMonth);
    setSelectedDateKey(
      makeDateKey(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth(), 1)
    );
  };

  const selectedSongs = songsByDate[selectedDateKey] ?? [];
  const selectedDate = new Date(`${selectedDateKey}T12:00:00+08:00`);

  return (
    <View style={ui.card}>
      <Text style={ui.title}>Song Calendar</Text>
      <Text style={ui.subtitle}>Your musical memories, day by day.</Text>

      {/* Month navigation */}
      <View style={ui.monthRow}>
        <Pressable
          onPress={() => changeMonth(-1)}
          hitSlop={10}
          style={ui.monthButton}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
        >
          <Ionicons name="chevron-back" size={20} color={colors.muted} />
        </Pressable>
        <Text style={ui.monthLabel}>{monthLabel}</Text>
        <Pressable
          onPress={() => changeMonth(1)}
          hitSlop={10}
          style={ui.monthButton}
          accessibilityRole="button"
          accessibilityLabel="Next month"
        >
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      </View>

      {/* Weekday labels */}
      <View style={ui.week}>
        {WEEKDAYS.map((day, index) => (
          <Text key={index} style={ui.weekday}>{day}</Text>
        ))}
      </View>

      {/* Calendar dates */}
      <View style={ui.grid}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={ui.week}>
            {week.map((day, index) => {
              if (day === null) {
                return <View key={`empty-${index}`} style={ui.cell} />;
              }

              const dateKey = makeDateKey(year, month, day);
              const hasSongs = (songsByDate[dateKey]?.length ?? 0) > 0;
              const isSelected = selectedDateKey === dateKey;
              const isToday = todayKey === dateKey;

              return (
                <Pressable
                  key={dateKey}
                  onPress={() => setSelectedDateKey(dateKey)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    ui.cell,
                    hasSongs && ui.cellWithSongs,
                    isToday && ui.cellToday,
                    isSelected && ui.cellSelected,
                  ]}
                >
                  <Text
                    style={[
                      ui.dayText,
                      hasSongs && ui.dayTextWithSongs,
                      isSelected && ui.dayTextSelected,
                    ]}
                  >
                    {day}
                  </Text>
                  <View
                    style={[
                      ui.dot,
                      hasSongs && { backgroundColor: isSelected ? colors.buttonText : colors.accent },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Selected date details */}
      <View style={ui.details}>
        <Text style={ui.detailsDate}>{formatTaipeiDate(selectedDate)}</Text>

        {selectedSongs.length === 0 ? (
          <Text style={ui.detailsEmpty}>No songs recorded on this day.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {selectedSongs.map((song) => (
              <View key={song.id} style={ui.detailsSong}>
                <Image source={{ uri: song.coverUrl }} style={ui.detailsCover} />
                <Text numberOfLines={1} style={ui.detailsTitle}>{song.title}</Text>
                <Text numberOfLines={1} style={ui.detailsArtist}>{song.artist}</Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function createStyles(c: Palette) {
  return StyleSheet.create({
    card: {
      marginTop: 32,
      padding: 16,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    title: {
      fontSize: 20,
      lineHeight: 26,
      fontWeight: '700',
      color: c.text,
    },
    subtitle: {
      fontSize: 12,
      lineHeight: 18,
      color: c.caption,
      marginTop: 4,
      marginBottom: 14,
    },
    monthRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    monthButton: {
      width: 44,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    monthLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: c.text,
    },
    grid: {
      gap: 6,
      marginTop: 8,
    },
    week: {
      flexDirection: 'row',
      gap: 6,
    },
    weekday: {
      flex: 1,
      textAlign: 'center',
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '600',
      color: c.caption,
    },
    cell: {
      flex: 1,
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    cellWithSongs: {
      backgroundColor: c.accentSoft,
    },
    cellToday: {
      borderWidth: 1.5,
      borderColor: c.accent,
    },
    cellSelected: {
      backgroundColor: c.accent,
    },
    dayText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.placeholder,
    },
    dayTextWithSongs: {
      color: c.text,
    },
    dayTextSelected: {
      color: c.buttonText,
    },
    dot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: 'transparent',
    },
    details: {
      marginTop: 16,
      padding: 14,
      borderRadius: 12,
      backgroundColor: c.elevated,
    },
    detailsDate: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
      marginBottom: 12,
    },
    detailsEmpty: {
      fontSize: 12,
      lineHeight: 20,
      color: c.caption,
    },
    detailsSong: {
      width: 104,
      marginRight: 12,
    },
    detailsCover: {
      width: 104,
      height: 104,
      borderRadius: 8,
      backgroundColor: c.card,
    },
    detailsTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: c.text,
      marginTop: 8,
    },
    detailsArtist: {
      fontSize: 10,
      color: c.caption,
      marginTop: 4,
    },
  });
}
