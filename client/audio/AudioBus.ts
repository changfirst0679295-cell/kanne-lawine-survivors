import type { SimEvent } from '@shared/types.js';

/**
 * Clean audio hook interface. Music & SFX are intentionally deferred in MVP;
 * later milestones can wire Web Audio chiptune synths or audio files here
 * without modifying simulation or renderer code.
 */
export class AudioBus {
  public enabled = false;

  public handleEvents(_events: readonly SimEvent[]): void {
    if (!this.enabled) return;
    // Future: trigger SFX for water splash, ice freeze, shatter, level-up, hit, etc.
  }

  public setBgmTrack(_track: 'lobby' | 'battle' | 'prep' | 'cutscene' | 'none'): void {
    if (!this.enabled) return;
    // Future: crossfade chiptune BGM tracks
  }
}
