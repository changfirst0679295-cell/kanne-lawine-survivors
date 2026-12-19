import { CHARACTER_LIST, getKanneWaterEmpowerBonus } from '@shared/config/characters.js';
import { CUTSCENES } from '@shared/config/cutscenes.js';
import { SKILLS, getLearnableSkillsForCharacter, getSkillUpgradeRequirement } from '@shared/config/skills.js';
import { STAGES } from '@shared/config/stages.js';
import { STAT_LIST, getStatUpgradeCost } from '@shared/config/stats.js';
import {
  MAX_SKILL_LEVEL,
  MAX_SKILL_SLOTS,
  type ClientCommand,
  type PlayerState,
  type RoomSnapshot,
} from '@shared/types.js';
import { getSpriteAtlas } from '../art/sprites.js';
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

export class UIController {
  private readonly root: HTMLElement;
  private readonly sendCmd: (cmd: ClientCommand) => void;
  private readonly localPlayerId: string;
  private readonly atlas = getSpriteAtlas();

  private overlayEl: HTMLElement;
  private hudEl: HTMLElement;
  private modalEl: HTMLElement;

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
  private hudStageBox!: HTMLElement;
  private hudStageName!: HTMLElement;
  private hudTimerCaption!: HTMLElement;
  private hudTimer!: HTMLElement;
  private hudFloodBadge!: HTMLElement;
  private hudKills!: HTMLElement;
  private hudBossWrap!: HTMLElement;
  private hudBossName!: HTMLElement;
  private hudBossPhase!: HTMLElement;
  private hudBossTickLow!: HTMLElement;
  private hudBossFill!: HTMLElement;
  private hudBossHpText!: HTMLElement;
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
  private hudSkills!: HTMLElement;
  private hudQuickPerks!: HTMLElement;

  private lastSnapshot: RoomSnapshot | null = null;
  private lastOverlayKey = '';
  private lastHudSkillsKey = '';
  private lastQuickPerkKey = '';
  private lastHudCharId = '';
  private showCoopModal = false;
  private hintsMode: 'auto' | 'on' | 'off' = 'auto';

  constructor(
    root: HTMLElement,
    localPlayerId: string,
    sendCmd: (cmd: ClientCommand) => void,
  ) {
    this.root = root;
    this.localPlayerId = localPlayerId;
    this.sendCmd = sendCmd;

    this.root.innerHTML = `
      <div class="hud-layer hidden" id="hud-layer"></div>
      <div class="overlay-layer" id="overlay-layer"></div>
      <div class="modal-layer hidden" id="modal-layer"></div>
    `;

    this.hudEl = this.root.querySelector('#hud-layer')!;
    this.overlayEl = this.root.querySelector('#overlay-layer')!;
    this.modalEl = this.root.querySelector('#modal-layer')!;

    this.mountHudSkeleton();

    onLocaleChange(() => {
      this.refreshStaticHudLabels();
      this.lastOverlayKey = '';
      this.lastHudSkillsKey = '';
      this.lastQuickPerkKey = '';
      this.lastHudCharId = '';
      if (this.showCoopModal) {
        this.renderCoopModal();
      }
      if (this.lastSnapshot) {
        this.update(this.lastSnapshot);
      }
    });
  }

  private mountHudSkeleton(): void {
    const ui = getUiStrings();
    this.hudEl.innerHTML = `
      <div class="hud-top">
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

        <div class="hud-center-col">
          <div class="hud-stage-box pixel-box" id="hud-stage-box">
            <span class="hud-stage-name" id="hud-stage-name"></span>
            <span class="hud-timer-caption hidden" id="hud-timer-caption">${ui.hudVanguardCaption}</span>
            <span class="hud-timer" id="hud-timer">01:15</span>
          </div>
          <div class="hud-boss-wrap pixel-box hidden" id="hud-boss-wrap">
            <div class="hud-boss-head">
              <span class="hud-boss-name" id="hud-boss-name"></span>
              <span class="hud-boss-phase" id="hud-boss-phase"></span>
            </div>
            <div class="bar-track boss-track">
              <div class="bar-fill boss-fill" id="hud-boss-fill"></div>
              <span class="boss-tick" id="hud-boss-tick-low" style="left: 30%"></span>
              <span class="boss-tick" style="left: 65%"></span>
              <span class="bar-label" id="hud-boss-hp-text">14500 / 14500</span>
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
    this.hudStageBox = this.hudEl.querySelector('#hud-stage-box')!;
    this.hudStageName = this.hudEl.querySelector('#hud-stage-name')!;
    this.hudTimerCaption = this.hudEl.querySelector('#hud-timer-caption')!;
    this.hudTimer = this.hudEl.querySelector('#hud-timer')!;
    this.hudFloodBadge = this.hudEl.querySelector('#hud-flood-badge')!;
    this.hudBossWrap = this.hudEl.querySelector('#hud-boss-wrap')!;
    this.hudBossName = this.hudEl.querySelector('#hud-boss-name')!;
    this.hudBossPhase = this.hudEl.querySelector('#hud-boss-phase')!;
    this.hudBossTickLow = this.hudEl.querySelector('#hud-boss-tick-low')!;
    this.hudBossFill = this.hudEl.querySelector('#hud-boss-fill')!;
    this.hudBossHpText = this.hudEl.querySelector('#hud-boss-hp-text')!;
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
    return [
      getLocale(),
      snap.phase,
      snap.stageId,
      snap.storyEnabled,
      snap.cutscene ? `${snap.cutscene.scriptId}:${snap.cutscene.nodeId}:${snap.cutscene.votesAdvance.length}` : '',
      p.characterId,
      p.sp,
      p.ap,
      p.hp,
      p.maxHp,
      p.level,
      p.kills,
      p.damageDealt,
      p.ready,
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
    this.hudHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

    const xpPct = Math.max(0, Math.min(100, (player.xp / player.xpToNext) * 100));
    this.hudXpFill.style.width = `${xpPct.toFixed(1)}%`;

    this.hudLvText.textContent = `LV ${player.level}`;
    this.hudSpText.textContent = `${player.sp}`;
    this.hudApText.textContent = `${player.ap}`;
    this.hudKills.textContent = `${player.kills}`;

    const kanneEmpowered =
      player.characterId === 'kanne' && (player.inWaterSource || player.waterChargeTimer > 0);
    if (kanneEmpowered) {
      const bonus = getKanneWaterEmpowerBonus(player.level, true);
      this.hudWaterBadge.classList.remove('hidden');
      this.hudWaterBadge.classList.toggle('carrying', !player.inWaterSource);
      this.hudWaterBadge.textContent = player.inWaterSource
        ? ui.hudWaterActive(bonus.damagePctLabel)
        : ui.hudWaterCarry(Math.ceil(player.waterChargeTimer), bonus.damagePctLabel);
    } else {
      this.hudWaterBadge.classList.add('hidden');
      this.hudWaterBadge.classList.remove('carrying');
    }
    this.hudRushBadge.classList.toggle('hidden', player.rushTimer <= 0);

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
    } else {
      this.hudFloodBadge.classList.add('hidden');
    }

    // Dedicated Boss HP Bar replaces the stage timer box so top-center never stacks vertically!
    if (snap.bossActive && snap.bossMaxHp > 0) {
      const bossEntity = snap.enemies.find((e) => e.isBoss && e.hp > 0);
      const isFrostWyrm = bossEntity?.type === 'boss_frost_wyrm';
      this.hudStageBox.classList.add('hidden');
      this.hudBossWrap.classList.remove('hidden');
      this.hudBossWrap.classList.toggle('phase-2', snap.bossPhase === 2);
      this.hudBossWrap.classList.toggle('phase-3', snap.bossPhase >= 3);
      this.hudBossTickLow.style.left = isFrostWyrm ? '35%' : '30%';
      this.hudBossName.textContent = getStageBossName(snap.stageId, snap.bossName, locale);
      const liveCores = isFrostWyrm
        ? snap.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0).length
        : 0;
      this.hudBossPhase.textContent =
        isFrostWyrm && bossEntity && bossEntity.channelTimer > 0
          ? liveCores <= 1
            ? ui.hudBossChannelOne(bossEntity.channelTimer.toFixed(1))
            : ui.hudBossChannelMulti(bossEntity.channelTimer.toFixed(1), liveCores)
          : snap.bossPhase >= 3
            ? isFrostWyrm
              ? ui.hudBossPhase3Wyrm
              : ui.hudBossPhase3Behemoth
            : snap.bossPhase === 2
              ? isFrostWyrm
                ? ui.hudBossPhase2Wyrm
                : ui.hudBossPhase2Behemoth
              : ui.hudBossPhase1;
      const bossPct = Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100));
      this.hudBossFill.style.width = `${bossPct.toFixed(1)}%`;
      this.hudBossHpText.textContent = `${Math.ceil(snap.bossHp)} / ${snap.bossMaxHp}`;
      this.hudEliteWrap.classList.add('hidden');
    } else {
      this.hudStageBox.classList.remove('hidden');
      this.hudBossWrap.classList.add('hidden');
      // Elite HP bar for normal stages
      const elite = snap.enemies.find((e) => e.isElite && !e.isBoss && e.hp > 0);
      if (elite) {
        this.hudEliteWrap.classList.remove('hidden');
        this.hudEliteTitle.textContent = ui.hudEliteTitle((stage?.index ?? 1) === 1);
        this.hudEliteFill.style.width = `${Math.max(0, (elite.hp / elite.maxHp) * 100).toFixed(1)}%`;
      } else {
        this.hudEliteWrap.classList.add('hidden');
      }
    }

    // Bottom translucent ticker banner (never blocks center view; yields to quick perks!)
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

    // Hint bar: auto shows ONLY on Stage 1 tutorial (Stages 2-8 stay clean unless player clicks toggle!)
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

    // Equipped skills strip (renders only learned skills so top-right HUD stays ultra-clean!)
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

    // Non-pausing 1 / 2 / 3 quick tactical perks on level up!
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
        this.renderLobby(snap, player);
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

  private renderLobby(snap: RoomSnapshot, player: PlayerState): void {
    const locale = getLocale();
    const ui = getUiStrings(locale);

    const cardsHtml = CHARACTER_LIST.map((ch) => {
      const selected = player.characterId === ch.id;
      const charTxt = getCharacterText(ch.id, locale);
      const startSkillTxt = getSkillText(ch.startingSkill, locale);
      const spriteSet = this.atlas.characters[ch.id];
      return `
        <button class="char-card pixel-box ${selected ? 'selected' : ''} elem-${ch.element}" data-select-char="${ch.id}" type="button">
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

    this.overlayEl.innerHTML = `
      <div class="lobby-shell">
        <div class="title-header pixel-box">
          <div class="title-header-lang">${renderLangToggleButton('lobby-lang-btn')}</div>
          <div class="title-kicker">${ui.lobbyKicker}</div>
          <h1 class="game-title">${ui.lobbyTitle}</h1>
          <p class="game-subtitle">${ui.lobbySubtitle}</p>
        </div>

        <div class="char-grid">${cardsHtml}</div>

        <div class="lobby-controls pixel-box">
          <label class="story-toggle">
            <input type="checkbox" id="story-toggle-input" ${snap.storyEnabled ? 'checked' : ''} />
            <span class="toggle-box"></span>
            <span class="toggle-text">
              <strong>${snap.storyEnabled ? ui.storyToggleOn : ui.storyToggleOff}</strong>
              <small>${ui.storyToggleDesc}</small>
            </span>
          </label>

          <div class="lobby-actions">
            <button class="pixel-btn primary-btn" id="start-solo-btn" type="button">
              ${ui.startSoloBtn}
            </button>
            <button class="pixel-btn secondary-btn" id="open-coop-btn" type="button">
              ${ui.coopBtn}
            </button>
          </div>
        </div>

        <div class="lobby-footer-tips">
          ${ui.lobbyFooterHtml}
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#lobby-lang-btn')!.addEventListener('click', () => {
      toggleLocale();
    });

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-select-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.selectChar as 'kanne' | 'lawine';
        this.sendCmd({ type: 'select_character', characterId: id });
      });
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

    this.overlayEl.querySelector('#open-coop-btn')!.addEventListener('click', () => {
      this.showCoopModal = true;
      this.renderCoopModal();
    });
  }

  private renderCoopModal(): void {
    if (!this.showCoopModal) {
      this.modalEl.classList.add('hidden');
      this.modalEl.innerHTML = '';
      return;
    }

    const ui = getUiStrings();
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
          <div class="coop-preview-form">
            <label>
              ${ui.coopPasscodeLabel}
              <input type="password" placeholder="${ui.coopPasscodePlaceholder}" disabled />
            </label>
            <label>
              ${ui.coopRoomCodeLabel}
              <input type="text" placeholder="${ui.coopRoomCodePlaceholder}" disabled />
            </label>
          </div>
          <div class="modal-note">
            ${ui.coopModalNote}
          </div>
        </div>
        <div class="modal-footer">
          <button class="pixel-btn primary-btn" id="close-coop-modal-ok" type="button">${ui.returnLobbyBtn}</button>
        </div>
      </div>
    `;

    const close = () => {
      this.showCoopModal = false;
      this.renderCoopModal();
    };
    this.modalEl.querySelector('#close-coop-modal')!.addEventListener('click', close);
    this.modalEl.querySelector('#close-coop-modal-ok')!.addEventListener('click', close);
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

    const leftMood = node.leftMood ?? 'neutral';
    const rightMood = node.rightMood ?? 'neutral';
    const leftImg = this.atlas.characters.kanne.portraitUrls[leftMood];
    const rightImg = this.atlas.characters.lawine.portraitUrls[rightMood];

    const moodBadge = (mood: string) => {
      if (mood === 'flustered') return '<span class="mood-badge flustered">💧</span>';
      if (mood === 'angry') return '<span class="mood-badge angry">💢</span>';
      if (mood === 'smile') return '<span class="mood-badge smile">✦</span>';
      return '';
    };

    this.overlayEl.innerHTML = `
      <div class="cutscene-shell">
        <div class="cutscene-top-bar">
          <span class="cutscene-title pixel-box">${loc.title}</span>
          <div class="cutscene-top-actions">
            ${renderLangToggleButton('cutscene-lang-btn')}
            <button class="pixel-btn tiny-btn" id="cutscene-skip-btn" type="button">${ui.skipCutsceneBtn}</button>
          </div>
        </div>

        <div class="cutscene-stage">
          <div class="portrait-frame left ${node.activeSide === 'left' ? 'active' : 'dim'} mood-${leftMood}">
            <div class="portrait-img-wrap">
              <img class="anime-portrait" src="${leftImg}" alt="${kanneName}" />
              ${node.activeSide === 'left' ? moodBadge(leftMood) : ''}
            </div>
            <div class="portrait-name">${kanneName}</div>
          </div>

          <div class="portrait-frame right ${node.activeSide === 'right' ? 'active' : 'dim'} mood-${rightMood}">
            <div class="portrait-img-wrap">
              <img class="anime-portrait" src="${rightImg}" alt="${lawineName}" />
              ${node.activeSide === 'right' ? moodBadge(rightMood) : ''}
            </div>
            <div class="portrait-name">${lawineName}</div>
          </div>
        </div>

        <div class="dialogue-box pixel-box">
          <div class="speaker-tag speaker-${node.speaker}">${loc.speakerName}</div>
          <p class="dialogue-text">${loc.text}</p>
          <div class="cutscene-next-row">
            <button class="pixel-btn primary-btn" id="cutscene-next-btn" type="button">
              ${ui.continueCutsceneBtn}
            </button>
          </div>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#cutscene-lang-btn')!.addEventListener('click', () => {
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

    const unspentNotice =
      player.sp > 0 || player.ap > 0
        ? `<span class="unspent-tip">${ui.prepUnspentNotice(player.sp, player.ap)}</span>`
        : `<span class="ready-tip">${ui.prepReadyNotice}</span>`;

    this.overlayEl.innerHTML = `
      <div class="prep-shell">
        <div class="prep-header pixel-box">
          <div class="prep-char-summary">
            <img class="anime-portrait prep-portrait" src="${this.atlas.characters[player.characterId].portraitUrls.smile}" alt="${charTxt.name}" />
            <div>
              <div class="prep-title-row">
                <h2>${ui.prepTitle}</h2>
                ${snap.lastBossBountyXp > 0 ? `<span class="prep-bounty-pill">${ui.prepBountyPill(snap.lastBossBountyXp)}</span>` : ''}
              </div>
              <div class="prep-sub">
                ${ui.prepSub(charTxt.name, player.level, Math.ceil(player.hp), player.maxHp, nextStageName ?? ui.prepJourneyEnd)}
              </div>
            </div>
          </div>

          <div class="prep-wallet">
            <div class="wallet-pill sp">${ui.prepSpWallet} <strong>${player.sp}</strong></div>
            <div class="wallet-pill ap">${ui.prepApWallet} <strong>${player.ap}</strong></div>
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
            <button class="pixel-btn primary-btn" id="prep-ready-btn" type="button">
              ${ui.prepDepartBtn(nextStageName)}
            </button>
          </div>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#prep-lang-btn')!.addEventListener('click', () => {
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

    this.overlayEl.querySelector('#prep-ready-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'prep_ready', ready: true });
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
    const mood = victory ? 'smile' : 'flustered';
    const stageName = getStageName(snap.stageId, locale);
    const elapsedSec = Math.floor(snap.stageElapsed);

    const skillsBadges = player.skills
      .map((s) => {
        const sTxt = getSkillText(s.id, locale);
        return `<span class="end-skill-chip"><img class="pixel-img" src="${this.atlas.skillIconUrls[s.id]}" alt="" />${sTxt.name} Lv.${s.level}</span>`;
      })
      .join('');

    const endSubText = victory
      ? ui.endVictorySub(charTxt.name)
      : snap.stageId === 'stage_8_frost_ruins'
        ? ui.endDefeatFrostSub(stageName, elapsedSec)
        : snap.objective === 'defeat_boss'
          ? ui.endDefeatBossSub(stageName, elapsedSec)
          : ui.endDefeatNormalSub(stageName, elapsedSec);

    this.overlayEl.innerHTML = `
      <div class="end-shell pixel-box ${victory ? 'victory' : 'defeat'}">
        <div class="end-shell-lang">${renderLangToggleButton('end-lang-btn')}</div>
        <img class="anime-portrait end-portrait" src="${this.atlas.characters[player.characterId].portraitUrls[mood]}" alt="${charTxt.name}" />
        <div class="end-kicker">${victory ? 'CHAPTER COMPLETE' : 'TRIAL FAILED'}</div>
        <h2 class="end-title">${victory ? ui.endVictoryTitle : ui.endDefeatTitle}</h2>
        <p class="end-sub">${endSubText}</p>

        <div class="end-stats-grid">
          <div class="end-stat"><span>${ui.endStatChar}</span><strong>${charTxt.name}</strong></div>
          <div class="end-stat"><span>${ui.endStatLevel}</span><strong>LV ${player.level}</strong></div>
          <div class="end-stat"><span>${ui.endStatKills}</span><strong>${player.kills}</strong></div>
          <div class="end-stat"><span>${ui.endStatDamage}</span><strong>${player.damageDealt}</strong></div>
        </div>

        <div class="end-skills-wrap">${skillsBadges}</div>

        <div class="end-actions">
          <button class="pixel-btn primary-btn" id="end-restart-btn" type="button">${ui.endRestartBtn}</button>
          <button class="pixel-btn secondary-btn" id="end-lobby-btn" type="button">${ui.endLobbyBtn}</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#end-lang-btn')!.addEventListener('click', () => {
      toggleLocale();
    });

    this.overlayEl.querySelector('#end-restart-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'restart_run' });
    });

    this.overlayEl.querySelector('#end-lobby-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });
  }
}
