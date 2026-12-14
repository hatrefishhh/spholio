import { supabase } from '../../../lib/supabase';

// Spotify artist details (photo and genres) looked up by name through the
// `spotify-connect` edge function's `artist-images` action.
// Shared by Profile (Fav Artist photos) and GenreRoom (room unlocks). Results
// are kept on the device (localStorage, backed by expo-sqlite), so each artist
// is searched on Spotify only once.

export type ArtistInfo = {
  id: string;
  name: string;
  images: { url: string }[];
  genres: string[];
};

// The edge function accepts up to 3 names per call; a few calls run at once.
const BATCH_SIZE = 3;
const PARALLEL_CALLS = 4;
const STORAGE_KEY = 'spholio.spotifyArtists.v1';

const keyOf = (name: string) => name.trim().toLowerCase();

function readStored(): Map<string, ArtistInfo> {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return new Map(raw ? (JSON.parse(raw) as [string, ArtistInfo][]) : []);
  } catch {
    return new Map();
  }
}

function writeStored() {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(Array.from(cache.entries())));
  } catch {
    // Storage is a convenience: without it artists are looked up again next time.
  }
}

const cache = readStored();

async function fetchBatch(batch: string[]) {
  const { data, error } = await supabase.functions.invoke('spotify-connect', {
    body: { action: 'artist-images', names: batch },
  });

  if (error) {
    // Leave these out of the cache so the next load tries again.
    console.warn('Spotify artist lookup failed:', error.message);
    return;
  }

  for (const artist of (data?.artists ?? []) as ArtistInfo[]) {
    cache.set(keyOf(artist.name), {
      id: artist.id,
      name: artist.name,
      images: artist.images ?? [],
      genres: artist.genres ?? [],
    });
  }
}

export async function lookupArtists(names: string[]): Promise<Map<string, ArtistInfo>> {
  const wanted = Array.from(new Map(names.filter((n) => n.trim()).map((n) => [keyOf(n), n.trim()])).values());
  const missing = wanted.filter((name) => !cache.has(keyOf(name)));

  const batches: string[][] = [];
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    batches.push(missing.slice(i, i + BATCH_SIZE));
  }
  for (let i = 0; i < batches.length; i += PARALLEL_CALLS) {
    await Promise.all(batches.slice(i, i + PARALLEL_CALLS).map(fetchBatch));
  }
  if (missing.length > 0) writeStored();

  const found = new Map<string, ArtistInfo>();
  for (const name of wanted) {
    const info = cache.get(keyOf(name));
    if (info) found.set(keyOf(name), info);
  }
  return found;
}

// Listening sessions store several artists as "A, B": split and trim them.
export function splitArtists(artistName: string | null | undefined) {
  return (artistName ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
}
