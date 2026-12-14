// Artist genres from MusicBrainz, now that Spotify no longer returns them.
//
// MusicBrainz is free and needs no key, but allows about one request per
// second per device and answers 503 ("busy") when asked faster. So lookups run
// one at a time, spaced out, with a few retries; each answer is kept on the
// device (localStorage, backed by expo-sqlite), so an artist is looked up once.
// The app calls MusicBrainz directly: no edge function, and each phone has its
// own rate limit.

const API = 'https://musicbrainz.org/ws/2/artist';
// MusicBrainz asks every app to name itself and give a contact.
const USER_AGENT = 'Spholio/1.0 ( https://github.com/hatrefishhh/spholio )';
const STORAGE_KEY = 'spholio.artistGenres.v1';

// Spacing between requests, and how long to wait after a "busy" answer.
// (Tested: at 1.2 s apart MusicBrainz still answered "busy" often.)
const GAP_MS = 2000;
const BUSY_WAIT_MS = 4000;
const BUSY_RETRIES = 4;
// A search hit counts only when MusicBrainz is this sure it is the artist.
const MIN_SCORE = 90;
// Tags kept per artist, most used first.
const MAX_TAGS = 10;
// An artist with no tags yet is looked up again after this long.
const RETRY_EMPTY_MS = 7 * 24 * 60 * 60 * 1000;

type Entry = { tags: string[]; at: number };

const keyOf = (name: string) => name.trim().toLowerCase();

function readStored(): Map<string, Entry> {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return new Map(raw ? (JSON.parse(raw) as [string, Entry][]) : []);
  } catch {
    return new Map();
  }
}

const cache = readStored();

function writeStored() {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(Array.from(cache.entries())));
  } catch {
    // Storage is a convenience: without it artists are looked up again next time.
  }
}

/** The artist's MusicBrainz tags, or undefined if not looked up yet (or due again). */
export function cachedGenres(name: string): string[] | undefined {
  const entry = cache.get(keyOf(name));
  if (!entry) return undefined;
  if (entry.tags.length === 0 && Date.now() - entry.at > RETRY_EMPTY_MS) return undefined;
  return entry.tags;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// One request at a time across the whole app, at least GAP_MS apart.
let lastRequestAt = 0;
let queue: Promise<unknown> = Promise.resolve();

function paced<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await task();
    } finally {
      lastRequestAt = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

type SearchResult = {
  artists?: {
    name: string;
    score: number;
    tags?: { name: string; count: number }[];
  }[];
};

// Searches by name (aliases included, so "Fujii Kaze" finds 藤井風).
// Returns null when MusicBrainz could not answer, so the artist is tried again later.
async function searchTags(name: string): Promise<string[] | null> {
  const phrase = `"${name.trim().replace(/[\\"]/g, '\\$&')}"`;
  const url = `${API}?query=${encodeURIComponent(phrase)}&fmt=json&limit=3`;

  for (let attempt = 0; attempt <= BUSY_RETRIES; attempt++) {
    let response: Response;
    try {
      response = await paced(() =>
        fetch(url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } })
      );
    } catch {
      return null;
    }

    if (response.status === 503) {
      await sleep(BUSY_WAIT_MS);
      continue;
    }
    if (!response.ok) return null;

    const data = (await response.json()) as SearchResult;
    const best = data.artists?.[0];
    if (!best || best.score < MIN_SCORE) return [];

    return (best.tags ?? [])
      .slice()
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_TAGS)
      .map((tag) => tag.name.toLowerCase());
  }

  return null;
}

/**
 * Looks up the artists that have no cached genres, one by one (most important
 * first: pass them in that order). `onProgress` runs after each artist;
 * `isCancelled` stops the run between artists (the rest wait for next time).
 */
export async function fetchGenres(
  names: string[],
  onProgress: (done: number) => void,
  isCancelled: () => boolean
) {
  let done = 0;

  for (const name of names) {
    if (isCancelled()) return;

    if (cachedGenres(name) === undefined) {
      const tags = await searchTags(name);
      if (tags !== null) {
        cache.set(keyOf(name), { tags, at: Date.now() });
        writeStored();
      }
    }

    done += 1;
    onProgress(done);
  }
}
