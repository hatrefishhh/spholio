import { mockAlbums, type MusicAlbum } from './album-mock-data';

export type { MusicAlbum } from './album-mock-data';

export function searchAlbums(query: string): MusicAlbum[] {
  const keyword = query.trim().toLowerCase();

  if (!keyword) {
    return mockAlbums;
  }

  return mockAlbums.filter((album) => {
    const matchTitle = album.title.toLowerCase().includes(keyword);
    const matchArtist = album.artistNames.some((artist) =>
      artist.toLowerCase().includes(keyword)
    );

    return matchTitle || matchArtist;
  });
}

export function getAllAlbums(): MusicAlbum[] {
  return mockAlbums;
}
