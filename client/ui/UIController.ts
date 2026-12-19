import { CHARACTER_LIST, CHARACTERS, getKanneWaterEmpowerBonus } from '@shared/config/characters.js';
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
  private hudEliteFill!: HTMLElement;
  private hudBanner!: HTMLElement;
  private hudBannerTitle!: HTMLElement;
  private hudBannerSub!: HTMLElement;
  private hudHint!: HTMLElement;
  private hudHintToggleBtn!: HTMLButtonElement;
  private hudSkills!: HTMLElement;
  private hudQuickPerks!: HTMLElement;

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
  }

  private mountHudSkeleton(): void {
    this.hudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-player-card pixel-box">
          <img class="hud-portrait anime-portrait" id="hud-portrait" alt="portrait" />
          <div class="hud-player-meta">
            <div class="hud-name-row">
              <span class="hud-char-name" id="hud-char-name">康涅</span>
              <span class="hud-lv" id="hud-lv">LV 1</span>
              <span class="hud-water-pill hidden" id="hud-water-badge">💧 水源增幅</span>
              <span class="hud-rush-pill hidden" id="hud-rush-badge">⚡ 魔力湧動</span>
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
              <span class="pt-badge kills">擊倒 <strong id="hud-kills">0</strong></span>
            </div>
          </div>
        </div>

        <div class="hud-center-col">
          <div class="hud-stage-box pixel-box" id="hud-stage-box">
            <span class="hud-stage-name" id="hud-stage-name">魔法學校・庭院演習場</span>
            <span class="hud-timer-caption hidden" id="hud-timer-caption">前哨倒數</span>
            <span class="hud-timer" id="hud-timer">01:15</span>
          </div>
          <div class="hud-boss-wrap pixel-box hidden" id="hud-boss-wrap">
            <div class="hud-boss-head">
              <span class="hud-boss-name" id="hud-boss-name">古代水道巨獸</span>
              <span class="hud-boss-phase" id="hud-boss-phase">第 1 階段</span>
            </div>
            <div class="bar-track boss-track">
              <div class="bar-fill boss-fill" id="hud-boss-fill"></div>
              <span class="boss-tick" id="hud-boss-tick-low" style="left: 30%"></span>
              <span class="boss-tick" style="left: 65%"></span>
              <span class="bar-label" id="hud-boss-hp-text">14500 / 14500</span>
            </div>
          </div>
          <div class="hud-flood-badge pixel-box hidden" id="hud-flood-badge">🌊 水閘漲潮中</div>
          <div class="hud-elite-wrap pixel-box hidden" id="hud-elite-wrap">
            <div class="hud-elite-title">⚠ 演習菁英魔偶</div>
            <div class="bar-track elite-track">
              <div class="bar-fill elite-fill" id="hud-elite-fill"></div>
            </div>
          </div>
        </div>

        <div class="hud-right-col">
          <div class="hud-skills-box pixel-box" id="hud-skills"></div>
          <div class="hud-right-btns">
            <button class="pixel-btn tiny-btn" id="hud-hint-toggle" type="button">提示:自動</button>
            <button class="pixel-btn tiny-btn" id="hud-lobby-btn" type="button">返回大廳</button>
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
    this.hudEliteFill = this.hudEl.querySelector('#hud-elite-fill')!;
    this.hudBanner = this.hudEl.querySelector('#hud-banner')!;
    this.hudBannerTitle = this.hudEl.querySelector('#hud-banner-title')!;
    this.hudBannerSub = this.hudEl.querySelector('#hud-banner-sub')!;
    this.hudSkills = this.hudEl.querySelector('#hud-skills')!;
    this.hudQuickPerks = this.hudEl.querySelector('#hud-quick-perks')!;
    this.hudHint = this.hudEl.querySelector('#hud-hint')!;
    this.hudHintToggleBtn = this.hudEl.querySelector('#hud-hint-toggle')!;

    this.hudHintToggleBtn.addEventListener('click', () => {
      this.hintsMode = this.hintsMode === 'off' ? 'on' : 'off';
    });

    this.hudEl.querySelector('#hud-lobby-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });
  }

  public update(snapshot: RoomSnapshot): void {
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
    const charCfg = CHARACTERS[player.characterId];
    if (this.lastHudCharId !== player.characterId) {
      this.lastHudCharId = player.characterId;
      this.hudPortrait.src = this.atlas.characters[player.characterId].portraitUrls.neutral;
      this.hudCharName.textContent = charCfg.name;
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
        ? `💧 水源注魔 +${bonus.damagePctLabel}%`
        : `💧 水勢 ${Math.ceil(player.waterChargeTimer)}s (+${bonus.damagePctLabel}%)`;
    } else {
      this.hudWaterBadge.classList.add('hidden');
      this.hudWaterBadge.classList.remove('carrying');
    }
    this.hudRushBadge.classList.toggle('hidden', player.rushTimer <= 0);

    const stage = STAGES[snap.stageId];
    this.hudStageName.textContent = stage ? stage.name : snap.stageId;

    if (snap.objective === 'defeat_boss') {
      if (snap.bossVictoryActive) {
        this.hudTimerCaption.classList.add('hidden');
        this.hudTimer.textContent = '★ 討伐成功！';
        this.hudTimer.classList.add('boss-duel');
      } else if (snap.bossActive) {
        this.hudTimerCaption.classList.add('hidden');
        this.hudTimer.textContent = '⚠ BOSS 決戰';
        this.hudTimer.classList.add('boss-duel');
      } else {
        this.hudTimerCaption.classList.remove('hidden');
        this.hudTimerCaption.textContent = '前哨';
        const rem = Math.max(0, Math.ceil(snap.stageDuration - snap.stageElapsed));
        const mins = Math.floor(rem / 60);
        const secs = rem % 60;
        this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        this.hudTimer.classList.remove('boss-duel');
      }
    } else if (snap.stageSweepActive) {
      this.hudTimerCaption.classList.add('hidden');
      this.hudTimer.textContent = '★ 回收結晶…';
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
      this.hudFloodBadge.textContent = `🌊 水閘漲潮・全圖滿水 ${Math.ceil(snap.floodRemaining)}s`;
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
      this.hudBossName.textContent = snap.bossName ?? '頭目魔物';
      const liveCores = isFrostWyrm
        ? snap.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0).length
        : 0;
      this.hudBossPhase.textContent =
        isFrostWyrm && bossEntity && bossEntity.channelTimer > 0
          ? liveCores <= 1
            ? `✦ 詠唱 ${bossEntity.channelTimer.toFixed(1)}s・剩 1 核（護盾龜裂！）`
            : `❄ 詠唱 ${bossEntity.channelTimer.toFixed(1)}s・剩 ${liveCores} 核！`
          : snap.bossPhase >= 3
            ? isFrostWyrm
              ? '🔥 第 3 階段・極寒暴走！'
              : '🔥 第 3 階段・最終過載'
            : snap.bossPhase === 2
              ? isFrostWyrm
                ? '⚡ 第 2 階段・霜鎧護盾'
                : '⚡ 第 2 階段・水壓護膜'
              : '第 1 階段';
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
        this.hudEliteFill.style.width = `${Math.max(0, (elite.hp / elite.maxHp) * 100).toFixed(1)}%`;
      } else {
        this.hudEliteWrap.classList.add('hidden');
      }
    }

    // Bottom translucent ticker banner (never blocks center view; yields to quick perks!)
    const hasQuickPerks = Boolean(player.pendingQuickPerks);
    if (snap.activeBanner && !hasQuickPerks) {
      this.hudBanner.classList.remove('hidden');
      this.hudBannerTitle.textContent = snap.activeBanner.title;
      this.hudBannerSub.textContent = snap.activeBanner.subtitle ? `— ${snap.activeBanner.subtitle}` : '';
    } else {
      this.hudBanner.classList.add('hidden');
    }

    // Hint bar: auto shows ONLY on Stage 1 tutorial (Stages 2-8 stay clean unless player clicks toggle!)
    const stageIdx = stage?.index ?? 1;
    const hintsActive =
      this.hintsMode === 'on' || (this.hintsMode === 'auto' && stageIdx === 1);
    this.hudHintToggleBtn.textContent = hintsActive ? '提示:開' : '提示:關';
    if (snap.activeHint && hintsActive && !hasQuickPerks && !snap.activeBanner) {
      this.hudHint.classList.remove('hidden');
      this.hudHint.textContent = snap.activeHint;
    } else {
      this.hudHint.classList.add('hidden');
    }

    // Equipped skills strip
    const skillsKey = player.skills.map((s) => `${s.id}:${s.level}`).join(',');
    if (skillsKey !== this.lastHudSkillsKey) {
      this.lastHudSkillsKey = skillsKey;
      this.hudSkills.innerHTML = Array.from({ length: MAX_SKILL_SLOTS }, (_, idx) => {
        const slot = player.skills[idx];
        if (!slot) {
          return `<div class="hud-skill-slot empty"><span>空</span></div>`;
        }
        const cfg = SKILLS[slot.id];
        return `
          <div class="hud-skill-slot elem-${cfg.element}" title="${cfg.name} Lv.${slot.level}">
            <img class="pixel-img" src="${this.atlas.skillIconUrls[slot.id]}" alt="${cfg.name}" />
            <span class="slot-lv">Lv.${slot.level}</span>
          </div>
        `;
      }).join('');
    }

    // Non-pausing 1 / 2 / 3 quick tactical perks on level up!
    const perkKey = player.pendingQuickPerks
      ? player.pendingQuickPerks.map((q) => q.id).join(',')
      : '';
    if (perkKey !== this.lastQuickPerkKey) {
      this.lastQuickPerkKey = perkKey;
      if (!player.pendingQuickPerks) {
        this.hudQuickPerks.classList.add('hidden');
        this.hudQuickPerks.innerHTML = '';
      } else {
        this.hudQuickPerks.classList.remove('hidden');
        this.hudQuickPerks.innerHTML = `
          <div class="quick-perk-header">★ 升級！已獲得 +1 SP / +1 AP — 不暫停秒選本關戰術增益（按 1 / 2 / 3）</div>
          <div class="quick-perk-grid">
            ${player.pendingQuickPerks
              .map(
                (perk, idx) => `
                  <button class="quick-perk-card pixel-box" data-perk-index="${idx}" type="button">
                    <span class="perk-key">[${idx + 1}]</span>
                    <div class="perk-body">
                      <div class="perk-name">${perk.name}</div>
                      <div class="perk-desc">${perk.desc}</div>
                    </div>
                  </button>
                `,
              )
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
    const cardsHtml = CHARACTER_LIST.map((ch) => {
      const selected = player.characterId === ch.id;
      const startSkill = SKILLS[ch.startingSkill];
      const spriteSet = this.atlas.characters[ch.id];
      return `
        <button class="char-card pixel-box ${selected ? 'selected' : ''} elem-${ch.element}" data-select-char="${ch.id}" type="button">
          <div class="char-card-top">
            <img class="char-portrait anime-portrait" src="${spriteSet.portraitUrls.smile}" alt="${ch.name}" />
            <div class="char-heading">
              <div class="char-name-line">
                <span class="char-name">${ch.name}</span>
                <span class="char-en">${ch.enName}</span>
              </div>
              <div class="char-title">${ch.title}</div>
              <div class="char-base-stats">
                <span>HP ${ch.baseHp}</span>
                <span>移速 ${ch.baseSpeed}</span>
              </div>
            </div>
            <img class="char-sprite-preview pixel-img" src="${spriteSet.previewSpriteUrl}" alt="${ch.name} sprite" />
          </div>
          <div class="char-skill-row">
            <img class="pixel-img mini-icon" src="${this.atlas.skillIconUrls[startSkill.id]}" alt="${startSkill.name}" />
            <div>
              <div class="char-skill-name">起始術式：${startSkill.name}</div>
              <div class="char-skill-desc">${startSkill.description}</div>
            </div>
          </div>
          <div class="char-passive">
            <strong>天生特性・${ch.passiveName}：</strong>${ch.passiveDesc}
          </div>
        </button>
      `;
    }).join('');

    this.overlayEl.innerHTML = `
      <div class="lobby-shell">
        <div class="title-header pixel-box">
          <div class="title-kicker">RETRO PIXEL SURVIVORS — 魔法學校畢業 → 五級／四級 → 三級魔法使認證 BOSS（第 1～8 關實裝 / 全 10 關規劃）</div>
          <h1 class="game-title">康涅 × 拉比涅：魔導試煉</h1>
          <p class="game-subtitle">學校畢業 BOSS → 五級峽谷 → 四級古河床 → 三級古堡前哨 → 第 8 關「霜鎧古龍」三級認證決戰！</p>
        </div>

        <div class="char-grid">${cardsHtml}</div>

        <div class="lobby-controls pixel-box">
          <label class="story-toggle">
            <input type="checkbox" id="story-toggle-input" ${snap.storyEnabled ? 'checked' : ''} />
            <span class="toggle-box"></span>
            <span class="toggle-text">
              <strong>幕間劇情演繹：${snap.storyEnabled ? '開啟' : '略過（純戰鬥）'}</strong>
              <small>關卡間角色對話演出，不想看劇情也可關閉或隨時跳過</small>
            </span>
          </label>

          <div class="lobby-actions">
            <button class="pixel-btn primary-btn" id="start-solo-btn" type="button">
              ▶ 開始單人教學關（本機免 Server）
            </button>
            <button class="pixel-btn secondary-btn" id="open-coop-btn" type="button">
              👥 雙人連線（認證制・架構預覽）
            </button>
          </div>
        </div>

        <div class="lobby-footer-tips">
          操作：<strong>WASD / 方向鍵</strong> 移動・自動詠唱・升級按 <strong>1 / 2 / 3</strong> 不暫停秒選・過關進入整備室嚴格分配 <strong>SP / AP</strong>
        </div>
      </div>
    `;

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

    this.modalEl.classList.remove('hidden');
    this.modalEl.innerHTML = `
      <div class="modal-card pixel-box">
        <div class="modal-header">
          <h2>👥 雙人線上合作（認證制權威伺服器預覽）</h2>
          <button class="pixel-btn tiny-btn" id="close-coop-modal" type="button">✕</button>
        </div>
        <div class="modal-body">
          <p class="modal-lead">
            底層模擬核心 <code>shared/</code> 與房間狀態機已原生支援<strong>雙人同步（強制 1 人康涅 ＋ 1 人拉比涅）</strong>與跨玩家「奔流巨球 × 冰箭凍結碎冰」連攜。
          </p>
          <div class="coop-spec-grid">
            <div class="coop-spec-item">
              <strong>單人模式（目前開放）</strong>
              <span>走 <code>LocalTransport</code>，純靜態免費託管、完全零伺服器成本。</span>
            </div>
            <div class="coop-spec-item">
              <strong>雙人模式（下一階段接入）</strong>
              <span>房主輸入通行碼認證開房（控管 <code>MAX_ROOMS</code> 預算上限），隊友憑 6 碼房號免費加入。</span>
            </div>
          </div>
          <div class="coop-preview-form">
            <label>
              房主通行碼（認證開房）
              <input type="password" placeholder="例：FRIEREN-2P-DEV" disabled />
            </label>
            <label>
              或輸入 6 碼房號加入隊友
              <input type="text" placeholder="例：K7M2P9" disabled />
            </label>
          </div>
          <div class="modal-note">
            💡 本次 MVP 先專注完成「教學關手感、基礎像素美術、分支幕間與整備室配點」，確認滿意後即可直接將 <code>server/</code> 接上 WebSocket 啟用線上雙人！
          </div>
        </div>
        <div class="modal-footer">
          <button class="pixel-btn primary-btn" id="close-coop-modal-ok" type="button">了解，返回大廳</button>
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
          <span class="cutscene-title pixel-box">${script.title}</span>
          <button class="pixel-btn tiny-btn" id="cutscene-skip-btn" type="button">略過劇情 ⏭</button>
        </div>

        <div class="cutscene-stage">
          <div class="portrait-frame left ${node.activeSide === 'left' ? 'active' : 'dim'} mood-${leftMood}">
            <div class="portrait-img-wrap">
              <img class="anime-portrait" src="${leftImg}" alt="康涅" />
              ${node.activeSide === 'left' ? moodBadge(leftMood) : ''}
            </div>
            <div class="portrait-name">康涅</div>
          </div>

          <div class="portrait-frame right ${node.activeSide === 'right' ? 'active' : 'dim'} mood-${rightMood}">
            <div class="portrait-img-wrap">
              <img class="anime-portrait" src="${rightImg}" alt="拉比涅" />
              ${node.activeSide === 'right' ? moodBadge(rightMood) : ''}
            </div>
            <div class="portrait-name">拉比涅</div>
          </div>
        </div>

        <div class="dialogue-box pixel-box">
          <div class="speaker-tag speaker-${node.speaker}">${node.speakerName}</div>
          <p class="dialogue-text">${node.text}</p>
          <div class="cutscene-next-row">
            <button class="pixel-btn primary-btn" id="cutscene-next-btn" type="button">
              繼續（Space） ▶
            </button>
          </div>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#cutscene-skip-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'cutscene_skip' });
    });

    this.overlayEl.querySelector('#cutscene-next-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'cutscene_advance' });
    });
  }

  private renderStagePrep(snap: RoomSnapshot, player: PlayerState): void {
    const charCfg = CHARACTERS[player.characterId];
    const currentStage = STAGES[snap.stageId];
    const nextStage = currentStage?.nextStageId ? STAGES[currentStage.nextStageId] : null;
    const learnable = getLearnableSkillsForCharacter(player.characterId);
    const equippedIds = new Set(player.skills.map((s) => s.id));
    const unlearned = learnable.filter((s) => !equippedIds.has(s.id));

    const equippedHtml = player.skills
      .map((slot) => {
        const cfg = SKILLS[slot.id];
        const isMax = slot.level >= MAX_SKILL_LEVEL;
        const req = getSkillUpgradeRequirement(slot.level);
        const curLv = cfg.levels[slot.level - 1];
        const nextLv = !isMax ? cfg.levels[slot.level] : null;
        const levelMet = req ? player.level >= req.minPlayerLevel : false;
        const spMet = req ? player.sp >= req.spCost : false;
        const canUpgrade = !isMax && levelMet && spMet;
        const btnLabel = isMax
          ? 'MAX'
          : !levelMet && req
            ? `需 LV ${req.minPlayerLevel} (${req.spCost} SP)`
            : `升級 (${req?.spCost ?? 1} SP)`;
        return `
          <div class="prep-skill-card pixel-box elem-${cfg.element}">
            <div class="prep-skill-head">
              <img class="pixel-img prep-icon" src="${this.atlas.skillIconUrls[slot.id]}" alt="${cfg.name}" />
              <div class="prep-skill-info">
                <div class="prep-skill-title">${cfg.name} <span class="lv-tag">Lv.${slot.level}/${MAX_SKILL_LEVEL}</span></div>
                <div class="prep-skill-sub">${cfg.subtitle}</div>
              </div>
              <button class="pixel-btn small-btn ${canUpgrade ? 'primary-btn' : 'disabled-btn'}"
                data-upgrade-skill="${slot.id}" ${canUpgrade ? '' : 'disabled'} type="button">
                ${btnLabel}
              </button>
            </div>
            <div class="prep-skill-desc">目前：${curLv.summary}${nextLv ? ` → 下一級：<strong>${nextLv.summary}</strong>` : ''}</div>
          </div>
        `;
      })
      .join('');

    const learnHtml = unlearned
      .map((cfg) => {
        const slotsFull = player.skills.length >= MAX_SKILL_SLOTS;
        const canLearn = !slotsFull && player.sp >= 1;
        return `
          <div class="prep-skill-card pixel-box learnable elem-${cfg.element}">
            <div class="prep-skill-head">
              <img class="pixel-img prep-icon" src="${this.atlas.skillIconUrls[cfg.id]}" alt="${cfg.name}" />
              <div class="prep-skill-info">
                <div class="prep-skill-title">${cfg.name} <span class="new-tag">可學習</span></div>
                <div class="prep-skill-sub">${cfg.subtitle}</div>
              </div>
              <button class="pixel-btn small-btn ${canLearn ? 'accent-btn' : 'disabled-btn'}"
                data-learn-skill="${cfg.id}" ${canLearn ? '' : 'disabled'} type="button">
                ${slotsFull ? '欄位已滿' : '學習 (1 SP)'}
              </button>
            </div>
            <div class="prep-skill-desc">${cfg.description}</div>
          </div>
        `;
      })
      .join('');

    const statsHtml = STAT_LIST.map((st) => {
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
              <strong>${st.name} <span class="lv-tag">${rank}/${st.maxRank}</span></strong>
              <span class="stat-bonus">${st.perRankLabel}</span>
            </div>
            <div class="prep-stat-desc">${st.shortDesc}</div>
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
        ? `<span class="unspent-tip">還有未分配點數（SP ${player.sp} / AP ${player.ap}），配完再出發更強喔！</span>`
        : `<span class="ready-tip">全部點數配置完成！準備好就能出發下一關。</span>`;

    this.overlayEl.innerHTML = `
      <div class="prep-shell">
        <div class="prep-header pixel-box">
          <div class="prep-char-summary">
            <img class="anime-portrait prep-portrait" src="${this.atlas.characters[player.characterId].portraitUrls.smile}" alt="${charCfg.name}" />
            <div>
              <div class="prep-title-row">
                <h2>整備室 — 關卡前嚴格配點</h2>
                ${snap.lastBossBountyXp > 0 ? `<span class="prep-bounty-pill">🏆 BOSS 討伐獎勵 +${snap.lastBossBountyXp} XP 已吸收！</span>` : ''}
              </div>
              <div class="prep-sub">
                ${charCfg.name}（LV ${player.level}・HP ${Math.ceil(player.hp)}/${player.maxHp}）｜下一關：<strong>${nextStage ? nextStage.name : '最終結算'}</strong>
              </div>
            </div>
          </div>

          <div class="prep-wallet">
            <div class="wallet-pill sp">技能點 SP <strong>${player.sp}</strong></div>
            <div class="wallet-pill ap">屬性點 AP <strong>${player.ap}</strong></div>
          </div>
        </div>

        <div class="prep-columns">
          <section class="prep-col">
            <h3 class="prep-col-title">已裝備術式（${player.skills.length}/${MAX_SKILL_SLOTS}）＆ 學習新術式</h3>
            <div class="prep-list">
              ${equippedHtml}
              ${learnHtml}
            </div>
          </section>

          <section class="prep-col">
            <h3 class="prep-col-title">基礎數值強化（消耗 AP）</h3>
            <div class="prep-list">${statsHtml}</div>
          </section>
        </div>

        <div class="prep-footer pixel-box">
          ${unspentNotice}
          <div class="prep-footer-btns">
            <button class="pixel-btn tiny-btn" id="prep-lobby-btn" type="button">返回大廳</button>
            <button class="pixel-btn primary-btn" id="prep-ready-btn" type="button">
              ✓ 整備完成・進入${nextStage ? `「${nextStage.name}」` : '結算'}（Ready）
            </button>
          </div>
        </div>
      </div>
    `;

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
    const victory = snap.phase === 'VICTORY';
    const charCfg = CHARACTERS[player.characterId];
    const mood = victory ? 'smile' : 'flustered';
    const stage = STAGES[snap.stageId];

    const skillsBadges = player.skills
      .map((s) => {
        const cfg = SKILLS[s.id];
        return `<span class="end-skill-chip"><img class="pixel-img" src="${this.atlas.skillIconUrls[s.id]}" alt="" />${cfg.name} Lv.${s.level}</span>`;
      })
      .join('');

    this.overlayEl.innerHTML = `
      <div class="end-shell pixel-box ${victory ? 'victory' : 'defeat'}">
        <img class="anime-portrait end-portrait" src="${this.atlas.characters[player.characterId].portraitUrls[mood]}" alt="${charCfg.name}" />
        <div class="end-kicker">${victory ? 'TRIAL COMPLETE' : 'TRIAL FAILED'}</div>
        <h2 class="end-title">${victory ? '三級魔法使認證通關！' : '魔力耗盡・演習中止'}</h2>
        <p class="end-sub">
          ${victory ? `${charCfg.name}成功討伐第 8 關「霜鎧古龍」，正式取得三級魔法使資格！魔法都市奧伊薩斯特的大門近在眼前，接下來將準備踏上第 9～10 關的一級魔法使測驗「結界破碎」終章！` : snap.stageId === 'stage_8_frost_ruins' ? `在「${stage?.name ?? ''}」堅持了 ${Math.floor(snap.stageElapsed)} 秒。對戰霜鎧古龍時，利用 4 根冰柱遮蔽冰霜吐息；古龍蓄力凍封地熱泉時，務必優先擊碎場上 2 顆「魔力冰核」斷招破防並解凍水源！` : snap.objective === 'defeat_boss' ? `在「${stage?.name ?? ''}」堅持了 ${Math.floor(snap.stageElapsed)} 秒。對戰古代水道巨獸時，記得把牠的直線衝鋒引導去撞擊石牆，擊碎水壓護膜並觸發 1.8 秒破防暈眩、+45% 傷害與回復草藥！` : `在「${stage?.name ?? ''}」堅持了 ${Math.floor(snap.stageElapsed)} 秒，善用地形掩體、水源轉點與走位拉扯再挑戰一次吧！`}
        </p>

        <div class="end-stats-grid">
          <div class="end-stat"><span>角色</span><strong>${charCfg.name}</strong></div>
          <div class="end-stat"><span>最終等級</span><strong>LV ${player.level}</strong></div>
          <div class="end-stat"><span>擊倒魔物</span><strong>${player.kills}</strong></div>
          <div class="end-stat"><span>累積傷害</span><strong>${player.damageDealt}</strong></div>
        </div>

        <div class="end-skills-wrap">${skillsBadges}</div>

        <div class="end-actions">
          <button class="pixel-btn primary-btn" id="end-restart-btn" type="button">↻ 再挑戰一次</button>
          <button class="pixel-btn secondary-btn" id="end-lobby-btn" type="button">返回選角大廳</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#end-restart-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'restart_run' });
    });

    this.overlayEl.querySelector('#end-lobby-btn')!.addEventListener('click', () => {
      this.sendCmd({ type: 'return_lobby' });
    });
  }
}
