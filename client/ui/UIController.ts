import {
  CHARACTER_LIST,
  getBossManaExhaustion,
  getKanneWaterEmpowerBonus,
} from '@shared/config/characters.js';
import { CUTSCENES } from '@shared/config/cutscenes.js';
import { SKILLS, getLearnableSkillsForCharacter, getSkillUpgradeRequirement } from '@shared/config/skills.js';
import { INITIAL_STAGE_ID, PRACTICE_STAGE_PRESETS, STAGE_ORDER, STAGES } from '@shared/config/stages.js';
import { STAT_LIST, getStatUpgradeCost } from '@shared/config/stats.js';
import {
  MAX_SKILL_LEVEL,
  MAX_SKILL_SLOTS,
  type ClientCommand,
  type PlayerState,
  type RoomSnapshot,
} from '@shared/types.js';
import { getSpriteAtlas } from '../art/sprites.js';
import type { AudioBus } from '../audio/AudioBus.js';
import {
  getCharacterText,
  getCutsceneText,
  getLocale,
  getQuickPerkText,
  getSkillText,
  getStageBossName,
  getStageName,
  getStatText,
  getUiStrings,
  localizeBanner,
  localizeHint,
  onLocaleChange,
  renderLangToggleButton,
  toggleLocale,
} from '../i18n.js';
import { CoopConnectError, type WsConnectOptions } from '../transport/WsTransport.js';

export interface CoopUiActions {
  connectCoop: (options: WsConnectOptions) => Promise<void>;
  leaveCoop: () => void;
  defaultServerUrl: string;
  initialRoomCode?: string;
  openCoopOnBoot?: boolean;
}

export interface SessionContext {
  localPlayerId: string;
  roomCode: string | null;
  serverUrl?: string;
  notice?: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class UIController {
  private readonly root: HTMLElement;
  private readonly sendCmd: (cmd: ClientCommand) => void;
  private readonly coopActions: CoopUiActions;
  private readonly audio: AudioBus;
  private readonly atlas = getSpriteAtlas();

  private localPlayerId: string;
  private roomCode: string | null = null;
  private activeServerUrl: string;
  private lobbyNotice: string | null = null;

  private overlayEl: HTMLElement;
  private hudEl: HTMLElement;
  private modalEl: HTMLElement;
  private audioPopoverEl!: HTMLElement;
  private audioPopoverOpen = false;

  // Cached HUD element refs for flicker-free 30Hz updates
  private hudHpFill!: HTMLElement;
  private hudHpText!: HTMLElement;
  private hudXpFill!: HTMLElement;
  private hudLvText!: HTMLElement;
  private hudSpText!: HTMLElement;
  private hudApText!: HTMLElement;
  private hudKillsLabel!: HTMLElement;
  private hudPortrait!: HTMLImageElement;
  private hudCharName!: HTMLElement;
  private hudWaterBadge!: HTMLElement;
  private hudRushBadge!: HTMLElement;
  private hudPartnerCard!: HTMLElement;
  private hudPartnerPortrait!: HTMLImageElement;
  private hudPartnerName!: HTMLElement;
  private hudPartnerLv!: HTMLElement;
  private hudPartnerHpFill!: HTMLElement;
  private hudPartnerHpText!: HTMLElement;
  private hudPartnerState!: HTMLElement;
  private hudStageBox!: HTMLElement;
  private hudStageName!: HTMLElement;
  private hudTimerCaption!: HTMLElement;
  private hudTimer!: HTMLElement;
  private hudFloodBadge!: HTMLElement;
  private hudKills!: HTMLElement;
  private hudBossWrap!: HTMLElement;
  private hudBossName!: HTMLElement;
  private hudBossPhase!: HTMLElement;
  private hudBossMana!: HTMLElement;
  private hudBossTickLow!: HTMLElement;
  private hudBossFill!: HTMLElement;
  private hudBossHpText!: HTMLElement;
  private hudBossShieldTrack!: HTMLElement;
  private hudBossShieldFill!: HTMLElement;
  private hudBossShieldText!: HTMLElement;
  private hudEliteWrap!: HTMLElement;
  private hudEliteTitle!: HTMLElement;
  private hudEliteFill!: HTMLElement;
  private hudBanner!: HTMLElement;
  private hudBannerTitle!: HTMLElement;
  private hudBannerSub!: HTMLElement;
  private hudHint!: HTMLElement;
  private hudHintToggleBtn!: HTMLButtonElement;
  private hudLobbyBtn!: HTMLButtonElement;
  private hudLangBtn!: HTMLButtonElement;
  private hudAudioBtn!: HTMLButtonElement;
  private hudPingBadge!: HTMLElement;
  private hudSkills!: HTMLElement;
  private hudQuickPerks!: HTMLElement;

  private lastSnapshot: RoomSnapshot | null = null;
  private currentPingMs: number | null = null;
  private lastOverlayKey = '';
  private lastHudSkillsKey = '';
  private lastQuickPerkKey = '';
  private lastHudCharId = '';
  private lastPartnerCharId = '';
  private showTitleScreen: boolean;
  private showGuideModal = false;
  private showCoopModal = false;
  private endingSceneOnly = false;
  private readonly practiceMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('practice') === '1';
  private coopBusy = false;
  private coopError: { code: string; retryAfterSec?: number } | null = null;
  private coopFormState: {
    serverUrl: string;
    playerName: string;
    passcode: string;
    roomCode: string;
  };
  private hintsMode: 'auto' | 'on' | 'off' = 'auto';

  constructor(
    root: HTMLElement,
    localPlayerId: string,
    sendCmd: (cmd: ClientCommand) => void,
    coopActions: CoopUiActions,
    audio: AudioBus,
  ) {
    this.root = root;
    this.localPlayerId = localPlayerId;
    this.sendCmd = sendCmd;
    this.coopActions = coopActions;
    this.audio = audio;
    this.activeServerUrl = coopActions.defaultServerUrl;
    this.showTitleScreen = !coopActions.openCoopOnBoot;

    let savedName = '';
    try {
      savedName = localStorage.getItem('kl_player_name') ?? '';
    } catch {
      savedName = '';
    }

    this.coopFormState = {
      serverUrl: coopActions.defaultServerUrl,
      playerName: savedName,
      passcode: '',
      roomCode: (coopActions.initialRoomCode ?? '').toUpperCase(),
    };

    this.root.innerHTML = `
      <div class="hud-layer hidden" id="hud-layer"></div>
      <div class="overlay-layer" id="overlay-layer"></div>
      <div class="modal-layer hidden" id="modal-layer"></div>
      <div class="audio-popover pixel-box hidden" id="audio-popover"></div>
    `;

    this.hudEl = this.root.querySelector('#hud-layer')!;
    this.overlayEl = this.root.querySelector('#overlay-layer')!;
    this.modalEl = this.root.querySelector('#modal-layer')!;
    this.audioPopoverEl = this.root.querySelector('#audio-popover')!;

    this.mountHudSkeleton();
    this.renderAudioPopover();

    document.addEventListener('pointerdown', (e) => {
      if (!this.audioPopoverOpen) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (this.audioPopoverEl.contains(target) || target.closest('.audio-toggle-btn')) {
        return;
      }
      this.closeAudioPopover();
    });

    this.audio.onChange(() => {
      this.syncAudioButtons();
      this.syncAudioPopoverValues();
      this.syncTitleMusicPill();
    });

    onLocaleChange(() => {
      this.refreshStaticHudLabels();
      this.renderAudioPopover();
      this.lastOverlayKey = '';
      this.lastHudSkillsKey = '';
      this.lastQuickPerkKey = '';
      this.lastHudCharId = '';
      this.lastPartnerCharId = '';
      if (this.showCoopModal) {
        this.renderCoopModal();
      } else if (this.showGuideModal) {
        this.renderGuideModal();
      }
      if (this.lastSnapshot) {
        this.update(this.lastSnapshot);
      }
    });

    if (coopActions.openCoopOnBoot) {
      this.showCoopModal = true;
      this.renderCoopModal();
    }
  }

  public setSessionContext(ctx: SessionContext): void {
    this.localPlayerId = ctx.localPlayerId;
    this.roomCode = ctx.roomCode;
    if (ctx.serverUrl !== undefined) {
      this.activeServerUrl = ctx.serverUrl;
      this.coopFormState.serverUrl = ctx.serverUrl;
    }
    if (ctx.notice !== undefined) {
      this.lobbyNotice = ctx.notice;
    }
    if (ctx.roomCode || ctx.notice) {
      this.showTitleScreen = false;
    }
    this.lastOverlayKey = '';
    this.lastHudSkillsKey = '';
    this.lastQuickPerkKey = '';
    this.lastHudCharId = '';
    this.lastPartnerCharId = '';
    if (this.lastSnapshot) {
      this.update(this.lastSnapshot);
    }
  }

  public setPingMs(pingMs: number | null): void {
    this.currentPingMs = pingMs;
  }

  public closeTopModal(): boolean {
    if (this.showGuideModal) {
      this.showGuideModal = false;
      this.renderGuideModal();
      return true;
    }
    if (this.showCoopModal && !this.coopBusy) {
      this.showCoopModal = false;
      this.renderCoopModal();
      return true;
    }
    return false;
  }

  private syncTitleMusicPill(): void {
    const pill = this.overlayEl.querySelector<HTMLButtonElement>('#title-music-pill');
    if (!pill) return;
    const ui = getUiStrings();
    const prefs = this.audio.getPrefs();
    const isMuted = prefs.muted || prefs.bgmVolume <= 0.001;
    const isPlaying = this.audio.isBgmPlaying();

    pill.classList.toggle('is-playing', isPlaying);
    pill.classList.toggle('is-muted', isMuted);
    pill.classList.toggle('is-prompt', !isPlaying && !isMuted);

    if (isMuted) {
      pill.innerHTML = `<span class="title-music-text">${ui.titleMusicMuted}</span>`;
    } else if (isPlaying) {
      pill.innerHTML = `<span class="title-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="title-music-text">${ui.titleMusicPlaying}</span>`;
    } else {
      pill.innerHTML = `<span class="title-music-text">${ui.titleMusicPrompt}</span>`;
    }
  }

  private renderAudioBtnHtml(id: string, compact = false): string {
    const prefs = this.audio.getPrefs();
    const isMuted = prefs.muted || (prefs.bgmVolume <= 0.001 && prefs.sfxVolume <= 0.001);
    const ui = getUiStrings();
    return `<button class="pixel-btn tiny-btn audio-toggle-btn ${compact ? 'compact' : ''} ${isMuted ? 'muted' : ''}" id="${id}" type="button" title="${ui.audioTitle}" aria-label="${ui.audioTitle}">${isMuted ? '🔇' : '🔊'}</button>`;
  }

  private bindAudioButton(btn: HTMLElement | null): void {
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playUiClick();
      if (this.audioPopoverOpen) {
        this.closeAudioPopover();
        return;
      }
      const rect = btn.getBoundingClientRect();
      this.audioPopoverOpen = true;
      this.audioPopoverEl.classList.remove('hidden');
      const popW = 220;
      const left = Math.max(10, Math.min(window.innerWidth - popW - 10, rect.right - popW));
      const top = Math.min(window.innerHeight - 150, rect.bottom + 6);
      this.audioPopoverEl.style.left = `${Math.round(left)}px`;
      this.audioPopoverEl.style.top = `${Math.round(top)}px`;
      this.renderAudioPopover();
    });
  }

  private closeAudioPopover(): void {
    this.audioPopoverOpen = false;
    this.audioPopoverEl.classList.add('hidden');
  }

  private syncAudioButtons(): void {
    const prefs = this.audio.getPrefs();
    const isMuted = prefs.muted || (prefs.bgmVolume <= 0.001 && prefs.sfxVolume <= 0.001);
    this.root.querySelectorAll<HTMLButtonElement>('.audio-toggle-btn').forEach((btn) => {
      btn.textContent = isMuted ? '🔇' : '🔊';
      btn.classList.toggle('muted', isMuted);
    });
  }

  private syncAudioPopoverValues(): void {
    const ui = getUiStrings();
    const prefs = this.audio.getPrefs();
    const bgmPct = Math.round(prefs.bgmVolume * 100);
    const sfxPct = Math.round(prefs.sfxVolume * 100);
    const muteBtn = this.audioPopoverEl.querySelector<HTMLButtonElement>('#audio-mute-toggle');
    if (muteBtn) {
      muteBtn.textContent = prefs.muted ? ui.audioUnmuteBtn : ui.audioMuteBtn;
      muteBtn.classList.toggle('secondary-btn', prefs.muted);
    }
    const bgmSlider = this.audioPopoverEl.querySelector<HTMLInputElement>('#audio-bgm-slider');
    const bgmVal = this.audioPopoverEl.querySelector<HTMLElement>('#audio-bgm-val');
    if (bgmSlider && document.activeElement !== bgmSlider) bgmSlider.value = String(bgmPct);
    if (bgmVal) bgmVal.textContent = `${bgmPct}%`;
    const sfxSlider = this.audioPopoverEl.querySelector<HTMLInputElement>('#audio-sfx-slider');
    const sfxVal = this.audioPopoverEl.querySelector<HTMLElement>('#audio-sfx-val');
    if (sfxSlider && document.activeElement !== sfxSlider) sfxSlider.value = String(sfxPct);
    if (sfxVal) sfxVal.textContent = `${sfxPct}%`;
  }

  private renderAudioPopover(): void {
    const ui = getUiStrings();
    const prefs = this.audio.getPrefs();
    const bgmPct = Math.round(prefs.bgmVolume * 100);
    const sfxPct = Math.round(prefs.sfxVolume * 100);

    this.audioPopoverEl.innerHTML = `
      <div class="audio-pop-head">
        <strong>${ui.audioTitle}</strong>
        <button class="pixel-btn tiny-btn ${prefs.muted ? 'secondary-btn' : ''}" id="audio-mute-toggle" type="button">
          ${prefs.muted ? ui.audioUnmuteBtn : ui.audioMuteBtn}
        </button>
      </div>
      <label class="audio-slider-row">
        <span>${ui.audioBgmLabel} <strong id="audio-bgm-val">${bgmPct}%</strong></span>
        <input id="audio-bgm-slider" type="range" min="0" max="100" step="1" value="${bgmPct}" />
      </label>
      <label class="audio-slider-row">
        <span>${ui.audioSfxLabel} <strong id="audio-sfx-val">${sfxPct}%</strong></span>
        <input id="audio-sfx-slider" type="range" min="0" max="100" step="1" value="${sfxPct}" />
      </label>
    `;

    this.audioPopoverEl.querySelector('#audio-mute-toggle')!.addEventListener('click', () => {
      this.audio.toggleMuted();
      this.audio.playUiClick();
    });

    const bgmSlider = this.audioPopoverEl.querySelector<HTMLInputElement>('#audio-bgm-slider')!;
    const bgmVal = this.audioPopoverEl.querySelector<HTMLElement>('#audio-bgm-val')!;
    bgmSlider.addEventListener('input', () => {
      const v = Number(bgmSlider.value);
      bgmVal.textContent = `${v}%`;
      this.audio.setBgmVolume(v / 100);
    });

    const sfxSlider = this.audioPopoverEl.querySelector<HTMLInputElement>('#audio-sfx-slider')!;
    const sfxVal = this.audioPopoverEl.querySelector<HTMLElement>('#audio-sfx-val')!;
    sfxSlider.addEventListener('input', () => {
      const v = Number(sfxSlider.value);
      sfxVal.textContent = `${v}%`;
      this.audio.setSfxVolume(v / 100);
    });
    sfxSlider.addEventListener('change', () => {
      this.audio.playUiClick();
    });
  }

  private mountHudSkeleton(): void {
    const ui = getUiStrings();
    this.hudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-left-col">
          <div class="hud-player-card pixel-box">
            <img class="hud-portrait anime-portrait" id="hud-portrait" alt="portrait" />
            <div class="hud-player-meta">
              <div class="hud-name-row">
                <span class="hud-char-name" id="hud-char-name"></span>
                <span class="hud-lv" id="hud-lv">LV 1</span>
                <span class="hud-water-pill hidden" id="hud-water-badge"></span>
                <span class="hud-rush-pill hidden" id="hud-rush-badge">${ui.hudRushBadge}</span>
              </div>
              <div class="bar-track hp-track">
                <div class="bar-fill hp-fill" id="hud-hp-fill"></div>
                <span class="bar-label" id="hud-hp-text">100 / 100</span>
              </div>
              <div class="bar-track xp-track">
                <div class="bar-fill xp-fill" id="hud-xp-fill"></div>
              </div>
              <div class="hud-points-row">
                <span class="pt-badge sp">SP <strong id="hud-sp">0</strong></span>
                <span class="pt-badge ap">AP <strong id="hud-ap">0</strong></span>
                <span class="pt-badge kills"><span id="hud-kills-label">${ui.hudKillsLabel}</span> <strong id="hud-kills">0</strong></span>
              </div>
            </div>
          </div>

          <div class="hud-partner-card pixel-box hidden" id="hud-partner-card">
            <img class="hud-partner-portrait anime-portrait" id="hud-partner-portrait" alt="partner" />
            <div class="hud-partner-meta">
              <div class="hud-partner-row">
                <span class="hud-partner-name" id="hud-partner-name"></span>
                <span class="hud-lv" id="hud-partner-lv">LV 1</span>
                <span class="hud-partner-state hidden" id="hud-partner-state"></span>
              </div>
              <div class="bar-track partner-hp-track">
                <div class="bar-fill hp-fill" id="hud-partner-hp-fill"></div>
                <span class="bar-label" id="hud-partner-hp-text">100 / 100</span>
              </div>
            </div>
          </div>
        </div>

        <div class="hud-center-col">
          <div class="hud-stage-box pixel-box" id="hud-stage-box">
            <span class="hud-stage-name" id="hud-stage-name"></span>
            <span class="hud-timer-caption hidden" id="hud-timer-caption">${ui.hudVanguardCaption}</span>
            <span class="hud-timer" id="hud-timer">01:15</span>
          </div>
          <div class="hud-boss-wrap pixel-box hidden" id="hud-boss-wrap">
            <div class="hud-boss-head">
              <span class="hud-boss-name" id="hud-boss-name"></span>
              <span class="hud-boss-tags">
                <span class="hud-boss-mana" id="hud-boss-mana"></span>
                <span class="hud-boss-phase" id="hud-boss-phase"></span>
              </span>
            </div>
            <div class="bar-track boss-track">
              <div class="bar-fill boss-fill" id="hud-boss-fill"></div>
              <span class="boss-tick" id="hud-boss-tick-low" style="left: 30%"></span>
              <span class="boss-tick" style="left: 65%"></span>
              <span class="bar-label" id="hud-boss-hp-text">14500 / 14500</span>
            </div>
            <div class="bar-track boss-shield-track hidden" id="hud-boss-shield-track">
              <div class="bar-fill boss-shield-fill" id="hud-boss-shield-fill"></div>
              <span class="bar-label" id="hud-boss-shield-text"></span>
            </div>
          </div>
          <div class="hud-flood-badge pixel-box hidden" id="hud-flood-badge"></div>
          <div class="hud-elite-wrap pixel-box hidden" id="hud-elite-wrap">
            <div class="hud-elite-title" id="hud-elite-title">${ui.hudEliteTitle(true)}</div>
            <div class="bar-track elite-track">
              <div class="bar-fill elite-fill" id="hud-elite-fill"></div>
            </div>
          </div>
        </div>

        <div class="hud-right-col">
          <div class="hud-skills-box pixel-box" id="hud-skills"></div>
          <div class="hud-right-btns">
            <span class="hud-ping-pill hidden" id="hud-ping">0ms</span>
            ${this.renderAudioBtnHtml('hud-audio-btn', true)}
            ${renderLangToggleButton('hud-lang-btn', true)}
            <button class="pixel-btn tiny-btn" id="hud-hint-toggle" type="button">${ui.hudHintsOn}</button>
            <button class="pixel-btn tiny-btn" id="hud-lobby-btn" type="button">${ui.hudLobbyBtn}</button>
          </div>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="hud-quick-perks hidden" id="hud-quick-perks"></div>
        <div class="hud-banner pixel-box hidden" id="hud-banner">
          <span class="hud-banner-title" id="hud-banner-title"></span>
          <span class="hud-banner-sub" id="hud-banner-sub"></span>
        </div>
        <div class="hud-hint pixel-box hidden" id="hud-hint"></div>
      </div>
    `;

    this.hudPortrait = this.hudEl.querySelector('#hud-portrait')!;
    this.hudCharName = this.hudEl.querySelector('#hud-char-name')!;
    this.hudLvText = this.hudEl.querySelector('#hud-lv')!;
    this.hudWaterBadge = this.hudEl.querySelector('#hud-water-badge')!;
    this.hudRushBadge = this.hudEl.querySelector('#hud-rush-badge')!;
    this.hudHpFill = this.hudEl.querySelector('#hud-hp-fill')!;
    this.hudHpText = this.hudEl.querySelector('#hud-hp-text')!;
    this.hudXpFill = this.hudEl.querySelector('#hud-xp-fill')!;
    this.hudSpText = this.hudEl.querySelector('#hud-sp')!;
    this.hudApText = this.hudEl.querySelector('#hud-ap')!;
    this.hudKillsLabel = this.hudEl.querySelector('#hud-kills-label')!;
    this.hudKills = this.hudEl.querySelector('#hud-kills')!;
    this.hudPartnerCard = this.hudEl.querySelector('#hud-partner-card')!;
    this.hudPartnerPortrait = this.hudEl.querySelector('#hud-partner-portrait')!;
    this.hudPartnerName = this.hudEl.querySelector('#hud-partner-name')!;
    this.hudPartnerLv = this.hudEl.querySelector('#hud-partner-lv')!;
    this.hudPartnerHpFill = this.hudEl.querySelector('#hud-partner-hp-fill')!;
    this.hudPartnerHpText = this.hudEl.querySelector('#hud-partner-hp-text')!;
    this.hudPartnerState = this.hudEl.querySelector('#hud-partner-state')!;
    this.hudStageBox = this.hudEl.querySelector('#hud-stage-box')!;
    this.hudStageName = this.hudEl.querySelector('#hud-stage-name')!;
    this.hudTimerCaption = this.hudEl.querySelector('#hud-timer-caption')!;
    this.hudTimer = this.hudEl.querySelector('#hud-timer')!;
    this.hudFloodBadge = this.hudEl.querySelector('#hud-flood-badge')!;
    this.hudBossWrap = this.hudEl.querySelector('#hud-boss-wrap')!;
    this.hudBossName = this.hudEl.querySelector('#hud-boss-name')!;
    this.hudBossPhase = this.hudEl.querySelector('#hud-boss-phase')!;
    this.hudBossMana = this.hudEl.querySelector('#hud-boss-mana')!;
    this.hudBossTickLow = this.hudEl.querySelector('#hud-boss-tick-low')!;
    this.hudBossFill = this.hudEl.querySelector('#hud-boss-fill')!;
    this.hudBossHpText = this.hudEl.querySelector('#hud-boss-hp-text')!;
    this.hudBossShieldTrack = this.hudEl.querySelector('#hud-boss-shield-track')!;
    this.hudBossShieldFill = this.hudEl.querySelector('#hud-boss-shield-fill')!;
    this.hudBossShieldText = this.hudEl.querySelector('#hud-boss-shield-text')!;
    this.hudEliteWrap = this.hudEl.querySelector('#hud-elite-wrap')!;
    this.hudEliteTitle = this.hudEl.querySelector('#hud-elite-title')!;
    this.hudEliteFill = this.hudEl.querySelector('#hud-elite-fill')!;
    this.hudBanner = this.hudEl.querySelector('#hud-banner')!;
    this.hudBannerTitle = this.hudEl.querySelector('#hud-banner-title')!;
    this.hudBannerSub = this.hudEl.querySelector('#hud-banner-sub')!;
    this.hudSkills = this.hudEl.querySelector('#hud-skills')!;
    this.hudQuickPerks = this.hudEl.querySelector('#hud-quick-perks')!;
    this.hudHint = this.hudEl.querySelector('#hud-hint')!;
    this.hudHintToggleBtn = this.hudEl.querySelector('#hud-hint-toggle')!;
    this.hudLobbyBtn = this.hudEl.querySelector('#hud-lobby-btn')!;
    this.hudLangBtn = this.hudEl.querySelector('#hud-lang-btn')!;
    this.hudAudioBtn = this.hudEl.querySelector('#hud-audio-btn')!;
    this.hudPingBadge = this.hudEl.querySelector('#hud-ping')!;

    this.bindAudioButton(this.hudAudioBtn);

    this.hudLangBtn.addEventListener('click', () => {
      toggleLocale();
    });

    this.hudHintToggleBtn.addEventListener('click', () => {
      this.hintsMode = this.hintsMode === 'off' ? 'on' : 'off';
      if (this.lastSnapshot) {
        this.update(this.lastSnapshot);
      }
    });

    this.hudLobbyBtn.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });
  }

  private refreshStaticHudLabels(): void {
    const ui = getUiStrings();
    const isZh = getLocale() === 'zh-TW';
    this.hudRushBadge.textContent = ui.hudRushBadge;
    this.hudKillsLabel.textContent = ui.hudKillsLabel;
    this.hudLobbyBtn.textContent = ui.hudLobbyBtn;
    this.hudLangBtn.innerHTML = `<span class="${isZh ? 'lang-active' : 'lang-muted'}">繁</span><span class="lang-sep">/</span><span class="${!isZh ? 'lang-active' : 'lang-muted'}">EN</span>`;
    const aria = isZh ? 'Switch language to English' : '切換語言為繁體中文';
    this.hudLangBtn.title = aria;
    this.hudLangBtn.setAttribute('aria-label', aria);
  }

  public update(snapshot: RoomSnapshot): void {
    this.lastSnapshot = snapshot;
    const player =
      snapshot.players.find((p) => p.id === this.localPlayerId) ?? snapshot.players[0];
    if (!player) return;

    const inBattle = snapshot.phase === 'PLAYING';
    this.hudEl.classList.toggle('hidden', !inBattle);
    this.overlayEl.classList.toggle('hidden', inBattle);

    if (snapshot.phase !== 'VICTORY' && this.endingSceneOnly) {
      this.endingSceneOnly = false;
    }
    if (snapshot.phase !== 'LOBBY' || snapshot.mode === 'coop') {
      this.showTitleScreen = false;
    }
    if (inBattle && this.showGuideModal) {
      this.showGuideModal = false;
      this.renderGuideModal();
    }

    if (inBattle) {
      this.updateBattleHud(snapshot, player);
      this.lastOverlayKey = '';
      return;
    }

    const overlayKey = this.computeOverlayKey(snapshot, player);
    if (overlayKey !== this.lastOverlayKey) {
      this.lastOverlayKey = overlayKey;
      this.renderOverlay(snapshot, player);
    }
  }

  private computeOverlayKey(snap: RoomSnapshot, p: PlayerState): string {
    const rosterKey = snap.players
      .map((pl) => `${pl.id}:${pl.name}:${pl.characterId}:${pl.ready ? 1 : 0}:${pl.level}:${pl.kills}`)
      .join(';');
    return [
      getLocale(),
      snap.mode,
      this.showTitleScreen ? 'title' : 'lobby',
      this.roomCode ?? '',
      this.lobbyNotice ?? '',
      this.endingSceneOnly ? 'scene' : 'card',
      snap.phase,
      snap.stageId,
      snap.startStageId,
      snap.storyEnabled,
      snap.cutscene
        ? `${snap.cutscene.scriptId}:${snap.cutscene.nodeId}:${snap.cutscene.votesAdvance.length}:${snap.cutscene.votesSkip.length}`
        : '',
      rosterKey,
      p.sp,
      p.ap,
      p.hp,
      p.maxHp,
      p.damageDealt,
      p.skills.map((s) => `${s.id}:${s.level}`).join(','),
      Object.values(p.stats).join(','),
    ].join('|');
  }

  private updateBattleHud(snap: RoomSnapshot, player: PlayerState): void {
    const locale = getLocale();
    const ui = getUiStrings(locale);
    const charTxt = getCharacterText(player.characterId, locale);
    if (this.lastHudCharId !== `${player.characterId}:${locale}`) {
      this.lastHudCharId = `${player.characterId}:${locale}`;
      this.hudPortrait.src = this.atlas.characters[player.characterId].portraitUrls.neutral;
      this.hudCharName.textContent = charTxt.name;
    }

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    this.hudHpFill.style.width = `${hpPct.toFixed(1)}%`;
    this.hudHpFill.classList.toggle('low-hp', !player.downed && hpPct <= 30);
    this.hudHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

    const xpPct = Math.max(0, Math.min(100, (player.xp / player.xpToNext) * 100));
    this.hudXpFill.style.width = `${xpPct.toFixed(1)}%`;

    this.hudLvText.textContent = `LV ${player.level}`;
    this.hudSpText.textContent = `${player.sp}`;
    this.hudApText.textContent = `${player.ap}`;
    this.hudKills.textContent = `${player.kills}`;

    const kanneEmpowered =
      player.characterId === 'kanne' && (player.inWaterSource || player.waterChargeTimer > 0);
    if (snap.barrierBroken) {
      this.hudWaterBadge.classList.remove('hidden', 'carrying');
      this.hudWaterBadge.classList.add('overdrive');
      this.hudWaterBadge.textContent =
        player.characterId === 'kanne' ? ui.hudTorrentialKanne : ui.hudTorrentialLawine;
    } else if (kanneEmpowered) {
      const bonus = getKanneWaterEmpowerBonus(player.level, true);
      this.hudWaterBadge.classList.remove('hidden', 'overdrive');
      this.hudWaterBadge.classList.toggle('carrying', !player.inWaterSource);
      this.hudWaterBadge.textContent = player.inWaterSource
        ? ui.hudWaterActive(bonus.damagePctLabel)
        : ui.hudWaterCarry(Math.ceil(player.waterChargeTimer), bonus.damagePctLabel);
    } else {
      this.hudWaterBadge.classList.add('hidden');
      this.hudWaterBadge.classList.remove('carrying', 'overdrive');
    }
    this.hudRushBadge.classList.toggle('hidden', player.rushTimer <= 0);

    if (snap.mode === 'coop' && this.currentPingMs !== null) {
      this.hudPingBadge.classList.remove('hidden');
      this.hudPingBadge.textContent = `${this.currentPingMs}ms`;
      this.hudPingBadge.classList.toggle('warn', this.currentPingMs >= 65 && this.currentPingMs < 130);
      this.hudPingBadge.classList.toggle('bad', this.currentPingMs >= 130);
    } else {
      this.hudPingBadge.classList.add('hidden');
    }

    // Compact Partner HUD card in 2P co-op
    const partner = snap.players.find((p) => p.id !== player.id) ?? null;
    if (partner) {
      const pCharTxt = getCharacterText(partner.characterId, locale);
      this.hudPartnerCard.classList.remove('hidden');
      this.hudPartnerCard.classList.toggle('downed', partner.downed);
      const partnerKey = `${partner.characterId}:${partner.name}:${locale}`;
      if (this.lastPartnerCharId !== partnerKey) {
        this.lastPartnerCharId = partnerKey;
        this.hudPartnerPortrait.src = this.atlas.characters[partner.characterId].portraitUrls.neutral;
        this.hudPartnerName.textContent = `${partner.name} (${pCharTxt.name})`;
      }
      this.hudPartnerLv.textContent = `LV ${partner.level}`;
      const pHpPct = Math.max(0, Math.min(100, (partner.hp / partner.maxHp) * 100));
      this.hudPartnerHpFill.style.width = `${pHpPct.toFixed(1)}%`;
      this.hudPartnerHpText.textContent = `${Math.ceil(partner.hp)} / ${partner.maxHp}`;
      if (partner.downed) {
        this.hudPartnerState.classList.remove('hidden');
        this.hudPartnerState.classList.toggle('reviving', partner.reviveProgress > 0);
        this.hudPartnerState.textContent =
          partner.reviveProgress > 0
            ? ui.coopHudReviving(Math.round(partner.reviveProgress * 100))
            : ui.coopHudDowned;
      } else {
        this.hudPartnerState.classList.add('hidden');
      }
    } else {
      this.hudPartnerCard.classList.add('hidden');
    }

    const stage = STAGES[snap.stageId];
    this.hudStageName.textContent = getStageName(snap.stageId, locale);

    if (snap.objective === 'defeat_boss') {
      if (snap.bossVictoryActive) {
        this.hudTimerCaption.classList.add('hidden');
        this.hudTimer.textContent = ui.hudBossVictory;
        this.hudTimer.classList.add('boss-duel');
      } else if (snap.bossActive) {
        this.hudTimerCaption.classList.add('hidden');
        this.hudTimer.textContent = ui.hudBossDuel;
        this.hudTimer.classList.add('boss-duel');
      } else {
        this.hudTimerCaption.classList.remove('hidden');
        this.hudTimerCaption.textContent = ui.hudVanguardCaption;
        const rem = Math.max(0, Math.ceil(snap.stageDuration - snap.stageElapsed));
        const mins = Math.floor(rem / 60);
        const secs = rem % 60;
        this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        this.hudTimer.classList.remove('boss-duel');
      }
    } else if (snap.stageSweepActive) {
      this.hudTimerCaption.classList.add('hidden');
      this.hudTimer.textContent = ui.hudSweepTimer;
      this.hudTimer.classList.add('boss-duel');
    } else {
      this.hudTimerCaption.classList.add('hidden');
      const rem = Math.max(0, Math.ceil(snap.stageDuration - snap.stageElapsed));
      const mins = Math.floor(rem / 60);
      const secs = rem % 60;
      this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.hudTimer.classList.remove('boss-duel');
    }

    if (snap.floodActive) {
      this.hudFloodBadge.classList.remove('hidden');
      this.hudFloodBadge.textContent = ui.hudFloodBadge(Math.ceil(snap.floodRemaining));
    } else if (snap.barrierBroken) {
      this.hudFloodBadge.classList.remove('hidden');
      this.hudFloodBadge.textContent = ui.hudRainstormBadge;
    } else {
      this.hudFloodBadge.classList.add('hidden');
    }

    // Dedicated Boss HP Bar replaces the stage timer box so top-center never stacks vertically!
    if (snap.bossActive && snap.bossMaxHp > 0) {
      const bossEntity = snap.enemies.find((e) => e.isBoss && e.hp > 0);
      const isFrostWyrm = bossEntity?.type === 'boss_frost_wyrm';
      const isEarthMage = bossEntity?.type === 'boss_earth_mage';
      this.hudStageBox.classList.add('hidden');
      this.hudBossWrap.classList.remove('hidden');
      this.hudBossWrap.classList.toggle('phase-2', snap.bossPhase === 2);
      this.hudBossWrap.classList.toggle('phase-3', snap.bossPhase >= 3);
      this.hudBossTickLow.style.left = isEarthMage ? '32%' : isFrostWyrm ? '35%' : '30%';
      this.hudBossName.textContent = getStageBossName(snap.stageId, snap.bossName, locale);
      const liveCores = isFrostWyrm
        ? snap.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0).length
        : 0;
      this.hudBossPhase.textContent =
        isFrostWyrm && bossEntity && bossEntity.channelTimer > 0
          ? liveCores <= 1
            ? ui.hudBossChannelOne(bossEntity.channelTimer.toFixed(1))
            : ui.hudBossChannelMulti(bossEntity.channelTimer.toFixed(1), liveCores)
          : isEarthMage && bossEntity && bossEntity.channelTimer > 0
            ? ui.hudBossEarthBastion(bossEntity.channelTimer.toFixed(1))
            : snap.bossPhase >= 3
              ? isFrostWyrm
                ? ui.hudBossPhase3Wyrm
                : isEarthMage
                  ? ui.hudBossPhase3Earth
                  : ui.hudBossPhase3Behemoth
              : snap.bossPhase === 2
                ? isFrostWyrm
                  ? ui.hudBossPhase2Wyrm
                  : isEarthMage
                    ? ui.hudBossPhase2Earth
                    : ui.hudBossPhase2Behemoth
                : ui.hudBossPhase1;
      const bossPct = Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100));
      this.hudBossFill.style.width = `${bossPct.toFixed(1)}%`;
      this.hudBossHpText.textContent = `${Math.ceil(snap.bossHp)} / ${snap.bossMaxHp}`;

      if (snap.bossShieldMax > 0) {
        const sPct = Math.max(0, Math.min(100, (snap.bossShield / snap.bossShieldMax) * 100));
        this.hudBossShieldTrack.classList.remove('hidden');
        this.hudBossShieldTrack.classList.toggle('broken', snap.bossShield <= 0);
        this.hudBossShieldFill.style.width = `${sPct.toFixed(1)}%`;
        this.hudBossShieldText.textContent =
          snap.bossShield > 0
            ? ui.hudBossShieldLabel(Math.ceil(snap.bossShield), snap.bossShieldMax)
            : ui.hudBossShieldBroken;
      } else {
        this.hudBossShieldTrack.classList.add('hidden');
      }

      const exhaust = getBossManaExhaustion(snap.bossElapsedSec);
      const remToNext = Math.max(0, Math.ceil(exhaust.nextThresholdSec - snap.bossElapsedSec));
      const mmss = `${String(Math.floor(remToNext / 60)).padStart(2, '0')}:${String(remToNext % 60).padStart(2, '0')}`;
      this.hudBossMana.classList.toggle('warn', exhaust.tier === 0 && remToNext <= 30);
      this.hudBossMana.classList.toggle('tier-1', exhaust.tier === 1);
      this.hudBossMana.classList.toggle('tier-2', exhaust.tier === 2);
      this.hudBossMana.classList.toggle('tier-3', exhaust.tier >= 3);
      this.hudBossMana.textContent =
        exhaust.tier >= 3
          ? ui.hudBossManaDepleted
          : exhaust.tier === 2
            ? ui.hudBossManaDrain(75, mmss)
            : exhaust.tier === 1
              ? ui.hudBossManaDrain(50, mmss)
              : ui.hudBossManaTimer(mmss);

      this.hudEliteWrap.classList.add('hidden');
    } else {
      this.hudStageBox.classList.remove('hidden');
      this.hudBossWrap.classList.add('hidden');
      const elite = snap.enemies.find((e) => e.isElite && !e.isBoss && e.hp > 0);
      if (elite) {
        this.hudEliteWrap.classList.remove('hidden');
        this.hudEliteTitle.textContent = ui.hudEliteTitle((stage?.index ?? 1) === 1);
        this.hudEliteFill.style.width = `${Math.max(0, (elite.hp / elite.maxHp) * 100).toFixed(1)}%`;
      } else {
        this.hudEliteWrap.classList.add('hidden');
      }
    }

    const hasQuickPerks = Boolean(player.pendingQuickPerks);
    if (snap.activeBanner && !hasQuickPerks) {
      const locBanner = localizeBanner(
        snap.stageId,
        snap.activeBanner.title,
        snap.activeBanner.subtitle,
        locale,
      );
      this.hudBanner.classList.remove('hidden');
      this.hudBannerTitle.textContent = locBanner.title;
      this.hudBannerSub.textContent = locBanner.subtitle ? `— ${locBanner.subtitle}` : '';
    } else {
      this.hudBanner.classList.add('hidden');
    }

    const stageIdx = stage?.index ?? 1;
    const hintsActive =
      this.hintsMode === 'on' || (this.hintsMode === 'auto' && stageIdx === 1);
    this.hudHintToggleBtn.textContent = hintsActive ? ui.hudHintsOn : ui.hudHintsOff;
    if (snap.activeHint && hintsActive && !hasQuickPerks && !snap.activeBanner) {
      this.hudHint.classList.remove('hidden');
      this.hudHint.textContent = localizeHint(snap.stageId, snap.activeHint, locale);
    } else {
      this.hudHint.classList.add('hidden');
    }

    const skillsKey = `${locale}|` + player.skills.map((s) => `${s.id}:${s.level}`).join(',');
    if (skillsKey !== this.lastHudSkillsKey) {
      this.lastHudSkillsKey = skillsKey;
      this.hudSkills.innerHTML = player.skills
        .map((slot) => {
          const cfg = SKILLS[slot.id];
          const txt = getSkillText(slot.id, locale);
          return `
            <div class="hud-skill-slot elem-${cfg.element}" title="${txt.name} Lv.${slot.level}">
              <img class="pixel-img" src="${this.atlas.skillIconUrls[slot.id]}" alt="${txt.name}" />
              <span class="slot-lv">Lv.${slot.level}</span>
            </div>
          `;
        })
        .join('');
    }

    const perkKey = player.pendingQuickPerks
      ? `${locale}|` + player.pendingQuickPerks.map((q) => q.id).join(',')
      : '';
    if (perkKey !== this.lastQuickPerkKey) {
      this.lastQuickPerkKey = perkKey;
      if (!player.pendingQuickPerks) {
        this.hudQuickPerks.classList.add('hidden');
        this.hudQuickPerks.innerHTML = '';
      } else {
        this.hudQuickPerks.classList.remove('hidden');
        this.hudQuickPerks.innerHTML = `
          <div class="quick-perk-header">${ui.hudQuickPerkHeader}</div>
          <div class="quick-perk-grid">
            ${player.pendingQuickPerks
              .map((perk, idx) => {
                const pTxt = getQuickPerkText(perk.id, perk.name, perk.desc, locale);
                return `
                  <button class="quick-perk-card pixel-box" data-perk-index="${idx}" type="button">
                    <span class="perk-key">[${idx + 1}]</span>
                    <div class="perk-body">
                      <div class="perk-name">${pTxt.name}</div>
                      <div class="perk-desc">${pTxt.desc}</div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        `;
        this.hudQuickPerks.querySelectorAll<HTMLButtonElement>('[data-perk-index]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.perkIndex) as 0 | 1 | 2;
            this.sendCmd({ type: 'pick_quick_perk', index: idx });
          });
        });
      }
    }
  }

  private renderOverlay(snap: RoomSnapshot, player: PlayerState): void {
    switch (snap.phase) {
      case 'LOBBY':
        if (this.showTitleScreen && snap.mode !== 'coop') {
          this.renderTitleScreen();
        } else {
          this.renderLobby(snap, player);
        }
        break;
      case 'CUTSCENE':
        this.renderCutscene(snap);
        break;
      case 'STAGE_PREP':
        this.renderStagePrep(snap, player);
        break;
      case 'VICTORY':
      case 'GAME_OVER':
        this.renderEndScreen(snap, player);
        break;
      default:
        this.overlayEl.innerHTML = '';
        break;
    }
  }

  private renderTitleScreen(): void {
    const ui = getUiStrings();

    const waterDrops = [
      { x: 14, y: 82, size: 6, dur: 9.5, delay: 0.2, drift: 14 },
      { x: 28, y: 92, size: 5, dur: 11.2, delay: 2.1, drift: -10 },
      { x: 43, y: 86, size: 7, dur: 8.8, delay: 1.4, drift: 18 },
      { x: 54, y: 78, size: 6, dur: 10.4, delay: 3.6, drift: -14 },
      { x: 63, y: 90, size: 8, dur: 9.0, delay: 0.8, drift: 12 },
      { x: 71, y: 84, size: 5, dur: 12.0, delay: 4.5, drift: -16 },
      { x: 80, y: 88, size: 6, dur: 9.8, delay: 2.8, drift: 10 },
      { x: 89, y: 80, size: 5, dur: 11.5, delay: 5.2, drift: -12 },
      { x: 36, y: 94, size: 4, dur: 10.8, delay: 6.1, drift: 16 },
      { x: 58, y: 72, size: 5, dur: 8.6, delay: 4.0, drift: -8 },
    ];
    const frostCrystals = [
      { x: 18, y: 14, size: 7, dur: 12.5, delay: 0.6, drift: -18 },
      { x: 34, y: 8, size: 6, dur: 14.0, delay: 3.2, drift: 22 },
      { x: 49, y: 18, size: 8, dur: 11.4, delay: 1.8, drift: -14 },
      { x: 67, y: 10, size: 7, dur: 13.2, delay: 4.8, drift: 18 },
      { x: 78, y: 16, size: 9, dur: 10.6, delay: 2.4, drift: -20 },
      { x: 88, y: 12, size: 6, dur: 12.8, delay: 5.6, drift: 14 },
      { x: 94, y: 24, size: 7, dur: 11.8, delay: 0.9, drift: -16 },
      { x: 61, y: 22, size: 5, dur: 13.6, delay: 6.4, drift: 12 },
    ];

    const particlesHtml = [
      ...waterDrops.map(
        (p) =>
          `<span class="title-particle title-drop" style="--x:${p.x}%;--y:${p.y}%;--size:${p.size}px;--dur:${p.dur}s;--delay:-${p.delay}s;--drift:${p.drift}px"></span>`,
      ),
      ...frostCrystals.map(
        (p) =>
          `<span class="title-particle title-crystal" style="--x:${p.x}%;--y:${p.y}%;--size:${p.size}px;--dur:${p.dur}s;--delay:-${p.delay}s;--drift:${p.drift}px"></span>`,
      ),
    ].join('');

    this.overlayEl.innerHTML = `
      <div class="title-screen" id="title-screen">
        <div class="title-art-backdrop" aria-hidden="true">
          <img class="title-art-img" src="./assets/title_key_visual.webp" alt="" />
        </div>
        <div class="title-scrim" aria-hidden="true"></div>
        <div class="title-particles" aria-hidden="true">${particlesHtml}</div>

        <header class="title-topbar">
          <div class="title-topbar-left">
            <span class="title-edition-badge">${ui.titleEditionTag}</span>
            ${this.practiceMode ? `<span class="title-practice-badge">${ui.titlePracticeTag}</span>` : ''}
          </div>
          <div class="title-topbar-right">
            <button class="title-music-pill" id="title-music-pill" type="button"></button>
            ${this.renderAudioBtnHtml('title-audio-btn')}
            ${renderLangToggleButton('title-lang-btn')}
          </div>
        </header>

        <main class="title-hero-stage">
          <section class="title-hero-content">
            <div class="title-kicker-line">${ui.lobbyKicker}</div>
            <h1 class="title-logo">
              <span class="title-logo-main">${ui.titleLogoMain}</span>
              <span class="title-logo-sub">${ui.titleLogoSub}</span>
            </h1>

            <div class="title-ornament-divider" aria-hidden="true">
              <span></span><i>◆</i><span></span>
            </div>

            <p class="title-tagline">${ui.titleTagline}</p>

            <div class="title-feature-pills">
              <span class="title-feature-pill elem-water">${ui.titlePillSynergy}</span>
              <span class="title-feature-pill elem-gold">${ui.titlePillStory}</span>
              <span class="title-feature-pill elem-ice">${ui.titlePillCoop}</span>
            </div>

            <nav class="title-menu-stack" aria-label="Main Menu">
              <button class="title-menu-btn primary" id="title-play-solo" type="button">
                <span class="title-menu-label">${ui.titleStartSoloBtn}</span>
                <span class="title-menu-arrow" aria-hidden="true">›</span>
              </button>
              <button class="title-menu-btn coop" id="title-play-coop" type="button">
                <span class="title-menu-label">${ui.titleCoopBtn}</span>
                <span class="title-menu-arrow" aria-hidden="true">›</span>
              </button>
              <button class="title-menu-btn guide" id="title-open-guide" type="button">
                <span class="title-menu-label">${ui.titleGuideBtn}</span>
                <span class="title-menu-arrow" aria-hidden="true">›</span>
              </button>
            </nav>

            <div class="title-footer-hint">${ui.titleFooterHint}</div>
          </section>
        </main>
      </div>
    `;

    this.syncTitleMusicPill();
    this.bindAudioButton(this.overlayEl.querySelector('#title-audio-btn'));

    this.overlayEl.querySelector('#title-music-pill')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const prefs = this.audio.getPrefs();
      if (prefs.muted || prefs.bgmVolume <= 0.001) {
        if (prefs.bgmVolume <= 0.001) {
          this.audio.setBgmVolume(0.35);
        }
        this.audio.setMuted(false);
      } else {
        this.audio.unlock();
      }
      this.audio.playUiClick();
      this.syncTitleMusicPill();
    });

    this.overlayEl.querySelector('#title-lang-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      toggleLocale();
    });

    this.overlayEl.querySelector('#title-play-solo')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showTitleScreen = false;
      this.lastOverlayKey = '';
      if (this.lastSnapshot) this.update(this.lastSnapshot);
    });

    this.overlayEl.querySelector('#title-play-coop')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showTitleScreen = false;
      this.showGuideModal = false;
      this.coopError = null;
      this.showCoopModal = true;
      this.lastOverlayKey = '';
      if (this.lastSnapshot) this.update(this.lastSnapshot);
      this.renderCoopModal();
    });

    this.overlayEl.querySelector('#title-open-guide')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showCoopModal = false;
      this.showGuideModal = true;
      this.renderGuideModal();
    });
  }

  private renderGuideModal(): void {
    if (!this.showGuideModal) {
      if (!this.showCoopModal) {
        this.modalEl.classList.add('hidden');
        this.modalEl.innerHTML = '';
      }
      return;
    }

    const ui = getUiStrings();
    const kannePortrait = this.atlas.characters.kanne.portraitUrls.smile;
    const lawinePortrait = this.atlas.characters.lawine.portraitUrls.smile;

    this.modalEl.classList.remove('hidden');
    this.modalEl.innerHTML = `
      <div class="modal-card guide-modal-card pixel-box">
        <div class="modal-header">
          <div>
            <h2>${ui.guideModalTitle}</h2>
            <p class="guide-modal-sub">${ui.guideModalSub}</p>
          </div>
          <button class="pixel-btn tiny-btn" id="close-guide-modal" type="button">✕</button>
        </div>

        <div class="modal-body guide-modal-body">
          <div class="guide-grid">
            <section class="guide-card guide-card-synergy">
              <h3>${ui.guideSynergyTitle}</h3>
              <div class="guide-duo-row">
                <div class="guide-char-item elem-water">
                  <img class="guide-mini-portrait anime-portrait" src="${kannePortrait}" alt="Kanne" />
                  <p>${ui.guideSynergyKanneHtml}</p>
                </div>
                <div class="guide-char-item elem-ice">
                  <img class="guide-mini-portrait anime-portrait" src="${lawinePortrait}" alt="Lawine" />
                  <p>${ui.guideSynergyLawineHtml}</p>
                </div>
              </div>
            </section>

            <div class="guide-sub-grid">
              <section class="guide-card">
                <h3>${ui.guideControlsTitle}</h3>
                <div class="guide-list">${ui.guideControlsBodyHtml}</div>
              </section>

              <section class="guide-card">
                <h3>${ui.guideCoopTitle}</h3>
                <div class="guide-list">${ui.guideCoopBodyHtml}</div>
              </section>

              <section class="guide-card guide-card-warn">
                <h3>${ui.guideBossTitle}</h3>
                <div class="guide-list">${ui.guideBossBodyHtml}</div>
              </section>
            </div>
          </div>
        </div>

        <div class="modal-footer guide-modal-footer">
          <button class="pixel-btn secondary-btn" id="close-guide-modal-btn" type="button">${ui.guideCloseBtn}</button>
          ${
            this.showTitleScreen
              ? `<button class="pixel-btn primary-btn" id="guide-enter-lobby-btn" type="button">${ui.guideEnterLobbyBtn}</button>`
              : ''
          }
        </div>
      </div>
    `;

    const close = () => {
      this.audio.playUiClick();
      this.showGuideModal = false;
      this.renderGuideModal();
    };

    this.modalEl.querySelector('#close-guide-modal')?.addEventListener('click', close);
    this.modalEl.querySelector('#close-guide-modal-btn')?.addEventListener('click', close);
    this.modalEl.querySelector('#guide-enter-lobby-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showGuideModal = false;
      this.showTitleScreen = false;
      this.renderGuideModal();
      this.lastOverlayKey = '';
      if (this.lastSnapshot) this.update(this.lastSnapshot);
    });
    this.modalEl.onclick = (e) => {
      if (e.target === this.modalEl && this.showGuideModal) {
        close();
      }
    };
  }

  private renderLobby(snap: RoomSnapshot, player: PlayerState): void {
    const locale = getLocale();
    const ui = getUiStrings(locale);
    const isCoop = snap.mode === 'coop';
    const readyCount = snap.players.filter((p) => p.ready).length;

    const cardsHtml = CHARACTER_LIST.map((ch) => {
      const holder = isCoop
        ? snap.players.find((p) => p.characterId === ch.id) ?? null
        : player.characterId === ch.id
          ? player
          : null;
      const isMine = holder?.id === player.id;
      const selected = isCoop ? Boolean(holder) : isMine;
      const charTxt = getCharacterText(ch.id, locale);
      const startSkillTxt = getSkillText(ch.startingSkill, locale);
      const spriteSet = this.atlas.characters[ch.id];

      const holderBadgeHtml = isCoop
        ? holder
          ? `<div class="coop-holder-row">
               <span class="coop-holder-pill ${isMine ? 'mine' : 'partner'}">${isMine ? ui.coopYouTag : ui.coopPartnerTag} · ${escapeHtml(holder.name)}</span>
               ${holder.ready ? `<span class="coop-ready-pill">READY ✓</span>` : ''}
             </div>`
          : `<div class="coop-holder-row"><span class="coop-holder-pill open">${ui.coopSlotOpen}</span></div>`
        : '';

      return `
        <button class="char-card pixel-box ${selected ? 'selected' : ''} ${isMine && isCoop ? 'coop-mine' : ''} elem-${ch.element}" data-select-char="${ch.id}" type="button">
          ${holderBadgeHtml}
          <div class="char-card-top">
            <img class="char-portrait anime-portrait" src="${spriteSet.portraitUrls.smile}" alt="${charTxt.name}" />
            <div class="char-heading">
              <div class="char-name-line">
                <span class="char-name">${charTxt.name}</span>
                <span class="char-en">${charTxt.secondaryName}</span>
              </div>
              <div class="char-title">${charTxt.title}</div>
              <div class="char-base-stats">
                <span>HP ${ch.baseHp}</span>
                <span>${ui.baseSpeedLabel} ${ch.baseSpeed}</span>
              </div>
            </div>
            <img class="char-sprite-preview pixel-img" src="${spriteSet.previewSpriteUrl}" alt="${charTxt.name} sprite" />
          </div>
          <div class="char-skill-row">
            <img class="pixel-img mini-icon" src="${this.atlas.skillIconUrls[ch.startingSkill]}" alt="${startSkillTxt.name}" />
            <div>
              <div class="char-skill-name">${ui.startingSpellLabel}${startSkillTxt.name}</div>
              <div class="char-skill-desc">${startSkillTxt.description}</div>
            </div>
          </div>
          <div class="char-passive">
            <strong>${ui.passivePrefix}${charTxt.passiveName}${locale === 'en' ? ': ' : '：'}</strong>${charTxt.passiveDesc}
          </div>
        </button>
      `;
    }).join('');

    const coopRoomBannerHtml = isCoop
      ? `
        <div class="coop-room-bar pixel-box">
          <div class="coop-room-info">
            <span class="coop-room-badge">${ui.coopRoomBannerTitle}</span>
            <span class="coop-room-code-wrap">${ui.coopRoomCodePrefix} <strong id="coop-room-code-display">${escapeHtml(this.roomCode ?? '------')}</strong></span>
            <span class="coop-swap-hint">${ui.coopSwapHint}</span>
          </div>
          <div class="coop-room-actions">
            <button class="pixel-btn tiny-btn" id="coop-copy-code-btn" type="button">${ui.coopCopyCodeBtn}</button>
            <button class="pixel-btn tiny-btn" id="coop-copy-invite-btn" type="button">${ui.coopCopyInviteBtn}</button>
            <button class="pixel-btn tiny-btn secondary-btn" id="coop-leave-room-btn" type="button">${ui.coopLeaveRoomBtn}</button>
          </div>
        </div>
      `
      : '';

    const noticeHtml =
      !isCoop && this.lobbyNotice
        ? `<div class="lobby-notice pixel-box"><span>${escapeHtml(this.lobbyNotice)}</span><button class="pixel-btn tiny-btn" id="dismiss-lobby-notice" type="button">✕</button></div>`
        : '';

    const activeStartId = STAGES[snap.startStageId] ? snap.startStageId : INITIAL_STAGE_ID;
    const activePreset = PRACTICE_STAGE_PRESETS[activeStartId] ?? PRACTICE_STAGE_PRESETS[INITIAL_STAGE_ID];
    const practiceBarHtml = this.practiceMode
      ? `
        <div class="practice-stage-bar pixel-box">
          <label class="practice-stage-label" for="practice-stage-select">
            <strong>${ui.practiceStageLabel}</strong>
            <small>${ui.practiceStageHint}</small>
          </label>
          <select class="practice-stage-select" id="practice-stage-select">
            ${STAGE_ORDER.map((sid) => {
              const pr = PRACTICE_STAGE_PRESETS[sid];
              if (!pr) return '';
              const sName = getStageName(sid, locale);
              return `<option value="${sid}" ${sid === activeStartId ? 'selected' : ''}>${escapeHtml(ui.practiceStageOption(pr.stageNumber, sName, pr.level, pr.sp, pr.ap))}</option>`;
            }).join('')}
          </select>
        </div>
      `
      : activeStartId !== INITIAL_STAGE_ID
        ? `
          <div class="practice-stage-notice pixel-box">
            ${escapeHtml(ui.practiceRoomNotice(activePreset.stageNumber, getStageName(activeStartId, locale), activePreset.level, activePreset.sp, activePreset.ap))}
          </div>
        `
        : '';

    const actionsHtml = isCoop
      ? `
          <div class="lobby-actions">
            <span class="coop-ready-counter">${ui.coopReadyStatus(readyCount, 2)}</span>
            <button class="pixel-btn ${player.ready ? 'accent-btn' : 'primary-btn'}" id="start-solo-btn" type="button">
              ${snap.players.length < 2 ? ui.coopWaitingPartnerBtn : player.ready ? ui.coopCancelReadyBtn : ui.coopReadyBtn}
            </button>
          </div>
        `
      : `
          <div class="lobby-actions">
            <button class="pixel-btn primary-btn" id="start-solo-btn" type="button">
              ${ui.startSoloBtn}
            </button>
            <button class="pixel-btn secondary-btn" id="open-coop-btn" type="button">
              ${ui.coopBtn}
            </button>
          </div>
        `;

    this.overlayEl.innerHTML = `
      <div class="lobby-shell">
        <div class="title-header pixel-box">
          <div class="title-header-nav">
            ${!isCoop ? `<button class="pixel-btn tiny-btn" id="lobby-title-btn" type="button">${ui.lobbyBackTitleBtn}</button>` : ''}
            <button class="pixel-btn tiny-btn" id="lobby-guide-btn" type="button">${ui.lobbyGuideBtn}</button>
          </div>
          <div class="title-header-lang">
            ${this.renderAudioBtnHtml('lobby-audio-btn')}
            ${renderLangToggleButton('lobby-lang-btn')}
          </div>
          <div class="title-kicker">${ui.lobbyKicker}</div>
          <h1 class="game-title">${ui.lobbyTitle}</h1>
          <p class="game-subtitle">${ui.lobbySubtitle}</p>
        </div>

        ${noticeHtml}
        ${coopRoomBannerHtml}

        <div class="char-grid">${cardsHtml}</div>

        ${practiceBarHtml}

        <div class="lobby-controls pixel-box">
          <label class="story-toggle">
            <input type="checkbox" id="story-toggle-input" ${snap.storyEnabled ? 'checked' : ''} />
            <span class="toggle-box"></span>
            <span class="toggle-text">
              <strong>${snap.storyEnabled ? ui.storyToggleOn : ui.storyToggleOff}</strong>
              <small>${ui.storyToggleDesc}</small>
            </span>
          </label>

          ${actionsHtml}
        </div>

        <div class="lobby-footer-tips">
          ${ui.lobbyFooterHtml}
        </div>
      </div>
    `;

    this.bindAudioButton(this.overlayEl.querySelector('#lobby-audio-btn'));
    this.overlayEl.querySelector('#lobby-title-btn')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.showTitleScreen = true;
      this.lastOverlayKey = '';
      if (this.lastSnapshot) this.update(this.lastSnapshot);
    });
    this.overlayEl.querySelector('#lobby-guide-btn')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.showCoopModal = false;
      this.showGuideModal = true;
      this.renderGuideModal();
    });
    this.overlayEl.querySelector('#lobby-lang-btn')!.addEventListener('click', () => {
      this.audio.playUiClick();
      toggleLocale();
    });

    this.overlayEl.querySelector('#dismiss-lobby-notice')?.addEventListener('click', () => {
      this.lobbyNotice = null;
      this.lastOverlayKey = '';
      if (this.lastSnapshot) this.update(this.lastSnapshot);
    });

    this.overlayEl.querySelector('#coop-copy-code-btn')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      if (this.roomCode && navigator.clipboard) {
        navigator.clipboard.writeText(this.roomCode).catch(() => {});
      }
      btn.textContent = ui.coopCopiedBtn;
      window.setTimeout(() => {
        btn.textContent = getUiStrings().coopCopyCodeBtn;
      }, 1500);
    });

    this.overlayEl.querySelector('#coop-copy-invite-btn')?.addEventListener('click', (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      const shareUrl = new URL(window.location.href);
      shareUrl.search = '';
      if (this.activeServerUrl) shareUrl.searchParams.set('coop', this.activeServerUrl);
      if (this.roomCode) shareUrl.searchParams.set('room', this.roomCode);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl.toString()).catch(() => {});
      }
      btn.textContent = ui.coopCopiedBtn;
      window.setTimeout(() => {
        btn.textContent = getUiStrings().coopCopyInviteBtn;
      }, 1500);
    });

    this.overlayEl.querySelector('#coop-leave-room-btn')?.addEventListener('click', () => {
      this.coopActions.leaveCoop();
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-select-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.selectChar as 'kanne' | 'lawine';
        this.sendCmd({ type: 'select_character', characterId: id });
      });
    });

    this.overlayEl.querySelector('#practice-stage-select')?.addEventListener('change', (ev) => {
      const sel = ev.currentTarget as HTMLSelectElement;
      this.audio.playUiClick();
      this.sendCmd({ type: 'set_start_stage', stageId: sel.value });
    });

    const toggle = this.overlayEl.querySelector<HTMLInputElement>('#story-toggle-input')!;
    toggle.addEventListener('change', () => {
      try {
        localStorage.setItem('kl_story_enabled', toggle.checked ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      this.sendCmd({ type: 'set_story_enabled', enabled: toggle.checked });
    });

    this.overlayEl.querySelector('#start-solo-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'start_game' });
    });

    this.overlayEl.querySelector('#open-coop-btn')?.addEventListener('click', () => {
      this.coopError = null;
      this.showCoopModal = true;
      this.renderCoopModal();
    });
  }

  private renderCoopModal(): void {
    this.modalEl.onclick = null;
    if (!this.showCoopModal) {
      if (!this.showGuideModal) {
        this.modalEl.classList.add('hidden');
        this.modalEl.innerHTML = '';
      }
      return;
    }
    this.showGuideModal = false;

    const ui = getUiStrings();
    const errorHtml = this.coopError
      ? `<div class="coop-error-box">${escapeHtml(ui.coopErrorByCode(this.coopError.code, this.coopError.retryAfterSec))}</div>`
      : '';

    this.modalEl.classList.remove('hidden');
    this.modalEl.innerHTML = `
      <div class="modal-card pixel-box">
        <div class="modal-header">
          <h2>${ui.coopModalTitle}</h2>
          <button class="pixel-btn tiny-btn" id="close-coop-modal" type="button">✕</button>
        </div>
        <div class="modal-body">
          <p class="modal-lead">
            ${ui.coopModalLeadHtml}
          </p>
          <div class="coop-spec-grid">
            <div class="coop-spec-item">
              <strong>${ui.coopSoloTitle}</strong>
              <span>${ui.coopSoloDesc}</span>
            </div>
            <div class="coop-spec-item">
              <strong>${ui.coopOnlineTitle}</strong>
              <span>${ui.coopOnlineDesc}</span>
            </div>
          </div>

          <div class="coop-form-grid">
            <label class="coop-field-full">
              ${ui.coopServerUrlLabel}
              <input id="coop-server-url" type="text" value="${escapeHtml(this.coopFormState.serverUrl)}" placeholder="${escapeHtml(ui.coopServerUrlPlaceholder)}" ${this.coopBusy ? 'disabled' : ''} />
            </label>
            <label>
              ${ui.coopPlayerNameLabel}
              <input id="coop-player-name" type="text" maxlength="16" value="${escapeHtml(this.coopFormState.playerName)}" placeholder="${escapeHtml(ui.coopPlayerNamePlaceholder)}" ${this.coopBusy ? 'disabled' : ''} />
            </label>
            <label>
              ${ui.coopPasscodeLabel}
              <input id="coop-passcode" type="password" value="${escapeHtml(this.coopFormState.passcode)}" placeholder="${escapeHtml(ui.coopPasscodePlaceholder)}" ${this.coopBusy ? 'disabled' : ''} />
            </label>
            <label class="coop-field-full">
              ${ui.coopRoomCodeLabel}
              <input id="coop-room-code" type="text" maxlength="8" value="${escapeHtml(this.coopFormState.roomCode)}" placeholder="${escapeHtml(ui.coopRoomCodePlaceholder)}" ${this.coopBusy ? 'disabled' : ''} />
            </label>
          </div>

          ${errorHtml}

          <div class="coop-action-row">
            <button class="pixel-btn primary-btn" id="coop-create-btn" type="button" ${this.coopBusy ? 'disabled' : ''}>
              ${this.coopBusy ? ui.coopConnectingBtn : ui.coopCreateBtn}
            </button>
            <button class="pixel-btn accent-btn" id="coop-join-btn" type="button" ${this.coopBusy ? 'disabled' : ''}>
              ${this.coopBusy ? ui.coopConnectingBtn : ui.coopJoinBtn}
            </button>
          </div>

          <div class="modal-note">
            ${ui.coopModalNote}
          </div>
        </div>
        <div class="modal-footer">
          <button class="pixel-btn secondary-btn" id="close-coop-modal-ok" type="button">${ui.returnLobbyBtn}</button>
        </div>
      </div>
    `;

    const urlInput = this.modalEl.querySelector<HTMLInputElement>('#coop-server-url')!;
    const nameInput = this.modalEl.querySelector<HTMLInputElement>('#coop-player-name')!;
    const passInput = this.modalEl.querySelector<HTMLInputElement>('#coop-passcode')!;
    const codeInput = this.modalEl.querySelector<HTMLInputElement>('#coop-room-code')!;

    const syncForm = () => {
      this.coopFormState.serverUrl = urlInput.value.trim();
      this.coopFormState.playerName = nameInput.value.trim();
      this.coopFormState.passcode = passInput.value;
      this.coopFormState.roomCode = codeInput.value.trim().toUpperCase();
    };

    const attemptConnect = async (action: 'create' | 'join') => {
      syncForm();
      try {
        if (this.coopFormState.serverUrl) {
          localStorage.setItem('kl_coop_url', this.coopFormState.serverUrl);
        }
        if (this.coopFormState.playerName) {
          localStorage.setItem('kl_player_name', this.coopFormState.playerName);
        }
      } catch {
        // ignore storage errors
      }

      this.coopError = null;
      this.coopBusy = true;
      this.renderCoopModal();

      try {
        await this.coopActions.connectCoop({
          serverUrl: this.coopFormState.serverUrl,
          passcode: this.coopFormState.passcode,
          playerName: this.coopFormState.playerName || 'Mage',
          action,
          roomCode: action === 'join' ? this.coopFormState.roomCode : undefined,
          storyEnabled: this.lastSnapshot?.storyEnabled ?? true,
        });
        this.coopBusy = false;
        this.showCoopModal = false;
        this.lobbyNotice = null;
        this.renderCoopModal();
      } catch (err) {
        this.coopBusy = false;
        if (err instanceof CoopConnectError) {
          this.coopError = { code: err.code, retryAfterSec: err.retryAfterSec };
        } else {
          this.coopError = { code: 'NETWORK_ERROR' };
        }
        this.renderCoopModal();
      }
    };

    const close = () => {
      if (this.coopBusy) return;
      syncForm();
      this.showCoopModal = false;
      this.renderCoopModal();
    };

    this.modalEl.querySelector('#close-coop-modal')!.addEventListener('click', close);
    this.modalEl.querySelector('#close-coop-modal-ok')!.addEventListener('click', close);
    this.modalEl.querySelector('#coop-create-btn')!.addEventListener('click', () => {
      void attemptConnect('create');
    });
    this.modalEl.querySelector('#coop-join-btn')!.addEventListener('click', () => {
      void attemptConnect('join');
    });
  }

  private renderCutscene(snap: RoomSnapshot): void {
    const rt = snap.cutscene;
    if (!rt) return;
    const script = CUTSCENES[rt.scriptId];
    const node = script?.nodes[rt.nodeId];
    if (!script || !node) return;

    const locale = getLocale();
    const ui = getUiStrings(locale);
    const loc = getCutsceneText(rt.scriptId, rt.nodeId, locale);
    if (!loc) return;

    const kanneName = getCharacterText('kanne', locale).name;
    const lawineName = getCharacterText('lawine', locale).name;
    const isCoop = snap.players.length > 1;
    const advVoteTag = isCoop && rt.votesAdvance.length > 0 ? ` (${rt.votesAdvance.length}/${snap.players.length})` : '';
    const skipVoteTag = isCoop && rt.votesSkip.length > 0 ? ` (${rt.votesSkip.length}/${snap.players.length})` : '';

    const leftMood = node.leftMood ?? 'neutral';
    const rightMood = node.rightMood ?? 'neutral';
    const leftImg = this.atlas.characters.kanne.portraitUrls[leftMood];
    const rightImg = this.atlas.characters.lawine.portraitUrls[rightMood];
    const isRichterStandoff = rt.scriptId === 'intro_exam_finale';
    const isFrierenReunion =
      rt.scriptId === 'clear_exam_finale' &&
      (rt.nodeId === 'bbf4' || rt.nodeId === 'bbf5' || rt.nodeId === 'bbf6' || rt.nodeId === 'bbf7');
    const richterName = getStageBossName('stage_10_broken_barrier', '利希塔', locale);
    const frierenName = locale === 'en' ? 'Frieren' : '芙莉蓮';

    const moodBadge = (mood: string) => {
      if (mood === 'flustered') return '<span class="mood-badge flustered">💧</span>';
      if (mood === 'angry') return '<span class="mood-badge angry">💢</span>';
      if (mood === 'smile') return '<span class="mood-badge smile">✦</span>';
      return '';
    };

    const kannePortraitHtml = `
      <div class="portrait-frame left ${node.activeSide === 'left' ? 'active' : 'dim'} mood-${leftMood}">
        <div class="portrait-img-wrap">
          <img class="anime-portrait" src="${leftImg}" alt="${kanneName}" />
          ${node.activeSide === 'left' ? moodBadge(leftMood) : ''}
        </div>
        <div class="portrait-name">${kanneName}</div>
      </div>
    `;
    const lawinePortraitHtml = `
      <div class="portrait-frame right ${node.activeSide === 'right' ? 'active' : 'dim'} mood-${rightMood}">
        <div class="portrait-img-wrap">
          <img class="anime-portrait" src="${rightImg}" alt="${lawineName}" />
          ${node.activeSide === 'right' ? moodBadge(rightMood) : ''}
        </div>
        <div class="portrait-name">${lawineName}</div>
      </div>
    `;
    const stagePortraitsHtml = isRichterStandoff
      ? `
          <div class="cutscene-duo-group">
            ${kannePortraitHtml}
            ${lawinePortraitHtml}
          </div>
          <div class="portrait-frame right rival ${node.speaker === 'rival' ? 'active' : 'dim'}">
            <div class="portrait-img-wrap">
              <img class="anime-portrait" src="${this.atlas.guestPortraits.richter}" alt="${richterName}" />
            </div>
            <div class="portrait-name rival-name">${richterName}</div>
          </div>
        `
      : isFrierenReunion
        ? `
            <div class="cutscene-duo-group">
              ${kannePortraitHtml}
              ${lawinePortraitHtml}
            </div>
            <div class="portrait-frame right frieren ${node.speaker === 'frieren' ? 'active' : 'dim'}">
              <div class="portrait-img-wrap">
                <img class="anime-portrait" src="${this.atlas.guestPortraits.frieren}" alt="${frierenName}" />
              </div>
              <div class="portrait-name frieren-name">${frierenName}</div>
            </div>
          `
        : `${kannePortraitHtml}${lawinePortraitHtml}`;

    this.overlayEl.innerHTML = `
      <div class="cutscene-shell">
        <div class="cutscene-top-bar">
          <span class="cutscene-title pixel-box">${loc.title}</span>
          <div class="cutscene-top-actions">
            ${this.renderAudioBtnHtml('cutscene-audio-btn')}
            ${renderLangToggleButton('cutscene-lang-btn')}
            <button class="pixel-btn tiny-btn" id="cutscene-skip-btn" type="button">${ui.skipCutsceneBtn}${skipVoteTag}</button>
          </div>
        </div>

        <div class="cutscene-stage ${isRichterStandoff || isFrierenReunion ? 'standoff-stage' : ''}">
          ${stagePortraitsHtml}
        </div>

        <div class="dialogue-box pixel-box">
          <div class="speaker-tag speaker-${node.speaker}">${loc.speakerName}</div>
          <p class="dialogue-text">${loc.text}</p>
          <div class="cutscene-next-row">
            <button class="pixel-btn primary-btn" id="cutscene-next-btn" type="button">
              ${ui.continueCutsceneBtn}${advVoteTag}
            </button>
          </div>
        </div>
      </div>
    `;

    this.bindAudioButton(this.overlayEl.querySelector('#cutscene-audio-btn'));
    this.overlayEl.querySelector('#cutscene-lang-btn')!.addEventListener('click', () => {
      this.audio.playUiClick();
      toggleLocale();
    });

    this.overlayEl.querySelector('#cutscene-skip-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'cutscene_skip' });
    });

    this.overlayEl.querySelector('#cutscene-next-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'cutscene_advance' });
    });
  }

  private renderStagePrep(snap: RoomSnapshot, player: PlayerState): void {
    const locale = getLocale();
    const ui = getUiStrings(locale);
    const charTxt = getCharacterText(player.characterId, locale);
    const partner = snap.players.find((p) => p.id !== player.id) ?? null;
    const currentStage = STAGES[snap.stageId];
    const nextStageId = currentStage?.nextStageId ?? null;
    const nextStageName = nextStageId ? getStageName(nextStageId, locale) : null;
    const learnable = getLearnableSkillsForCharacter(player.characterId);
    const equippedIds = new Set(player.skills.map((s) => s.id));
    const unlearned = learnable.filter((s) => !equippedIds.has(s.id));

    const equippedHtml = player.skills
      .map((slot) => {
        const cfg = SKILLS[slot.id];
        const sTxt = getSkillText(slot.id, locale);
        const isMax = slot.level >= MAX_SKILL_LEVEL;
        const req = getSkillUpgradeRequirement(slot.level);
        const curSummary = sTxt.levelSummaries[slot.level - 1] ?? cfg.levels[slot.level - 1].summary;
        const nextSummary = !isMax
          ? (sTxt.levelSummaries[slot.level] ?? cfg.levels[slot.level].summary)
          : null;
        const levelMet = req ? player.level >= req.minPlayerLevel : false;
        const spMet = req ? player.sp >= req.spCost : false;
        const canUpgrade = !isMax && levelMet && spMet;
        const btnLabel = isMax
          ? 'MAX'
          : !levelMet && req
            ? ui.prepNeedLvBtn(req.minPlayerLevel, req.spCost)
            : ui.prepUpgradeBtn(req?.spCost ?? 1);
        return `
          <div class="prep-skill-card pixel-box elem-${cfg.element}">
            <div class="prep-skill-head">
              <img class="pixel-img prep-icon" src="${this.atlas.skillIconUrls[slot.id]}" alt="${sTxt.name}" />
              <div class="prep-skill-info">
                <div class="prep-skill-title">${sTxt.name} <span class="lv-tag">Lv.${slot.level}/${MAX_SKILL_LEVEL}</span></div>
                <div class="prep-skill-sub">${sTxt.subtitle}</div>
              </div>
              <button class="pixel-btn small-btn ${canUpgrade ? 'primary-btn' : 'disabled-btn'}"
                data-upgrade-skill="${slot.id}" ${canUpgrade ? '' : 'disabled'} type="button">
                ${btnLabel}
              </button>
            </div>
            <div class="prep-skill-desc">${ui.prepCurrentLabel}${curSummary}${nextSummary ? `${ui.prepNextLabel}<strong>${nextSummary}</strong>` : ''}</div>
          </div>
        `;
      })
      .join('');

    const learnHtml = unlearned
      .map((cfg) => {
        const sTxt = getSkillText(cfg.id, locale);
        const slotsFull = player.skills.length >= MAX_SKILL_SLOTS;
        const canLearn = !slotsFull && player.sp >= 1;
        return `
          <div class="prep-skill-card pixel-box learnable elem-${cfg.element}">
            <div class="prep-skill-head">
              <img class="pixel-img prep-icon" src="${this.atlas.skillIconUrls[cfg.id]}" alt="${sTxt.name}" />
              <div class="prep-skill-info">
                <div class="prep-skill-title">${sTxt.name} <span class="new-tag">${ui.prepLearnableTag}</span></div>
                <div class="prep-skill-sub">${sTxt.subtitle}</div>
              </div>
              <button class="pixel-btn small-btn ${canLearn ? 'accent-btn' : 'disabled-btn'}"
                data-learn-skill="${cfg.id}" ${canLearn ? '' : 'disabled'} type="button">
                ${slotsFull ? ui.prepSlotsFullBtn : ui.prepLearnBtn}
              </button>
            </div>
            <div class="prep-skill-desc">${sTxt.description}</div>
          </div>
        `;
      })
      .join('');

    const statsHtml = STAT_LIST.map((st) => {
      const stTxt = getStatText(st.id, locale);
      const rank = player.stats[st.id];
      const isMax = rank >= st.maxRank;
      const cost = getStatUpgradeCost(rank);
      const canAdd = !isMax && player.ap >= cost;
      const pips = Array.from({ length: st.maxRank }, (_, i) =>
        `<span class="pip ${i < rank ? 'filled' : ''}"></span>`,
      ).join('');

      return `
        <div class="prep-stat-row pixel-box">
          <div class="prep-stat-meta">
            <div class="prep-stat-top">
              <strong>${stTxt.name} <span class="lv-tag">${rank}/${st.maxRank}</span></strong>
              <span class="stat-bonus">${stTxt.perRankLabel}</span>
            </div>
            <div class="prep-stat-desc">${stTxt.shortDesc}</div>
            <div class="stat-pips">${pips}</div>
          </div>
          <button class="pixel-btn small-btn ${canAdd ? 'primary-btn' : 'disabled-btn'}"
            data-alloc-stat="${st.id}" ${canAdd ? '' : 'disabled'} type="button">
            ${isMax ? 'MAX' : `+1 (${cost} AP)`}
          </button>
        </div>
      `;
    }).join('');

    const unspentNotice = player.ready && partner
      ? `<span class="ready-tip">${ui.coopPrepWaiting}</span>`
      : player.sp > 0 || player.ap > 0
        ? `<span class="unspent-tip">${ui.prepUnspentNotice(player.sp, player.ap)}</span>`
        : `<span class="ready-tip">${ui.prepReadyNotice}</span>`;

    const partnerStatusPill = partner
      ? `<span class="prep-partner-pill ${partner.ready ? 'ready' : ''}">${escapeHtml(partner.name)}: ${partner.ready ? ui.coopPartnerReady : ui.coopPartnerPreparing}</span>`
      : '';

    this.overlayEl.innerHTML = `
      <div class="prep-shell">
        <div class="prep-header pixel-box">
          <div class="prep-char-summary">
            <img class="anime-portrait prep-portrait" src="${this.atlas.characters[player.characterId].portraitUrls.smile}" alt="${charTxt.name}" />
            <div>
              <div class="prep-title-row">
                <h2>${ui.prepTitle}</h2>
                ${snap.lastBossBountyXp > 0 ? `<span class="prep-bounty-pill">${ui.prepBountyPill(snap.lastBossBountyXp)}</span>` : ''}
                ${partnerStatusPill}
              </div>
              <div class="prep-sub">
                ${ui.prepSub(charTxt.name, player.level, Math.ceil(player.hp), player.maxHp, nextStageName ?? ui.prepJourneyEnd)}
              </div>
            </div>
          </div>

          <div class="prep-wallet">
            <div class="wallet-pill sp">${ui.prepSpWallet} <strong>${player.sp}</strong></div>
            <div class="wallet-pill ap">${ui.prepApWallet} <strong>${player.ap}</strong></div>
            ${this.renderAudioBtnHtml('prep-audio-btn')}
            ${renderLangToggleButton('prep-lang-btn')}
          </div>
        </div>

        <div class="prep-columns">
          <section class="prep-col">
            <h3 class="prep-col-title">${ui.prepSkillsHeader(player.skills.length, MAX_SKILL_SLOTS)}</h3>
            <div class="prep-list">
              ${equippedHtml}
              ${learnHtml}
            </div>
          </section>

          <section class="prep-col">
            <h3 class="prep-col-title">${ui.prepStatsHeader}</h3>
            <div class="prep-list">${statsHtml}</div>
          </section>
        </div>

        <div class="prep-footer pixel-box">
          ${unspentNotice}
          <div class="prep-footer-btns">
            <button class="pixel-btn tiny-btn" id="prep-lobby-btn" type="button">${ui.returnLobbyBtn}</button>
            ${
              partner && player.ready
                ? `<button class="pixel-btn secondary-btn" id="prep-cancel-ready-btn" type="button">${ui.coopPrepCancelReady}</button>`
                : `<button class="pixel-btn primary-btn" id="prep-ready-btn" type="button">${ui.prepDepartBtn(nextStageName)}</button>`
            }
          </div>
        </div>
      </div>
    `;

    this.bindAudioButton(this.overlayEl.querySelector('#prep-audio-btn'));
    this.overlayEl.querySelector('#prep-lang-btn')!.addEventListener('click', () => {
      this.audio.playUiClick();
      toggleLocale();
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-upgrade-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sendCmd({
          type: 'prep_upgrade_skill',
          skillId: btn.dataset.upgradeSkill as PlayerState['skills'][number]['id'],
        });
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-learn-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sendCmd({
          type: 'prep_learn_skill',
          skillId: btn.dataset.learnSkill as PlayerState['skills'][number]['id'],
        });
      });
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-alloc-stat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sendCmd({
          type: 'prep_allocate_stat',
          statId: btn.dataset.allocStat as keyof PlayerState['stats'],
        });
      });
    });

    this.overlayEl.querySelector('#prep-ready-btn')?.addEventListener('click', () => {
      this.sendCmd({ type: 'prep_ready', ready: true });
    });

    this.overlayEl.querySelector('#prep-cancel-ready-btn')?.addEventListener('click', () => {
      this.sendCmd({ type: 'prep_ready', ready: false });
    });

    this.overlayEl.querySelector('#prep-lobby-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });
  }

  private renderEndScreen(snap: RoomSnapshot, player: PlayerState): void {
    const locale = getLocale();
    const ui = getUiStrings(locale);
    const victory = snap.phase === 'VICTORY';
    const charTxt = getCharacterText(player.characterId, locale);
    const partner = snap.players.find((p) => p.id !== player.id) ?? null;
    const mood = victory ? 'smile' : 'flustered';
    const stageName = getStageName(snap.stageId, locale);
    const elapsedSec = Math.floor(snap.stageElapsed);

    const skillsBadges = player.skills
      .map((s) => {
        const sTxt = getSkillText(s.id, locale);
        return `<span class="end-skill-chip"><img class="pixel-img" src="${this.atlas.skillIconUrls[s.id]}" alt="" />${sTxt.name} Lv.${s.level}</span>`;
      })
      .join('');

    const partnerRowHtml = partner
      ? `<div class="end-partner-summary">${ui.coopPartnerTag}: <strong>${escapeHtml(partner.name)}</strong> (${getCharacterText(partner.characterId, locale).name}) · LV ${partner.level} · ${ui.endStatKills} ${partner.kills}</div>`
      : '';

    const endSubText = victory
      ? ui.endVictorySub(charTxt.name)
      : snap.stageId === 'stage_10_broken_barrier'
        ? ui.endDefeatEarthSub(stageName, elapsedSec)
        : snap.stageId === 'stage_8_frost_ruins'
          ? ui.endDefeatFrostSub(stageName, elapsedSec)
          : snap.objective === 'defeat_boss'
            ? ui.endDefeatBossSub(stageName, elapsedSec)
            : ui.endDefeatNormalSub(stageName, elapsedSec);

    // Grand Finale Commemorative Ending Screen (Pixel Sunset Scene + Twin Portraits + Journey Recap + Role/Co-op Epilogue + Credits!)
    if (victory) {
      if (this.endingSceneOnly) {
        this.overlayEl.innerHTML = `
          <div class="ending-scene-hud">
            <div class="ending-scene-caption pixel-box">
              <span class="ending-scene-fin">FIN</span>
              <span>${ui.endCreditsLine}</span>
            </div>
            <div class="ending-scene-controls">
              ${this.renderAudioBtnHtml('end-audio-btn', true)}
              ${renderLangToggleButton('end-lang-btn', true)}
              <button class="pixel-btn primary-btn tiny-btn" id="end-show-card-btn" type="button">${ui.endShowSummaryBtn}</button>
            </div>
          </div>
        `;
        this.bindAudioButton(this.overlayEl.querySelector('#end-audio-btn'));
        this.overlayEl.querySelector('#end-lang-btn')!.addEventListener('click', () => {
          this.audio.playUiClick();
          toggleLocale();
        });
        this.overlayEl.querySelector('#end-show-card-btn')!.addEventListener('click', () => {
          this.audio.playUiClick();
          this.endingSceneOnly = false;
          if (this.lastSnapshot) this.update(this.lastSnapshot);
        });
        return;
      }

      const kanneTxt = getCharacterText('kanne', locale);
      const lawineTxt = getCharacterText('lawine', locale);
      const isCoopClear = Boolean(partner);
      const quoteText = isCoopClear
        ? ui.endQuoteCoop(player.name, partner!.name)
        : player.characterId === 'kanne'
          ? ui.endQuoteKanne
          : ui.endQuoteLawine;

      const journeyHtml = ui.endJourneySteps
        .map(
          (step, idx) =>
            `<span class="journey-step"><span class="journey-dot">${idx + 1}</span>${step}</span>`,
        )
        .join('<span class="journey-arrow">→</span>');

      const statsBlockHtml = isCoopClear
        ? `
          <div class="end-coop-grid">
            ${snap.players
              .map((pl) => {
                const plChar = getCharacterText(pl.characterId, locale);
                return `
                  <div class="end-coop-card">
                    <div class="end-coop-card-head">
                      <strong>${escapeHtml(pl.name)}</strong>
                      <span class="lv-tag">${plChar.name} · LV ${pl.level}</span>
                    </div>
                    <div class="end-coop-card-nums">
                      <span>${ui.endStatKills} <strong>${pl.kills}</strong></span>
                      <span>${ui.endStatDamage} <strong>${pl.damageDealt}</strong></span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div class="end-stats-grid">
            <div class="end-stat"><span>${ui.endStatChar}</span><strong>${charTxt.name}</strong></div>
            <div class="end-stat"><span>${ui.endStatLevel}</span><strong>LV ${player.level}</strong></div>
            <div class="end-stat"><span>${ui.endStatKills}</span><strong>${player.kills}</strong></div>
            <div class="end-stat"><span>${ui.endStatDamage}</span><strong>${player.damageDealt}</strong></div>
          </div>
        `;

      this.overlayEl.innerHTML = `
        <div class="end-shell finale-shell pixel-box victory">
          <div class="end-shell-lang">
            <button class="pixel-btn tiny-btn" id="end-view-scene-btn" type="button">${ui.endViewSceneBtn}</button>
            ${this.renderAudioBtnHtml('end-audio-btn', true)}
            ${renderLangToggleButton('end-lang-btn', true)}
          </div>

          <div class="finale-portraits">
            <div class="finale-portrait-col">
              <img class="anime-portrait end-portrait" src="${this.atlas.characters.kanne.portraitUrls.smile}" alt="${kanneTxt.name}" />
              <span class="finale-portrait-name">${kanneTxt.name}</span>
            </div>
            <div class="finale-crest">
              <span class="finale-crest-star">✦</span>
              <span class="finale-crest-badge">${isCoopClear ? ui.endCoopBadge : ui.endSoloBadge}</span>
            </div>
            <div class="finale-portrait-col">
              <img class="anime-portrait end-portrait" src="${this.atlas.characters.lawine.portraitUrls.smile}" alt="${lawineTxt.name}" />
              <span class="finale-portrait-name">${lawineTxt.name}</span>
            </div>
          </div>

          <div class="end-kicker">${ui.endFinaleKicker}</div>
          <h2 class="end-title finale-title">${ui.endVictoryTitle}</h2>

          <div class="finale-journey">${journeyHtml}</div>

          <blockquote class="finale-quote">${quoteText}</blockquote>

          ${statsBlockHtml}
          <div class="end-skills-wrap">${skillsBadges}</div>

          <div class="finale-credits">
            <span class="finale-credits-line">${ui.endCreditsLine}</span>
            <span class="finale-fin-mark">— FIN —</span>
          </div>

          <div class="end-actions">
            <button class="pixel-btn primary-btn" id="end-restart-btn" type="button">${ui.endRestartBtn}</button>
            <button class="pixel-btn secondary-btn" id="end-lobby-btn" type="button">${ui.endLobbyBtn}</button>
            ${snap.mode === 'coop' ? `<button class="pixel-btn tiny-btn secondary-btn" id="end-leave-coop-btn" type="button">${ui.coopLeaveRoomBtn}</button>` : ''}
          </div>
        </div>
      `;

      this.bindAudioButton(this.overlayEl.querySelector('#end-audio-btn'));
      this.overlayEl.querySelector('#end-lang-btn')!.addEventListener('click', () => {
        this.audio.playUiClick();
        toggleLocale();
      });
      this.overlayEl.querySelector('#end-view-scene-btn')!.addEventListener('click', () => {
        this.audio.playUiClick();
        this.endingSceneOnly = true;
        if (this.lastSnapshot) this.update(this.lastSnapshot);
      });
      this.overlayEl.querySelector('#end-restart-btn')!.addEventListener('click', () => {
        this.sendCmd({ type: 'restart_run' });
      });
      this.overlayEl.querySelector('#end-lobby-btn')!.addEventListener('click', () => {
        this.sendCmd({ type: 'return_lobby' });
      });
      this.overlayEl.querySelector('#end-leave-coop-btn')?.addEventListener('click', () => {
        this.coopActions.leaveCoop();
      });
      return;
    }

    this.overlayEl.innerHTML = `
      <div class="end-shell pixel-box defeat">
        <div class="end-shell-lang">
          ${this.renderAudioBtnHtml('end-audio-btn')}
          ${renderLangToggleButton('end-lang-btn')}
        </div>
        <img class="anime-portrait end-portrait" src="${this.atlas.characters[player.characterId].portraitUrls[mood]}" alt="${charTxt.name}" />
        <div class="end-kicker">TRIAL FAILED</div>
        <h2 class="end-title">${ui.endDefeatTitle}</h2>
        <p class="end-sub">${endSubText}</p>

        <div class="end-stats-grid">
          <div class="end-stat"><span>${ui.endStatChar}</span><strong>${charTxt.name}</strong></div>
          <div class="end-stat"><span>${ui.endStatLevel}</span><strong>LV ${player.level}</strong></div>
          <div class="end-stat"><span>${ui.endStatKills}</span><strong>${player.kills}</strong></div>
          <div class="end-stat"><span>${ui.endStatDamage}</span><strong>${player.damageDealt}</strong></div>
        </div>

        ${partnerRowHtml}
        <div class="end-skills-wrap">${skillsBadges}</div>

        <div class="end-actions">
          <button class="pixel-btn primary-btn" id="end-restart-btn" type="button">${ui.endRestartBtn}</button>
          <button class="pixel-btn secondary-btn" id="end-lobby-btn" type="button">${ui.endLobbyBtn}</button>
          ${snap.mode === 'coop' ? `<button class="pixel-btn tiny-btn secondary-btn" id="end-leave-coop-btn" type="button">${ui.coopLeaveRoomBtn}</button>` : ''}
        </div>
      </div>
    `;

    this.bindAudioButton(this.overlayEl.querySelector('#end-audio-btn'));
    this.overlayEl.querySelector('#end-lang-btn')!.addEventListener('click', () => {
      this.audio.playUiClick();
      toggleLocale();
    });

    this.overlayEl.querySelector('#end-restart-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'restart_run' });
    });

    this.overlayEl.querySelector('#end-lobby-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });

    this.overlayEl.querySelector('#end-leave-coop-btn')?.addEventListener('click', () => {
      this.coopActions.leaveCoop();
    });
  }
}
