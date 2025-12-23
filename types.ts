
export interface Band {
  frequency: number;
  gain: number;
  label: string;
}

export interface Preset {
  id: string;
  name: string;
  bands: number[]; // Gain values for the 10 bands
  isCustom?: boolean;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  cover: string;
  url: string;
}

export const FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
