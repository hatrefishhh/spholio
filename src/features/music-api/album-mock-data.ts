
export interface MusicAlbum {
  id: string;
  title: string;
  artistNames: string[];
  artworkUrl: string | null;
  releaseDate: string;
  totalTracks: number;
}

export const mockAlbums: MusicAlbum[] = [
  {
    id: 'album-001',
    title: 'The Dark Side of the Moon',
    artistNames: ['Pink Floyd'],
    artworkUrl: null,
    releaseDate: '1973-03-01',
    totalTracks: 10,
  },
  {
    id: 'album-002',
    title: 'Random Access Memories',
    artistNames: ['Daft Punk'],
    artworkUrl: null,
    releaseDate: '2013-05-17',
    totalTracks: 13,
  },
  {
    id: 'album-003',
    title: 'In Rainbows',
    artistNames: ['Radiohead'],
    artworkUrl: null,
    releaseDate: '2007-10-10',
    totalTracks: 10,
  },
  {
    id: 'album-004',
    title: '1989',
    artistNames: ['Taylor Swift'],
    artworkUrl: null,
    releaseDate: '2014-10-27',
    totalTracks: 13,
  },
  {
    id: 'album-005',
    title: 'Abbey Road',
    artistNames: ['The Beatles'],
    artworkUrl: null,
    releaseDate: '1969-09-26',
    totalTracks: 17,
  },
];
