
export type VisualizerMode = 
  | 'bars' | 'oscilloscope' | 'fire' | 'dots' | 'matrix' | 'rainbow' | 'spectrograph' | 'circles' // 2D styles
  | '3d-city' | '3d-tunnel' | '3d-nebula' | '3d-vortex' | '3d-terrain' | '3d-grid' | '3d-cubes' | '3d-dna'; // 3D styles

export type VisualizerDimension = '2D' | '3D';

export interface SongMetadata {
  title: string;
  artist: string;
}

export interface PlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  mode: 'file';
  sourceUrl: string | null;
  file: File | null;
}
