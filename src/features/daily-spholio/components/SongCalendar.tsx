
import { useState } from 'react';
import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';

import type { DailySongStore } from '@/features/daily-spholio/services/daily-song-service';
import { formatTaipeiDate, getTaipeiDateKey } from '@/features/daily-spholio/services/daily-song-service';
import { useAppContext } from '@/providers/AppProvider';

type Props = {
  songsByDate: DailySongStore;
};

function makeDateKey(year: number, month: number, day: number) {
  return [
    year,
    String(month + 1).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
}

export function SongCalendar({ songsByDate }: Props) {
  const { colors } = useAppContext();

  const todayKey = getTaipeiDateKey();

  const [currentMonth, setCurrentMonth] = useState(() => {
    const [year, month] = todayKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, 1));
  });

  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const year = currentMonth.getUTCFullYear();
  const month = currentMonth.getUTCMonth();

  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const calendarDays = Array.from(
    { length: totalCells },
    (_, index) => {
      const day = index - firstWeekday + 1;
      return day >= 1 && day <= daysInMonth ? day : null;
    }
  );

  const monthLabel = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(currentMonth);

  const changeMonth = (offset: number) => {
    const nextMonth = new Date(Date.UTC(year, month + offset, 1));

    setCurrentMonth(nextMonth);

    setSelectedDateKey(
      makeDateKey(
        nextMonth.getUTCFullYear(),
        nextMonth.getUTCMonth(),
        1
      )
    );
  };

  const selectedSongs = songsByDate[selectedDateKey] ?? [];

  const selectedDate = new Date(`${selectedDateKey}T12:00:00+08:00`);

  return (
    <View style={{ marginTop: 38 }}>
      {/* Calendar title */}
      <View style={{ marginBottom: 18 }}>
        <Text
          style={{
            color: colors.text,
            fontSize: 20,
            fontWeight: '700',
          }}
        >
          Song Calendar
        </Text>

        <Text
          style={{
            color: colors.muted,
            fontSize: 12,
            marginTop: 5,
          }}
        >
          Your musical memories, day by day.
        </Text>
      </View>

      {/* Month navigation */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 18,
        }}
      >
        <Pressable
          onPress={() => changeMonth(-1)}
          hitSlop={10}
          style={{ padding: 8 }}
        >
          <Text style={{ color: colors.text, fontSize: 20 }}>
            ‹
          </Text>
        </Pressable>

        <Text
          style={{
            color: colors.text,
            fontSize: 16,
            fontWeight: '700',
          }}
        >
          {monthLabel}
        </Text>

        <Pressable
          onPress={() => changeMonth(1)}
          hitSlop={10}
          style={{ padding: 8 }}
        >
          <Text style={{ color: colors.text, fontSize: 20 }}>
            ›
          </Text>
        </Pressable>
      </View>

      {/* Weekday labels */}
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <View
            key={index}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}
          >
            <Text
              style={{
                color: colors.muted,
                fontSize: 11,
                fontWeight: '600',
              }}
            >
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar dates */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {calendarDays.map((day, index) => {
          if (day === null) {
            return (
              <View
                key={`empty-${index}`}
                style={{
                  width: '14.2857%',
                  height: 48,
                }}
              />
            );
          }

          const dateKey = makeDateKey(year, month, day);
          const hasSongs = (songsByDate[dateKey]?.length ?? 0) > 0;
          const isSelected = selectedDateKey === dateKey;
          const isToday = todayKey === dateKey;

          return (
            <Pressable
              key={dateKey}
              onPress={() => setSelectedDateKey(dateKey)}
              style={{
                width: '14.2857%',
                height: 48,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isSelected
                    ? colors.button
                    : isToday
                      ? colors.accentSoft
                      : 'transparent',
                  borderWidth: isToday && !isSelected ? 1 : 0,
                  borderColor: colors.accent,
                }}
              >
                <Text
                  style={{
                    color: isSelected ? colors.buttonText : colors.text,
                    fontSize: 12,
                    fontWeight: isSelected || isToday ? '700' : '400',
                  }}
                >
                  {day}
                </Text>
              </View>

              {hasSongs && (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 1,
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: colors.accent,
                  }}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Selected date details */}
      <View
        style={{
          marginTop: 24,
          padding: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
        }}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: 14,
            fontWeight: '700',
            marginBottom: 14,
          }}
        >
          {formatTaipeiDate(selectedDate)}
        </Text>

        {selectedSongs.length === 0 ? (
          <Text
            style={{
              color: colors.muted,
              fontSize: 12,
              lineHeight: 20,
            }}
          >
            No songs recorded on this day.
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {selectedSongs.map((song) => (
              <View
                key={song.id}
                style={{
                  width: 112,
                  marginRight: 12,
                }}
              >
                <Image
                  source={{ uri: song.coverUrl }}
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 8,
                    backgroundColor: colors.accentSoft,
                  }}
                />

                <Text
                  numberOfLines={1}
                  style={{
                    color: colors.text,
                    fontSize: 12,
                    fontWeight: '600',
                    marginTop: 8,
                  }}
                >
                  {song.title}
                </Text>

                <Text
                  numberOfLines={1}
                  style={{
                    color: colors.muted,
                    fontSize: 10,
                    marginTop: 4,
                  }}
                >
                  {song.artist}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
