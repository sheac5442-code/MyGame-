import type { BeatSpec } from '../scriptCompiler';

export interface EpisodeEnhancementEntry {
  cp1Extra: BeatSpec[];
  cp2Extra?: BeatSpec[];
}

export type EpisodeEnhancementMap = Record<string, EpisodeEnhancementEntry>;
