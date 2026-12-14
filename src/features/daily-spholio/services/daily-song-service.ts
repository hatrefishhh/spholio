
import Storage from 'expo-sqlite/kv-store';

import type { DailySong } from '@/features/daily-spholio/types';

// 本機儲存使用的唯一 Key
const STORAGE_KEY = 'daily-spholio-songs-v1';

// 日期對應歌曲清單
export type DailySongStore = Record<string, DailySong[]>;

/**
 * 取得台灣時區的日期
 * 格式：YYYY-MM-DD
 */
export function getTaipeiDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

/**
 * 顯示台灣時區的日期
 */
export function formatTaipeiDate(date: Date = new Date()): string {
  // e.g. "Saturday, December 12"
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(date);
}

/**
 * 讀取全部每日歌曲資料
 */
export async function getAllDailySongs(): Promise<DailySongStore> {
  try {
    const savedData = await Storage.getItem(STORAGE_KEY);

    if (!savedData) {
      return {};
    }

    const parsedData: unknown = JSON.parse(savedData);

    if (
      typeof parsedData !== 'object' ||
      parsedData === null ||
      Array.isArray(parsedData)
    ) {
      return {};
    }

    return parsedData as DailySongStore;
  } catch (error) {
    console.error('Failed to load daily songs:', error);
    return {};
  }
}

/**
 * 讀取指定日期的歌曲
 */
export async function getDailySongs(
  dateKey: string
): Promise<DailySong[]> {
  const allSongs = await getAllDailySongs();

  return allSongs[dateKey] ?? [];
}

/**
 * 儲存指定日期的歌曲
 */
export async function saveDailySongs(
  dateKey: string,
  songs: DailySong[]
): Promise<void> {
  const allSongs = await getAllDailySongs();

  allSongs[dateKey] = songs;

  await Storage.setItem(
    STORAGE_KEY,
    JSON.stringify(allSongs)
  );
}
