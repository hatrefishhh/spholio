import { JPOP_ROOM } from './jpopRoom';
import { KPOP_ROOM } from './kpopRoom';
import { ROCK_ROOM } from './rockRoom';
import type { RoomDefinition } from './types';

// The rooms of GenreRoom. A listened artist counts toward a room when one of
// their genres (MusicBrainz tags, see music-api/artist-genres.ts) contains one
// of the room's keywords, or when ARTIST_ROOMS below names them (an artist can
// count toward more than one room). Each room unlocks after `unlockSeconds` of
// listening to its artists.

export type RoomId = 'band' | 'kpop' | 'jpop';

export type RoomEntry = {
  id: RoomId;
  /** label on the switcher */
  label: string;
  /** what the listening time counts, for the stats panel */
  genreLabel: string;
  keywords: string[];
  unlockSeconds: number;
  /** null: the room is not built yet */
  definition: RoomDefinition | null;
};

export const ROOM_UNLOCK_SECONDS = 15 * 60;

export const ROOMS: RoomEntry[] = [
  {
    id: 'band',
    label: 'band room',
    genreLabel: 'rock, band & indie',
    keywords: ['rock', 'band', 'indie'],
    unlockSeconds: ROOM_UNLOCK_SECONDS,
    definition: ROCK_ROOM,
  },
  {
    id: 'kpop',
    label: 'kpop room',
    genreLabel: 'K-pop',
    keywords: ['k-pop', 'kpop', 'k-rap', 'korean'],
    unlockSeconds: ROOM_UNLOCK_SECONDS,
    definition: KPOP_ROOM,
  },
  {
    id: 'jpop',
    label: 'jpop room',
    genreLabel: 'J-pop',
    keywords: ['j-pop', 'jpop', 'j-rock', 'j-rap', 'japanese', 'anime'],
    unlockSeconds: ROOM_UNLOCK_SECONDS,
    definition: JPOP_ROOM,
  },
];

// Artists whose rooms are set by hand: for bands MusicBrainz has no tags for,
// or tags that miss the mark. Keys are the artist's name as Spotify gives it,
// in lower case. These rooms are added to the ones found from tags.
export const ARTIST_ROOMS: Record<string, RoomId[]> = {
  'deca joins': ['band'],
  billyrrom: ['band', 'jpop'],
};

export const roomsForGenres = (genres: string[]) =>
  ROOMS.filter((room) =>
    genres.some((genre) => room.keywords.some((keyword) => genre.toLowerCase().includes(keyword)))
  ).map((room) => room.id);

/** The rooms an artist counts toward: from their genres, plus ARTIST_ROOMS. */
export const roomsForArtist = (name: string, genres: string[]): RoomId[] => {
  const rooms = new Set<RoomId>([...roomsForGenres(genres), ...(ARTIST_ROOMS[name.trim().toLowerCase()] ?? [])]);
  return ROOMS.filter((room) => rooms.has(room.id)).map((room) => room.id);
};
