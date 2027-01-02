import type { RoomSnapshot, SimEvent } from '@shared/types.js';

export type BgmTrackId =
  | 'peaceful'
  | 'field'
  | 'frontier'
  | 'exam'
  | 'boss'
  | 'finale_rain'
  | 'ending'
  | 'none';

export interface AudioPrefs {
  muted: boolean;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

const STORAGE_KEY = 'kl_audio_prefs';

const BGM_URLS: Record<Exclude<BgmTrackId, 'none'>, string> = {
  peaceful: './assets/audio/bgm_peaceful.mp3',
  field: './assets/audio/bgm_field.mp3',
  frontier: './assets/audio/bgm_frontier.mp3',
  exam: './assets/audio/bgm_exam.mp3',
  boss: './assets/audio/bgm_boss.mp3',
  finale_rain: './assets/audio/bgm_finale_rain.mp3',
  ending: './assets/audio/bgm_ending.mp3',
};

// Tracks currently bundled in public/assets/audio/ — added one by one so uncreated
// tracks cause zero 404 network requests and bundled tracks start synchronously on click.
const BUNDLED_BGM_TRACKS: ReadonlySet<Exclude<BgmTrackId, 'none'>> = new Set([
  'peaceful',
  'field',
  'frontier',
  'exam',
  'boss',
  'finale_rain',
  'ending',
]);

// D-major Celtic pentatonic scale (Hz) for musical XP crystal pickup climbs
const XP_SCALE_HZ = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98];

interface BgmSlot {
  trackId: Exclude<BgmTrackId, 'none'>;
  audio: HTMLAudioElement;
  gainNode: GainNode;
}

type AudioPrefsListener = (prefs: AudioPrefs) => void;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function loadPrefs(): AudioPrefs {
  const defaults: AudioPrefs = { muted: false, bgmVolume: 0.35, sfxVolume: 0.65 };
  if (typeof localStorage === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      bgmVolume: typeof parsed.bgmVolume === 'number' ? clamp01(parsed.bgmVolume) : defaults.bgmVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : defaults.sfxVolume,
    };
  } catch {
    return defaults;
  }
}

function savePrefs(prefs: AudioPrefs): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

/**
 * Organic fantasy Web Audio SFX synthesizer + 4-track lazy-loaded MP3 BGM crossfade engine.
 * - Soft acoustic/crystalline SFX blend naturally with Celtic/orchestral BGM.
 * - Master DynamicsCompressor + per-category cooldown throttling prevent ear fatigue in swarms.
 * - Ducks remote teammate's ordinary casts in 2P co-op while preserving key team alerts.
 * - Missing BGM .mp3 files are silently skipped (zero console errors) so tracks can be added 1 by 1.
 */
export class AudioBus {
  private prefs: AudioPrefs = loadPrefs();
  private listeners = new Set<AudioPrefsListener>();

  private ctx: AudioContext | null = null;
  private sfxMaster: GainNode | null = null;
  private bgmMaster: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private unlocked = false;

  // Event throttling & musical XP streak state
  private cooldowns = new Map<string, number>();
  private xpStreak = 0;
  private lastXpTime = 0;

  // BGM crossfade management
  private desiredTrack: BgmTrackId = 'peaceful';
  private activeSlot: BgmSlot | null = null;
  private bgmPlaying = false;

  // Snapshot edge-detection for ambient cues (water entry, partner downed/revived, boss channel, barrier shatter, end jingle)
  private lastPhase = '';
  private lastStageId = '';
  private prevInWater = false;
  private prevPartnerDowned = false;
  private prevBossChanneling = false;
  private prevBarrierBroken = false;

  public getPrefs(): AudioPrefs {
    return { ...this.prefs };
  }

  public isBgmPlaying(): boolean {
    return (
      this.bgmPlaying &&
      !this.prefs.muted &&
      this.prefs.bgmVolume > 0.001 &&
      Boolean(this.activeSlot && !this.activeSlot.audio.paused)
    );
  }

  public onChange(fn: AudioPrefsListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public setMuted(muted: boolean): void {
    if (this.prefs.muted === muted) return;
    this.prefs.muted = muted;
    savePrefs(this.prefs);
    this.applyMasterGains();
    this.notify();
    if (!muted) {
      this.unlock();
    }
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.prefs.muted);
    return this.prefs.muted;
  }

  public setBgmVolume(vol: number): void {
    this.prefs.bgmVolume = clamp01(vol);
    if (this.prefs.bgmVolume > 0 && this.prefs.muted) {
      this.prefs.muted = false;
    }
    savePrefs(this.prefs);
    this.applyMasterGains();
    this.notify();
    this.unlock();
  }

  public setSfxVolume(vol: number): void {
    this.prefs.sfxVolume = clamp01(vol);
    if (this.prefs.sfxVolume > 0 && this.prefs.muted) {
      this.prefs.muted = false;
    }
    savePrefs(this.prefs);
    this.applyMasterGains();
    this.notify();
    this.unlock();
  }

  private initContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;
      compressor.connect(this.ctx.destination);

      this.sfxMaster = this.ctx.createGain();
      this.sfxMaster.connect(compressor);

      this.bgmMaster = this.ctx.createGain();
      this.bgmMaster.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.applyMasterGains();
    }
    return true;
  }

  /** Attempts gentle autoplay on title screen load; silently defers to unlock() if browser blocks it. */
  public tryAutoplay(): void {
    if (this.prefs.muted || this.prefs.bgmVolume <= 0.001) return;
    if (!this.initContext() || !this.ctx) return;

    const startIfRunning = () => {
      if (this.ctx?.state !== 'running') return;
      this.unlocked = true;
      this.ensureBgmPlaying(this.desiredTrack);
    };

    if (this.ctx.state === 'running') {
      startIfRunning();
    } else if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => startIfRunning())
        .catch(() => {
          // Blocked by browser autoplay policy — unlock() will start BGM on first click/key
        });
    }
  }

  /** Must be called from a user gesture (pointerdown / keydown) to unlock browser audio cleanly. */
  public unlock(): void {
    if (!this.initContext() || !this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const wasUnlocked = this.unlocked;
    this.unlocked = true;
    if (
      !wasUnlocked ||
      (this.desiredTrack !== 'none' && (!this.activeSlot || this.activeSlot.audio.paused))
    ) {
      this.ensureBgmPlaying(this.desiredTrack);
    }
  }

  public playUiClick(): void {
    if (!this.canPlaySfx('ui_click', 0.035)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.032);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(g);
    g.connect(this.sfxMaster!);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public syncSnapshot(snap: RoomSnapshot, localPlayerId: string): void {
    // 1. Choose appropriate BGM track for current phase & stage
    let targetTrack: BgmTrackId = 'peaceful';
    if (snap.phase === 'PLAYING') {
      if (snap.stageId === 'stage_10_broken_barrier') {
        // Complete 2-phase climax audio arc: oppressive dry standoff ('boss') -> radiant torrential reversal ('finale_rain') on sky-barrier shatter!
        targetTrack = snap.barrierBroken ? 'finale_rain' : 'boss';
      } else if (snap.stageId === 'stage_9_exam_forest') {
        targetTrack = 'exam';
      } else if (snap.bossActive) {
        targetTrack = 'boss';
      } else if (
        snap.stageId === 'stage_5_canyon' ||
        snap.stageId === 'stage_6_dry_riverbed' ||
        snap.stageId === 'stage_7_fortress' ||
        snap.stageId === 'stage_8_frost_ruins'
      ) {
        targetTrack = 'frontier';
      } else {
        targetTrack = 'field';
      }
    } else if (snap.phase === 'GAME_OVER') {
      targetTrack = 'none';
    } else if (
      snap.phase === 'VICTORY' ||
      (snap.phase === 'CUTSCENE' && snap.cutscene?.scriptId === 'clear_exam_finale')
    ) {
      // Dedicated sunset acoustic finale theme flows seamlessly from epilogue dialogue through the sunset victory card
      targetTrack = 'ending';
    } else {
      // LOBBY, standard CUTSCENE, and STAGE_PREP gently play peaceful academy BGM
      targetTrack = 'peaceful';
    }

    if (targetTrack !== this.desiredTrack) {
      this.setBgmTrack(targetTrack);
    }

    // 2. Phase transition jingles & stage-change state resets
    if (snap.stageId !== this.lastStageId) {
      this.lastStageId = snap.stageId;
      this.prevBarrierBroken = false;
    }
    if (snap.phase !== this.lastPhase) {
      if (snap.phase === 'VICTORY') {
        this.playEndJingle(true);
      } else if (snap.phase === 'GAME_OVER') {
        this.playEndJingle(false);
      }
      this.lastPhase = snap.phase;
      this.prevInWater = false;
      this.prevPartnerDowned = false;
      this.prevBossChanneling = false;
      this.prevBarrierBroken = false;
    }

    if (snap.phase !== 'PLAYING') return;

    if (snap.barrierBroken && !this.prevBarrierBroken) {
      this.playBarrierShatterChord();
    }
    this.prevBarrierBroken = snap.barrierBroken;

    // 3. Ambient state-transition cues (Kanne water entry, 2P partner downed/revived, Boss channel)
    const localPlayer = snap.players.find((p) => p.id === localPlayerId) ?? snap.players[0];
    if (localPlayer && localPlayer.characterId === 'kanne') {
      if (localPlayer.inWaterSource && !this.prevInWater) {
        this.playWaterInfuseChime();
      }
      this.prevInWater = localPlayer.inWaterSource;
    }
    if (
      localPlayer &&
      !localPlayer.downed &&
      localPlayer.maxHp > 0 &&
      localPlayer.hp / localPlayer.maxHp <= 0.3
    ) {
      this.playLowHpHeartbeat();
    }

    const partner = snap.players.find((p) => p.id !== localPlayerId);
    if (partner) {
      if (partner.downed && !this.prevPartnerDowned) {
        this.playPartnerDownedAlert();
      } else if (!partner.downed && this.prevPartnerDowned) {
        this.playPartnerRevivedChord();
      }
      this.prevPartnerDowned = partner.downed;
    } else {
      this.prevPartnerDowned = false;
    }

    const boss = snap.enemies.find((e) => e.isBoss && e.hp > 0);
    const channeling = Boolean(boss && boss.channelTimer > 0);
    if (channeling && !this.prevBossChanneling) {
      this.playBossChannelWarning();
    }
    this.prevBossChanneling = channeling;
  }

  public setBgmTrack(track: BgmTrackId): void {
    this.desiredTrack = track;
    if (!this.unlocked) return;
    this.ensureBgmPlaying(track);
  }

  public handleEvents(events: readonly SimEvent[], localPlayerId?: string): void {
    if (!this.unlocked || !this.ctx || !this.sfxMaster || this.prefs.muted || this.prefs.sfxVolume <= 0.001) {
      return;
    }

    for (const ev of events) {
      const isRemotePlayer =
        'playerId' in ev && Boolean(localPlayerId) && ev.playerId !== localPlayerId;
      const duck = isRemotePlayer ? 0.35 : 1.0;

      switch (ev.type) {
        case 'skill_cast':
          this.playSkillCast(ev.skillId, duck);
          break;
        case 'damage':
          if (ev.isShatter) {
            this.playIceShatter(1.0);
          } else if (ev.isFreeze) {
            this.playIceFreeze(0.85);
          } else {
            this.playSoftHit(ev.element, 0.55);
          }
          break;
        case 'shatter':
          this.playIceShatter(0.95);
          break;
        case 'freeze':
          this.playIceFreeze(0.8);
          break;
        case 'pickup':
          if (ev.kind === 'herb') {
            this.playHerbHeal(duck);
          } else {
            this.playXpCrystal(duck);
          }
          break;
        case 'level_up':
          this.playLevelUpChord(isRemotePlayer ? 0.45 : 1.0);
          break;
        case 'player_hurt':
          if (ev.blocked) {
            this.playBarrierBlock(isRemotePlayer ? 0.5 : 1.0);
          } else {
            this.playPlayerHurt(isRemotePlayer ? 0.3 : 1.0);
          }
          break;
        case 'supply_collect':
          this.playSupplyCollect(0.95);
          break;
        case 'boss_stun':
          this.playBossGuardBreak();
          break;
        case 'enemy_death':
          if (ev.enemyType === 'frost_core') {
            this.playCoreShatter();
          } else if (
            ev.enemyType === 'boss_aqueduct' ||
            ev.enemyType === 'boss_frost_wyrm' ||
            ev.enemyType === 'boss_earth_mage'
          ) {
            this.playBossDefeatedChord();
          }
          break;
        case 'stage_clear':
          this.playStageClearChime();
          break;
        default:
          break;
      }
    }
  }

  // ==================== BGM CROSSFADE ENGINE ====================

  private ensureBgmPlaying(track: BgmTrackId): void {
    if (!this.ctx || !this.bgmMaster) return;

    if (track === 'none' || !BUNDLED_BGM_TRACKS.has(track)) {
      this.fadeOutActiveSlot(0.95);
      return;
    }

    if (this.activeSlot?.trackId === track) {
      if (this.activeSlot.audio.paused && !this.prefs.muted && this.prefs.bgmVolume > 0.001) {
        const slot = this.activeSlot;
        slot.audio
          .play()
          .then(() => {
            if (this.activeSlot === slot) {
              this.bgmPlaying = true;
              this.notify();
            }
          })
          .catch(() => {
            if (this.activeSlot === slot) {
              this.bgmPlaying = false;
              this.notify();
            }
          });
      }
      return;
    }

    // Do not download BGM audio bytes while muted or BGM volume is 0%
    if (this.prefs.muted || this.prefs.bgmVolume <= 0.001) {
      this.fadeOutActiveSlot(0.5);
      return;
    }

    this.startBgmTrack(track);
  }

  private startBgmTrack(track: Exclude<BgmTrackId, 'none'>): void {
    if (!this.ctx || !this.bgmMaster) return;
    if (this.activeSlot?.trackId === track) return;

    const isSuddenRainReversal = track === 'finale_rain';
    this.fadeOutActiveSlot(isSuddenRainReversal ? 0.45 : 1.1);

    const audio = new Audio(BGM_URLS[track]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';

    const src = this.ctx.createMediaElementSource(audio);
    const gainNode = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(1.0, now + (isSuddenRainReversal ? 0.25 : 1.2));

    src.connect(gainNode);
    gainNode.connect(this.bgmMaster);

    const slot: BgmSlot = { trackId: track, audio, gainNode };
    this.activeSlot = slot;

    if (!this.prefs.muted && this.prefs.bgmVolume > 0.001) {
      audio
        .play()
        .then(() => {
          if (this.activeSlot === slot) {
            this.bgmPlaying = true;
            this.notify();
          }
        })
        .catch(() => {
          if (this.activeSlot === slot) {
            this.bgmPlaying = false;
            this.notify();
          }
        });
    }
  }

  private fadeOutActiveSlot(fadeSec: number): void {
    const prev = this.activeSlot;
    if (!prev || !this.ctx) return;
    this.activeSlot = null;
    if (this.bgmPlaying) {
      this.bgmPlaying = false;
      this.notify();
    }

    const now = this.ctx.currentTime;
    try {
      prev.gainNode.gain.cancelScheduledValues(now);
      prev.gainNode.gain.setValueAtTime(Math.max(0.0001, prev.gainNode.gain.value), now);
      prev.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // ignore
    }

    window.setTimeout(() => {
      try {
        prev.audio.pause();
        prev.audio.removeAttribute('src');
        prev.audio.load();
        prev.gainNode.disconnect();
      } catch {
        // ignore
      }
    }, Math.round(fadeSec * 1000) + 120);
  }

  // ==================== ORGANIC FANTASY SFX SYNTHESIZERS ====================

  private canPlaySfx(key: string, cooldownSec: number): boolean {
    if (!this.unlocked || !this.ctx || !this.sfxMaster) return false;
    if (this.prefs.muted || this.prefs.sfxVolume <= 0.001) return false;
    const now = this.ctx.currentTime;
    const last = this.cooldowns.get(key) ?? -999;
    if (now - last < cooldownSec) return false;
    this.cooldowns.set(key, now);
    return true;
  }

  private playSkillCast(skillId: string, duck: number): void {
    switch (skillId) {
      case 'water_bolt': {
        if (!this.canPlaySfx('cast_water', 0.085)) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520 + Math.random() * 60, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.09);
        g.gain.setValueAtTime(0.14 * duck, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        osc.connect(g);
        g.connect(this.sfxMaster!);
        osc.start(t);
        osc.stop(t + 0.11);
        this.playFilteredNoise(0.065, 1100, 2.2, 0.05 * duck);
        break;
      }
      case 'tidal_orb': {
        if (!this.canPlaySfx('cast_tidal', 0.16)) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(210, t);
        osc.frequency.exponentialRampToValueAtTime(68, t + 0.24);
        g.gain.setValueAtTime(0.24 * duck, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        osc.connect(g);
        g.connect(this.sfxMaster!);
        osc.start(t);
        osc.stop(t + 0.28);
        this.playFilteredNoise(0.22, 680, 1.1, 0.14 * duck);
        break;
      }
      case 'ice_arrow': {
        if (!this.canPlaySfx('cast_ice', 0.085)) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1420 + Math.random() * 90, t);
        osc.frequency.exponentialRampToValueAtTime(860, t + 0.075);
        g.gain.setValueAtTime(0.1 * duck, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
        osc.connect(g);
        g.connect(this.sfxMaster!);
        osc.start(t);
        osc.stop(t + 0.09);
        this.playFilteredNoise(0.055, 3400, 2.8, 0.04 * duck);
        break;
      }
      case 'frost_nova': {
        if (!this.canPlaySfx('cast_nova', 0.18)) return;
        this.playBellNote(1174.66, 0.34, 0.12 * duck);
        this.playBellNote(1760.0, 0.28, 0.08 * duck, 0.03);
        this.playFilteredNoise(0.24, 2400, 1.5, 0.11 * duck);
        break;
      }
      case 'icicle_drop': {
        if (!this.canPlaySfx('cast_icicle', 0.15)) return;
        this.playBellNote(1567.98, 0.2, 0.13 * duck);
        this.playFilteredNoise(0.14, 1800, 1.6, 0.1 * duck);
        break;
      }
      case 'zoltraak': {
        if (!this.canPlaySfx('cast_zoltraak', 0.095)) return;
        const ctx = this.ctx!;
        const t = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(980, t);
        osc1.frequency.exponentialRampToValueAtTime(520, t + 0.14);
        osc2.frequency.setValueAtTime(1470, t);
        osc2.frequency.exponentialRampToValueAtTime(780, t + 0.14);
        g.gain.setValueAtTime(0.14 * duck, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc1.connect(g);
        osc2.connect(g);
        g.connect(this.sfxMaster!);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.17);
        osc2.stop(t + 0.17);
        break;
      }
      default:
        break;
    }
  }

  private playSoftHit(element: string, duck: number): void {
    if (!this.canPlaySfx('hit', 0.065)) return;
    const freq = element === 'ice' ? 760 : element === 'water' ? 390 : 540;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq + Math.random() * 50, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.045);
    g.gain.setValueAtTime(0.07 * duck, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    osc.connect(g);
    g.connect(this.sfxMaster!);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  private playIceFreeze(duck: number): void {
    if (!this.canPlaySfx('freeze', 0.07)) return;
    this.playBellNote(1760, 0.18, 0.12 * duck);
    this.playBellNote(2349.32, 0.22, 0.09 * duck, 0.025);
  }

  private playIceShatter(duck: number): void {
    if (!this.canPlaySfx('shatter', 0.07)) return;
    this.playBellNote(2093.0, 0.16, 0.14 * duck);
    this.playBellNote(2793.83, 0.2, 0.11 * duck, 0.02);
    this.playBellNote(3520.0, 0.14, 0.08 * duck, 0.045);
    this.playFilteredNoise(0.11, 4600, 1.8, 0.12 * duck);
  }

  private playXpCrystal(duck: number): void {
    if (!this.canPlaySfx('xp', 0.045)) return;
    const now = this.ctx!.currentTime;
    if (now - this.lastXpTime > 0.55) {
      this.xpStreak = 0;
    } else {
      this.xpStreak = Math.min(XP_SCALE_HZ.length - 1, this.xpStreak + 1);
    }
    this.lastXpTime = now;
    const hz = XP_SCALE_HZ[this.xpStreak];
    this.playBellNote(hz, 0.16, 0.1 * duck);
  }

  private playHerbHeal(duck: number): void {
    if (!this.canPlaySfx('herb', 0.12)) return;
    this.playBellNote(587.33, 0.22, 0.12 * duck);
    this.playBellNote(880.0, 0.3, 0.12 * duck, 0.07);
  }

  private playLevelUpChord(duck: number): void {
    if (!this.canPlaySfx('level_up', 0.25)) return;
    // Radiant D-major Celtic harp arpeggio
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((hz, idx) => {
      this.playBellNote(hz, 0.45, 0.14 * duck, idx * 0.065);
    });
  }

  private playBarrierBlock(duck: number): void {
    if (!this.canPlaySfx('barrier_block', 0.12)) return;
    this.playBellNote(739.99, 0.28, 0.18 * duck);
    this.playBellNote(1108.73, 0.32, 0.14 * duck, 0.02);
    this.playBellNote(1479.98, 0.26, 0.1 * duck, 0.045);
  }

  private playPlayerHurt(duck: number): void {
    if (!this.canPlaySfx('player_hurt', 0.12)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.16);
    g.gain.setValueAtTime(0.24 * duck, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxMaster!);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  private playSupplyCollect(duck: number): void {
    if (!this.canPlaySfx('supply', 0.2)) return;
    const notes = [659.25, 880.0, 1318.51];
    notes.forEach((hz, i) => this.playBellNote(hz, 0.36, 0.14 * duck, i * 0.055));
  }

  private playWaterInfuseChime(): void {
    if (!this.canPlaySfx('water_infuse', 0.8)) return;
    this.playBellNote(523.25, 0.28, 0.09);
    this.playBellNote(783.99, 0.34, 0.08, 0.06);
  }

  private playLowHpHeartbeat(): void {
    if (!this.canPlaySfx('low_hp_heartbeat', 0.95)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const beat = (delay: number, startHz: number, endHz: number, vol: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, t + delay);
      osc.frequency.exponentialRampToValueAtTime(endHz, t + delay + 0.12);
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.linearRampToValueAtTime(vol, t + delay + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.14);
      osc.connect(g);
      g.connect(this.sfxMaster!);
      osc.start(t + delay);
      osc.stop(t + delay + 0.15);
    };
    beat(0, 68, 42, 0.14);
    beat(0.18, 58, 36, 0.1);
  }

  private playCoreShatter(): void {
    if (!this.canPlaySfx('core_shatter', 0.15)) return;
    this.playBellNote(1318.51, 0.4, 0.19);
    this.playBellNote(1975.53, 0.45, 0.15, 0.03);
    this.playBellNote(2637.02, 0.38, 0.12, 0.06);
    this.playFilteredNoise(0.22, 3200, 1.3, 0.18);
  }

  private playBossGuardBreak(): void {
    if (!this.canPlaySfx('boss_stun', 0.25)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.35);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(g);
    g.connect(this.sfxMaster!);
    osc.start(t);
    osc.stop(t + 0.4);
    this.playBellNote(880, 0.4, 0.15, 0.03);
    this.playBellNote(1318.51, 0.45, 0.14, 0.08);
  }

  private playBossChannelWarning(): void {
    if (!this.canPlaySfx('boss_channel', 1.0)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t);
    osc.frequency.setValueAtTime(146.83, t); // D3 cello/horn warning
    osc.frequency.linearRampToValueAtTime(138.59, t + 0.55);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxMaster!);
    osc.start(t);
    osc.stop(t + 0.68);
  }

  private playBossDefeatedChord(): void {
    if (!this.canPlaySfx('boss_dead', 0.5)) return;
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((hz, i) => this.playBellNote(hz, 0.9, 0.15, i * 0.08));
  }

  private playBarrierShatterChord(): void {
    if (!this.canPlaySfx('barrier_shatter', 0.8)) return;
    // High crystalline dome shatter shimmer + resonant downpour thunder roll
    const crystalNotes = [1760.0, 1479.98, 1318.51, 1174.66, 880.0, 1479.98];
    crystalNotes.forEach((hz, i) => this.playBellNote(hz, 0.65, 0.14, i * 0.045));
    this.playFilteredNoise(0.32, 3600, 1.4, 0.14);
    this.playFilteredNoise(0.34, 240, 0.8, 0.22);
  }

  private playStageClearChime(): void {
    if (!this.canPlaySfx('stage_clear', 0.6)) return;
    const notes = [587.33, 659.25, 880.0, 1174.66];
    notes.forEach((hz, i) => this.playBellNote(hz, 0.55, 0.13, i * 0.08));
  }

  private playPartnerDownedAlert(): void {
    if (!this.canPlaySfx('partner_down', 0.8)) return;
    this.playBellNote(659.25, 0.25, 0.18);
    this.playBellNote(493.88, 0.35, 0.18, 0.16);
  }

  private playPartnerRevivedChord(): void {
    if (!this.canPlaySfx('partner_revived', 0.8)) return;
    const notes = [440.0, 587.33, 739.99, 880.0];
    notes.forEach((hz, i) => this.playBellNote(hz, 0.5, 0.15, i * 0.06));
  }

  private playEndJingle(victory: boolean): void {
    if (!this.canPlaySfx('end_jingle', 0.8)) return;
    const notes = victory
      ? [293.66, 440.0, 587.33, 739.99, 1174.66]
      : [440.0, 392.0, 349.23, 293.66];
    notes.forEach((hz, i) => this.playBellNote(hz, 0.85, 0.14, i * 0.13));
  }

  // ==================== LOW-LEVEL SYNTH PRIMITIVES ====================

  private playBellNote(freq: number, duration: number, volume: number, delay = 0): void {
    if (!this.ctx || !this.sfxMaster) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const g = ctx.createGain();
    const gOver = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    gOver.gain.setValueAtTime(0.0001, t);
    gOver.gain.linearRampToValueAtTime(volume * 0.25, t + 0.006);
    gOver.gain.exponentialRampToValueAtTime(0.0001, t + duration * 0.45);

    osc.connect(g);
    overtone.connect(gOver);
    g.connect(this.sfxMaster);
    gOver.connect(this.sfxMaster);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + duration + 0.02);
    overtone.stop(t + duration * 0.5 + 0.02);
  }

  private playFilteredNoise(duration: number, centerHz: number, q: number, volume: number): void {
    if (!this.ctx || !this.sfxMaster || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerHz, t);
    filter.Q.setValueAtTime(q, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxMaster);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private applyMasterGains(): void {
    if (!this.ctx || !this.sfxMaster || !this.bgmMaster) return;
    const now = this.ctx.currentTime;
    const sfxTarget = this.prefs.muted ? 0 : this.prefs.sfxVolume;
    const bgmTarget = this.prefs.muted ? 0 : this.prefs.bgmVolume;
    this.sfxMaster.gain.setTargetAtTime(sfxTarget, now, 0.02);
    this.bgmMaster.gain.setTargetAtTime(bgmTarget, now, 0.04);
  }

  private notify(): void {
    const snap = this.getPrefs();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }
}
