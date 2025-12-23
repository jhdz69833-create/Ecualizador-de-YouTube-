
import { Preset, Track } from './types';

export const EQ_PRESETS: Preset[] = [
  { id: 'flat', name: 'Flat', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass-boost', name: 'Bass Boost', bands: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0] },
  { id: 'rock', name: 'Rock', bands: [4, 3, 2, -1, -2, -1, 1, 2, 3, 4] },
  { id: 'pop', name: 'Pop', bands: [-2, -1, 0, 2, 4, 4, 2, 0, -1, -2] },
  { id: 'jazz', name: 'Jazz', bands: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3] },
  { id: 'electronic', name: 'Electronic', bands: [5, 4, 0, -2, -2, 0, 2, 4, 5, 6] },
  { id: 'vocal', name: 'Vocal Boost', bands: [-2, -3, -3, 0, 3, 4, 4, 3, 0, -1] },
];

export const DEMO_TRACKS: Track[] = [
  {
    id: '1',
    title: 'Midnight City',
    artist: 'Future Waves',
    cover: 'https://picsum.photos/seed/music1/400/400',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  },
  {
    id: '2',
    title: 'Cyberpunk Dreams',
    artist: 'Neon Nights',
    cover: 'https://picsum.photos/seed/music2/400/400',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
  },
  {
    id: '3',
    title: 'Golden Hour',
    artist: 'Lo-Fi Chill',
    cover: 'https://picsum.photos/seed/music3/400/400',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3'
  }
];
