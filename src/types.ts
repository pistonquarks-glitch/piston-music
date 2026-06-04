export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  path: string;
  cover: string;
  origin: "Local" | "Web";
  bitrate: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
}

export interface EqualizerSettings {
  bands: { frequency: number; gain: number }[];
  preset: string;
}

export interface PlayerState {
  isPlaying: boolean;
  currentTrack: Track | null;
  volume: number;
  progress: number;
  shuffle: boolean;
  repeat: "none" | "one" | "all";
  equalizer: EqualizerSettings;
}
