import {
  CHARACTERS,
  KANNE_WATER_CHARGE_DURATION,
  getBossManaExhaustion,
  getKanneWaterEmpowerBonus,
  type WaterEmpowerBonus,
} from './config/characters.js';
import { CUTSCENES } from './config/cutscenes.js';
import { QUICK_PERK_POOL, SKILLS, getLearnableSkillsForCharacter, getSkillUpgradeRequirement } from './config/skills.js';
import { INITIAL_STAGE_ID, PRACTICE_STAGE_PRESETS, STAGE_ORDER, STAGES } from './config/stages.js';
import { STATS, getStatUpgradeCost } from './config/stats.js';
import { FlowField } from './flowField.js';
import { SeededRng } from './rng.js';
import {
  MAX_SKILL_LEVEL,
  MAX_SKILL_SLOTS,
  SIM_DT,
  type AcidPoolState,
  type BeamEffectState,
  type CharacterId,
  type ClientCommand,
  type CutsceneRuntimeState,
  type DynamicWallState,
  type ElementType,
  type EnemyProjectileState,
  type EnemyState,
  type EnemyType,
  type HazardZoneState,
  type IcicleStrikeState,
  type ObstacleDef,
  type OrbitOrbState,
  type PickupState,
  type PlayerState,
  type ProjectileState,
  type QuickPerkOption,
  type RiverPathDef,
  type RoomMode,
  type RoomPhase,
  type RoomSnapshot,
  type SimEvent,
  type SkillId,
  type StageConfig,
  type SupplyCrateState,
  type WaterOrbStrikeState,
} from './types.js';

interface EnemyTemplate {
  radius: number;
  maxHp: number;
  speed: number;
  contactDamage: number;
  xpValue: number;
  armorPct: number;
  isElite: boolean;
  isBoss: boolean;
}

const ENEMY_TEMPLATES: Record<EnemyType, EnemyTemplate> = {
  slime: {
    radius: 8,
    maxHp: 19,
    speed: 35,
    contactDamage: 7,
    xpValue: 6,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  wood_golem: {
    radius: 10,
    maxHp: 42,
    speed: 29,
    contactDamage: 10,
    xpValue: 10,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  mana_bird: {
    radius: 7,
    maxHp: 16,
    speed: 55,
    contactDamage: 8,
    xpValue: 8,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  dash_wolf: {
    radius: 9,
    maxHp: 34,
    speed: 49,
    contactDamage: 12,
    xpValue: 11,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  aqueduct_wisp: {
    radius: 8,
    maxHp: 28,
    speed: 34,
    contactDamage: 9,
    xpValue: 13,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  rock_beetle: {
    radius: 12,
    maxHp: 78,
    speed: 25,
    contactDamage: 15,
    xpValue: 16,
    armorPct: 0.35,
    isElite: false,
    isBoss: false,
  },
  canyon_hawk: {
    radius: 9,
    maxHp: 30,
    speed: 58,
    contactDamage: 13,
    xpValue: 14,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  swamp_toad: {
    radius: 10,
    maxHp: 56,
    speed: 28,
    contactDamage: 14,
    xpValue: 17,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  phantom_eye: {
    radius: 9,
    maxHp: 46,
    speed: 31,
    contactDamage: 13,
    xpValue: 18,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  obsidian_golem: {
    radius: 13,
    maxHp: 120,
    speed: 24,
    contactDamage: 17,
    xpValue: 22,
    armorPct: 0.4,
    isElite: false,
    isBoss: false,
  },
  frost_core: {
    radius: 13,
    maxHp: 8,
    speed: 0,
    contactDamage: 0,
    xpValue: 0,
    armorPct: 0,
    isElite: false,
    isBoss: false,
  },
  elite_golem: {
    radius: 15,
    maxHp: 210,
    speed: 33,
    contactDamage: 14,
    xpValue: 52,
    armorPct: 0,
    isElite: true,
    isBoss: false,
  },
  boss_aqueduct: {
    radius: 20,
    maxHp: 10200,
    speed: 49,
    contactDamage: 18,
    xpValue: 260,
    armorPct: 0,
    isElite: true,
    isBoss: true,
  },
  boss_frost_wyrm: {
    radius: 22,
    maxHp: 12800,
    speed: 64,
    contactDamage: 26,
    xpValue: 0,
    armorPct: 0,
    isElite: true,
    isBoss: true,
  },
  boss_earth_mage: {
    radius: 19,
    maxHp: 13500,
    speed: 74,
    contactDamage: 26,
    xpValue: 0,
    armorPct: 0,
    isElite: true,
    isBoss: true,
  },
};

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function distanceToRiver(x: number, y: number, river: RiverPathDef): number {
  let best = Infinity;
  for (let i = 0; i < river.points.length - 1; i++) {
    const a = river.points[i];
    const b = river.points[i + 1];
    const d = pointToSegmentDist(x, y, a.x, a.y, b.x, b.y);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Pure zero-allocation slab test for segment vs axis-aligned rectangle (used for solid wall LOS).
 */
function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  halfW: number,
  halfH: number,
): boolean {
  const minX = rx - halfW;
  const maxX = rx + halfW;
  const minY = ry - halfH;
  const maxY = ry + halfH;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    let t1 = (minX - x1) / dx;
    let t2 = (maxX - x1) / dx;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-6) {
    if (y1 < minY || y1 > maxY) return false;
  } else {
    let t1 = (minY - y1) / dy;
    let t2 = (maxY - y1) / dy;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}

function isLineBlockedByWall(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stage: StageConfig,
  dynamicWalls?: readonly DynamicWallState[],
): boolean {
  for (const obs of stage.obstacles) {
    // Only solid tall walls/pillars/rocks block straight line-of-sight beams (fountains, crates, braziers do not)
    if (
      obs.kind !== 'ruin_wall' &&
      obs.kind !== 'pillar' &&
      obs.kind !== 'ice_pillar' &&
      obs.kind !== 'canyon_rock'
    ) {
      continue;
    }
    if (obs.shape === 'rect' && obs.w && obs.h) {
      if (segmentIntersectsRect(x1, y1, x2, y2, obs.x, obs.y, obs.w * 0.5, obs.h * 0.5)) {
        return true;
      }
    } else if (obs.shape === 'circle' && obs.r) {
      if (pointToSegmentDist(obs.x, obs.y, x1, y1, x2, y2) <= obs.r) {
        return true;
      }
    }
  }
  if (dynamicWalls) {
    for (const dw of dynamicWalls) {
      if (dw.delay > 0) continue;
      if (segmentIntersectsRect(x1, y1, x2, y2, dw.x, dw.y, dw.w * 0.5, dw.h * 0.5)) {
        return true;
      }
    }
  }
  return false;
}

export interface GameEngineOptions {
  mode: RoomMode;
  seed?: number;
  storyEnabled?: boolean;
  initialStageId?: string;
}

interface PlayerInput {
  dx: number;
  dy: number;
}

/**
 * Pure headless authoritative simulation engine.
 * Safe to run identically in browser (solo LocalTransport) or Node/Worker (coop WebSocket server).
 */
export class GameEngine {
  private readonly mode: RoomMode;
  private rng: SeededRng;
  private readonly initialSeed: number;
  private startStageId: string;
  private practiceStartPrep = false;

  private tick = 0;
  private phase: RoomPhase = 'LOBBY';
  private stageId: string = INITIAL_STAGE_ID;
  private stageElapsed = 0;
  private storyEnabled: boolean;
  private cutscene: CutsceneRuntimeState | null = null;

  private players = new Map<string, PlayerState>();
  private inputs = new Map<string, PlayerInput>();
  private enemies: EnemyState[] = [];
  private projectiles: ProjectileState[] = [];
  private enemyProjectiles: EnemyProjectileState[] = [];
  private waterOrbs: WaterOrbStrikeState[] = [];
  private icicles: IcicleStrikeState[] = [];
  private orbitOrbs: OrbitOrbState[] = [];
  private beams: BeamEffectState[] = [];
  private pickups: PickupState[] = [];
  private supplyCrates: SupplyCrateState[] = [];
  private hazardZones: HazardZoneState[] = [];
  private acidPools: AcidPoolState[] = [];
  private dynamicWalls: DynamicWallState[] = [];
  private tickEvents: SimEvent[] = [];
  private flowField = new FlowField();

  private nextEntityId = 1;
  private spawnTimer = 0;
  private supplySpawnTimer = 22;
  private canyonRockfallTimer = 3.2;
  private floodActive = false;
  private floodRemaining = 0;
  private barrierBroken = false;
  private barrierCrackWhispered = false;
  private earthDesperation62Triggered = false;
  private rainSurge = 0;
  private earthShieldRegenTimer = 0;
  private nextFloodAtSec = Infinity;
  private bossSpawned = false;
  private bossDefeated = false;
  private bossBattleElapsed = 0;
  private lastManaExhaustTier: 0 | 1 | 2 | 3 = 0;
  private bossClearDelay = 0;
  private bossMagnetDelay = 0;
  private stageClearSweep = false;
  private stageClearSweepDelay = 0;
  private frozenWaterZoneId: string | null = null;
  private frozenWaterZoneTimer = 0;
  private lastBossBountyXp = 0;
  private bossStunRewardCooldown = 0;
  private bossSecondVolleyTimer = 0;
  private bossDiveTrailTimer = 0;
  private bossChannelCoresBroken = 0;
  private bossChannelHarassTimer = 0;
  private bossStuckTimer = 0;
  private bossSlideTimer = 0;
  private bossSlideDirX = 0;
  private bossSlideDirY = 0;
  private bossSecondVolleyOrigin: {
    x: number;
    y: number;
    ang: number;
    kind: 'fan' | 'nova' | 'frost_fan' | 'frost_nova' | 'earth_fan' | 'earth_nova';
  } | null = null;
  private currentWaveIndex = -1;
  private eliteSpawnedWaves = new Set<number>();
  private activeBanner: { title: string; subtitle: string; ttl: number } | null = null;
  private orbitAngle = 0;
  private orbitHitCooldowns = new Map<string, number>();
  private frostCoreHitCooldowns = new Map<number, number>();

  constructor(options: GameEngineOptions) {
    this.mode = options.mode;
    this.initialSeed = options.seed ?? 20261213;
    this.startStageId = options.initialStageId && STAGES[options.initialStageId]
      ? options.initialStageId
      : INITIAL_STAGE_ID;
    this.stageId = this.startStageId;
    this.rng = new SeededRng(this.initialSeed);
    this.storyEnabled = options.storyEnabled ?? true;
  }

  public addPlayer(id: string, name: string, preferredCharacter?: CharacterId): PlayerState {
    if (this.players.has(id)) {
      return this.players.get(id)!;
    }

    let characterId: CharacterId = preferredCharacter ?? 'kanne';
    if (this.mode === 'coop') {
      // Enforce 1 Kanne + 1 Lawine in 2P co-op rooms
      const taken = new Set([...this.players.values()].map((p) => p.characterId));
      if (taken.has(characterId)) {
        characterId = characterId === 'kanne' ? 'lawine' : 'kanne';
      }
    }

    const player = this.createPlayerState(id, name, characterId);
    this.players.set(id, player);
    this.inputs.set(id, { dx: 0, dy: 0 });
    return player;
  }

  public removePlayer(id: string): void {
    this.players.delete(id);
    this.inputs.delete(id);
    if (this.cutscene) {
      this.cutscene.votesAdvance = this.cutscene.votesAdvance.filter((pid) => pid !== id);
      this.cutscene.votesSkip = this.cutscene.votesSkip.filter((pid) => pid !== id);
    }
    if (this.phase === 'LOBBY') {
      for (const p of this.players.values()) {
        p.ready = false;
      }
    }
  }

  private createPlayerState(id: string, name: string, characterId: CharacterId): PlayerState {
    const cfg = CHARACTERS[characterId];
    return {
      id,
      name,
      characterId,
      ready: false,
      x: 420,
      y: 320,
      vx: 0,
      vy: 0,
      facing: 1,
      animTime: 0,
      hp: cfg.baseHp,
      maxHp: cfg.baseHp,
      level: 1,
      xp: 0,
      xpToNext: 80,
      sp: 0,
      ap: 0,
      inWaterSource: false,
      waterChargeTimer: 0,
      rushTimer: 0,
      invulnTicks: 0,
      hurtFlashTicks: 0,
      shieldActive: false,
      shieldCooldown: 0,
      downed: false,
      reviveProgress: 0,
      skills: [{ id: cfg.startingSkill, level: 1, cooldown: 0.25 }],
      stats: {
        power: 0,
        haste: 0,
        area: 0,
        speed: 0,
        vitality: 0,
        magnet: 0,
      },
      pendingQuickPerks: null,
      stageBonuses: {
        powerPct: 0,
        hastePct: 0,
        speedPct: 0,
        areaPct: 0,
        magnetPct: 0,
      },
      kills: 0,
      damageDealt: 0,
      quickPerksChosen: 0,
    };
  }

  public getStage(): StageConfig {
    return STAGES[this.stageId] ?? STAGES[INITIAL_STAGE_ID];
  }

  /** Used only by tests or local dev preview to inspect a specific stage directly. */
  public jumpToStageForDebug(stageId: string): void {
    if (!STAGES[stageId]) return;
    this.enterStage(stageId);
  }

  public handleCommand(playerId: string, cmd: ClientCommand): void {
    const player = this.players.get(playerId);
    if (!player) return;

    switch (cmd.type) {
      case 'select_character': {
        if (this.phase !== 'LOBBY') return;
        if (this.mode === 'coop') {
          // In coop, swap with teammate if they hold the target character so 1 Kanne + 1 Lawine is strictly preserved
          for (const other of this.players.values()) {
            if (other.id !== player.id && other.characterId === cmd.characterId) {
              const oldChar = player.characterId;
              this.resetPlayerCharacter(other, oldChar);
              break;
            }
          }
        }
        this.resetPlayerCharacter(player, cmd.characterId);
        break;
      }

      case 'set_story_enabled': {
        if (this.phase !== 'LOBBY') return;
        this.storyEnabled = cmd.enabled;
        break;
      }

      case 'set_start_stage': {
        if (this.phase !== 'LOBBY') return;
        if (!STAGES[cmd.stageId]) return;
        this.startStageId = cmd.stageId;
        this.practiceStartPrep = cmd.stageId !== INITIAL_STAGE_ID;
        for (const p of this.players.values()) {
          p.ready = false;
        }
        break;
      }

      case 'start_game': {
        if (this.phase !== 'LOBBY') return;
        if (this.mode === 'coop' && this.players.size < 2) {
          // Wait for both players in coop
          player.ready = !player.ready;
          return;
        }
        if (this.mode === 'coop') {
          player.ready = !player.ready;
          const allReady = [...this.players.values()].every((p) => p.ready);
          if (!allReady) return;
        }
        this.beginNewRun();
        break;
      }

      case 'input': {
        const len = Math.hypot(cmd.dx, cmd.dy);
        if (len > 1) {
          this.inputs.set(playerId, { dx: cmd.dx / len, dy: cmd.dy / len });
        } else if (len < 0.01) {
          this.inputs.set(playerId, { dx: 0, dy: 0 });
        } else {
          this.inputs.set(playerId, { dx: cmd.dx, dy: cmd.dy });
        }
        break;
      }

      case 'pick_quick_perk': {
        if (this.phase !== 'PLAYING' || player.downed) return;
        if (!player.pendingQuickPerks) return;
        const choice = player.pendingQuickPerks[cmd.index];
        if (!choice) return;
        this.applyQuickPerk(player, choice);
        player.pendingQuickPerks = null;
        break;
      }

      case 'cutscene_advance': {
        if (this.phase !== 'CUTSCENE' || !this.cutscene) return;
        const script = CUTSCENES[this.cutscene.scriptId];
        const node = script?.nodes[this.cutscene.nodeId];
        if (!script || !node) {
          this.finishCutscene();
          return;
        }

        if (!this.cutscene.votesAdvance.includes(playerId)) {
          this.cutscene.votesAdvance.push(playerId);
        }
        if (this.cutscene.votesAdvance.length >= this.players.size) {
          this.advanceCutsceneTo(node.nextNodeId ?? null);
        }
        break;
      }

      case 'cutscene_skip': {
        if (this.phase !== 'CUTSCENE' || !this.cutscene) return;
        if (!this.cutscene.votesSkip.includes(playerId)) {
          this.cutscene.votesSkip.push(playerId);
        }
        if (this.cutscene.votesSkip.length >= this.players.size) {
          this.finishCutscene();
        }
        break;
      }

      case 'prep_learn_skill': {
        if (this.phase !== 'STAGE_PREP') return;
        if (player.sp < 1) return;
        if (player.skills.length >= MAX_SKILL_SLOTS) return;
        if (player.skills.some((s) => s.id === cmd.skillId)) return;
        const allowed = getLearnableSkillsForCharacter(player.characterId);
        if (!allowed.some((s) => s.id === cmd.skillId)) return;

        player.sp -= 1;
        player.skills.push({ id: cmd.skillId, level: 1, cooldown: 0.25 });
        player.ready = false;
        break;
      }

      case 'prep_upgrade_skill': {
        if (this.phase !== 'STAGE_PREP') return;
        const slot = player.skills.find((s) => s.id === cmd.skillId);
        if (!slot || slot.level >= MAX_SKILL_LEVEL) return;
        const req = getSkillUpgradeRequirement(slot.level);
        if (!req) return;
        if (player.sp < req.spCost || player.level < req.minPlayerLevel) return;

        player.sp -= req.spCost;
        slot.level += 1;
        player.ready = false;
        break;
      }

      case 'prep_allocate_stat': {
        if (this.phase !== 'STAGE_PREP') return;
        const cfg = STATS[cmd.statId];
        if (!cfg) return;
        const curRank = player.stats[cmd.statId];
        if (curRank >= cfg.maxRank) return;
        const cost = getStatUpgradeCost(curRank);
        if (player.ap < cost) return;

        player.ap -= cost;
        player.stats[cmd.statId] += 1;
        if (cmd.statId === 'vitality') {
          player.maxHp += 22;
          player.hp = Math.min(player.maxHp, player.hp + 22);
        }
        player.ready = false;
        break;
      }

      case 'prep_ready': {
        if (this.phase !== 'STAGE_PREP') return;
        player.ready = cmd.ready;
        const allReady = [...this.players.values()].every((p) => p.ready);
        if (allReady) {
          const current = this.getStage();
          if (current.nextStageId && STAGES[current.nextStageId]) {
            const nextStage = STAGES[current.nextStageId];
            this.stageId = nextStage.id;
            this.positionPlayersAtSpawns(nextStage);
            if (
              this.storyEnabled &&
              nextStage.introCutsceneId &&
              CUTSCENES[nextStage.introCutsceneId]
            ) {
              this.startCutscene(nextStage.introCutsceneId, 'PLAYING');
            } else {
              this.enterStage(nextStage.id);
            }
          } else {
            this.phase = 'VICTORY';
          }
        }
        break;
      }

      case 'return_lobby': {
        this.resetToLobby();
        break;
      }

      case 'restart_run': {
        this.beginNewRun();
        break;
      }
    }
  }

  private resetPlayerCharacter(player: PlayerState, characterId: CharacterId): void {
    const fresh = this.createPlayerState(player.id, player.name, characterId);
    Object.assign(player, fresh);
  }

  private resetToLobby(): void {
    this.phase = 'LOBBY';
    this.stageId = INITIAL_STAGE_ID;
    this.stageElapsed = 0;
    this.cutscene = null;
    this.clearBattleEntities();
    for (const p of this.players.values()) {
      this.resetPlayerCharacter(p, p.characterId);
    }
  }

  private beginNewRun(): void {
    this.rng = new SeededRng(this.initialSeed);
    this.tick = 0;
    this.stageId = this.startStageId;
    this.clearBattleEntities();
    for (const p of this.players.values()) {
      this.resetPlayerCharacter(p, p.characterId);
    }

    const startIdx = STAGE_ORDER.indexOf(this.startStageId);
    const preset = PRACTICE_STAGE_PRESETS[this.startStageId];
    if (this.practiceStartPrep && startIdx > 0 && preset) {
      // Practice jump (Stage 2..10): set preceding stage so Prep Room cleanly targets startStageId,
      // grant authentic cumulative level / SP / AP, and let solo or 2P players allocate manually!
      const prevStageId = STAGE_ORDER[startIdx - 1];
      this.stageId = prevStageId;
      this.stageElapsed = 0;
      this.cutscene = null;
      const targetStage = STAGES[this.startStageId] ?? this.getStage();
      this.positionPlayersAtSpawns(targetStage);
      for (const p of this.players.values()) {
        p.level = preset.level;
        p.xp = 0;
        p.xpToNext = Math.round(80 + (preset.level - 1) * 55 + Math.pow(preset.level - 1, 1.75) * 28);
        p.sp = preset.sp;
        p.ap = preset.ap;
        p.ready = false;
      }
      this.phase = 'STAGE_PREP';
      return;
    }

    const stage = this.getStage();
    this.positionPlayersAtSpawns(stage);

    if (this.storyEnabled && stage.introCutsceneId && CUTSCENES[stage.introCutsceneId]) {
      this.startCutscene(stage.introCutsceneId, 'PLAYING');
    } else {
      this.enterStage(stage.id);
    }
  }

  private startCutscene(scriptId: string, targetPhaseAfter: CutsceneRuntimeState['targetPhaseAfter']): void {
    const script = CUTSCENES[scriptId];
    if (!script) {
      this.transitionAfterCutscene(targetPhaseAfter);
      return;
    }
    this.phase = 'CUTSCENE';
    this.clearBattleEntities();
    this.cutscene = {
      scriptId,
      nodeId: script.startNodeId,
      targetPhaseAfter,
      votesAdvance: [],
      votesSkip: [],
    };
  }

  private advanceCutsceneTo(nextNodeId: string | null): void {
    if (!this.cutscene) return;
    const script = CUTSCENES[this.cutscene.scriptId];
    if (!nextNodeId || !script?.nodes[nextNodeId]) {
      this.finishCutscene();
      return;
    }
    this.cutscene.nodeId = nextNodeId;
    this.cutscene.votesAdvance = [];
    this.cutscene.votesSkip = [];
  }

  private finishCutscene(): void {
    if (!this.cutscene) return;
    const target = this.cutscene.targetPhaseAfter;
    this.cutscene = null;
    this.transitionAfterCutscene(target);
  }

  private transitionAfterCutscene(target: CutsceneRuntimeState['targetPhaseAfter']): void {
    if (target === 'PLAYING') {
      this.enterStage(this.stageId);
    } else if (target === 'STAGE_PREP') {
      this.enterStagePrep();
    } else {
      this.phase = 'VICTORY';
    }
  }

  private enterStage(stageId: string): void {
    this.stageId = stageId;
    const stage = this.getStage();
    this.phase = 'PLAYING';
    this.stageElapsed = 0;
    this.spawnTimer = 0.35;
    this.supplySpawnTimer = 22;
    this.canyonRockfallTimer = 3.2;
    this.floodActive = false;
    this.floodRemaining = 0;
    this.barrierBroken = false;
    this.barrierCrackWhispered = false;
    this.earthDesperation62Triggered = false;
    this.rainSurge = 0;
    this.earthShieldRegenTimer = 0;
    this.nextFloodAtSec = stage.floodCycle ? stage.floodCycle.firstAtSec : Infinity;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.bossBattleElapsed = 0;
    this.lastManaExhaustTier = 0;
    this.bossClearDelay = 0;
    this.bossMagnetDelay = 0;
    this.stageClearSweep = false;
    this.stageClearSweepDelay = 0;
    this.frozenWaterZoneId = null;
    this.frozenWaterZoneTimer = 0;
    this.lastBossBountyXp = 0;
    this.bossStunRewardCooldown = 0;
    this.bossSecondVolleyTimer = 0;
    this.bossDiveTrailTimer = 0;
    this.bossChannelCoresBroken = 0;
    this.bossChannelHarassTimer = 0;
    this.bossStuckTimer = 0;
    this.bossSlideTimer = 0;
    this.bossSlideDirX = 0;
    this.bossSlideDirY = 0;
    this.bossSecondVolleyOrigin = null;
    this.currentWaveIndex = -1;
    this.eliteSpawnedWaves.clear();
    this.activeBanner = null;
    this.clearBattleEntities();
    this.flowField.configure(stage);
    this.positionPlayersAtSpawns(stage);

    for (const p of this.players.values()) {
      p.ready = false;
      p.downed = false;
      p.reviveProgress = 0;
      p.rushTimer = 0;
      p.invulnTicks = 30;
      p.pendingQuickPerks = null;
      p.stageBonuses = {
        powerPct: 0,
        hastePct: 0,
        speedPct: 0,
        areaPct: 0,
        magnetPct: 0,
      };
      // Restore 35% HP between stages so mode A feels fair & rewarding
      p.hp = Math.min(p.maxHp, Math.max(p.hp, Math.round(p.maxHp * 0.6)) + Math.round(p.maxHp * 0.25));
      for (const s of p.skills) {
        s.cooldown = 0.25;
      }
      const hasBarrier = p.skills.some((s) => s.id === 'defense_barrier');
      p.shieldActive = hasBarrier;
      p.shieldCooldown = 0;
    }
  }

  private enterStagePrep(): void {
    this.phase = 'STAGE_PREP';
    this.clearBattleEntities();
    for (const p of this.players.values()) {
      p.ready = false;
      p.downed = false;
      p.reviveProgress = 0;
      p.pendingQuickPerks = null;
      // Guaranteed stage-clear bonus points so Prep Room is always meaningful
      p.sp += 1;
      p.ap += 1;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.35));
    }
  }

  private clearBattleEntities(): void {
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.waterOrbs = [];
    this.icicles = [];
    this.orbitOrbs = [];
    this.beams = [];
    this.pickups = [];
    this.supplyCrates = [];
    this.hazardZones = [];
    this.acidPools = [];
    this.dynamicWalls = [];
    this.orbitHitCooldowns.clear();
    this.frostCoreHitCooldowns.clear();
  }

  private positionPlayersAtSpawns(stage: StageConfig): void {
    let idx = 0;
    for (const p of this.players.values()) {
      const sp = stage.spawns[idx % stage.spawns.length];
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.waterChargeTimer = 0;
      p.facing = idx % 2 === 0 ? 1 : -1;
      idx++;
    }
  }

  /**
   * Advances simulation by exactly one fixed tick (1/30s).
   */
  public step(): RoomSnapshot {
    this.tickEvents = [];
    this.tick += 1;

    if (this.phase === 'PLAYING') {
      this.stepPlaying();
    }

    return this.getSnapshot();
  }

  private stepPlaying(): void {
    const stage = this.getStage();

    // Boss Victory Crystal-Burst & Global Magnet Celebration (Scheme A):
    // Give ~3.2s for Boss golden crystals to erupt, rocket into players, and flash LV UP rings!
    if (this.bossDefeated && this.bossClearDelay > 0) {
      this.bossClearDelay = Math.max(0, this.bossClearDelay - SIM_DT);
      if (this.bossMagnetDelay > 0) {
        this.bossMagnetDelay = Math.max(0, this.bossMagnetDelay - SIM_DT);
      }
      if (this.activeBanner) {
        this.activeBanner.ttl = Math.max(this.activeBanner.ttl - SIM_DT, 0.2);
      }

      // Keep players safe & movable while absorbing all victory crystals
      for (const p of this.players.values()) {
        p.invulnTicks = Math.max(p.invulnTicks, 6);
      }
      this.updatePlayers(stage);
      this.updateProjectiles(stage);
      this.updateWaterOrbs();
      this.updateIcicles();
      this.updateOrbitOrbs();
      this.updateBeams();
      this.updatePickups();

      const finishedEarly =
        this.bossMagnetDelay <= 0 && this.pickups.length === 0 && this.bossClearDelay <= 0.85;
      if (this.bossClearDelay <= 0 || finishedEarly) {
        // Safety sweep: ensure not a single crystal XP is ever missed!
        const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
        for (const pk of this.pickups) {
          if (pk.kind !== 'herb') {
            for (const p of alivePlayers) {
              this.grantXp(p, pk.value);
            }
          }
        }
        this.pickups = [];
        this.bossClearDelay = 0;
        this.completeCurrentStage(stage);
      }
      return;
    }

    // Survive-Stage End-of-Round Ground XP Auto-Sweep:
    // Does NOT kill remaining monsters for extra XP; cleanly vacuums all XP crystals ALREADY on the ground!
    if (this.stageClearSweep) {
      this.stageClearSweepDelay = Math.max(0, this.stageClearSweepDelay - SIM_DT);
      if (this.activeBanner) {
        this.activeBanner.ttl = Math.max(this.activeBanner.ttl - SIM_DT, 0.2);
      }
      for (const p of this.players.values()) {
        p.invulnTicks = Math.max(p.invulnTicks, 6);
      }
      this.updatePlayers(stage);
      this.updatePickups();

      const hasGroundXp = this.pickups.some((pk) => pk.kind !== 'herb');
      if (this.stageClearSweepDelay <= 0 || (!hasGroundXp && this.stageClearSweepDelay <= 1.25)) {
        const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
        for (const pk of this.pickups) {
          if (pk.kind !== 'herb') {
            for (const p of alivePlayers) {
              this.grantXp(p, pk.value);
            }
          }
        }
        this.pickups = [];
        this.stageClearSweep = false;
        this.stageClearSweepDelay = 0;
        this.completeCurrentStage(stage);
      }
      return;
    }

    this.stageElapsed += SIM_DT;

    if (this.activeBanner) {
      this.activeBanner.ttl -= SIM_DT;
      if (this.activeBanner.ttl <= 0) {
        this.activeBanner = null;
      }
    }

    // 1. Update periodic aqueduct flood cycle, waves & spawning
    this.updateFloodCycle(stage);
    this.updateCanyonRockfall(stage);
    this.updateWavesAndSpawning(stage);

    // 1b. Track Boss battle mana exhaustion pacing (3:00 -> 50%, 4:00 -> 75%, 5:00 -> paralyzed)
    if (this.bossSpawned && !this.bossDefeated) {
      this.bossBattleElapsed += SIM_DT;
      const exhaust = getBossManaExhaustion(this.bossBattleElapsed);
      if (exhaust.tier > this.lastManaExhaustTier) {
        this.lastManaExhaustTier = exhaust.tier;
        if (exhaust.paralyzed) {
          for (const p of this.players.values()) {
            p.shieldActive = false;
          }
          this.activeBanner = {
            title: '✖ 魔力耗盡・力竭癱瘓！',
            subtitle: '已無力移動與施放魔法，防禦結界徹底消散！',
            ttl: 4.5,
          };
        } else if (exhaust.tier === 2) {
          this.activeBanner = {
            title: '⚠ 魔力枯竭（75%）！',
            subtitle: '移速 -75%、冷卻 ×4、受擊傷害 ×4——60 秒後將力竭癱瘓！',
            ttl: 3.6,
          };
        } else {
          this.activeBanner = {
            title: '⚠ 魔力枯竭（50%）！',
            subtitle: '久戰耗損魔力！移速 -50%、冷卻 ×2、受擊傷害 ×2！',
            ttl: 3.4,
          };
        }
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
      }
    }

    // 2. Update players (movement, obstacles, water buff, revive, cooldowns, skills)
    this.updatePlayers(stage);

    // 3. Update projectiles, enemy projectiles, hazards, acid pools, water orbs, icicles, orbits, beams
    this.updateProjectiles(stage);
    this.updateEnemyProjectiles(stage);
    this.updateHazardZones();
    this.updateDynamicWalls(stage);
    this.updateAcidPools();
    this.updateWaterOrbs();
    this.updateIcicles();
    this.updateOrbitOrbs();
    this.updateBeams();

    // 4. Update flow field (recomputed only when a player crosses a grid cell!) & enemies
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
    this.flowField.updateTargets(alivePlayers);
    this.updateEnemies(stage);

    // 5. Update pickups, supply crates & leveling
    this.updatePickups();
    this.updateSupplyCrates(stage);

    // 6. Check defeat (all players downed)
    const allDowned = this.players.size > 0 && [...this.players.values()].every((p) => p.downed);
    if (allDowned) {
      this.phase = 'GAME_OVER';
      return;
    }

    // 7. Check stage clear (survive stages sweep ALREADY-DROPPED ground XP without killing remaining mobs!)
    const objective = stage.objective ?? 'survive';
    if (objective === 'survive' && this.stageElapsed >= stage.durationSec) {
      const hasGroundXp = this.pickups.some((pk) => pk.kind !== 'herb');
      if (hasGroundXp) {
        this.stageClearSweep = true;
        this.stageClearSweepDelay = 1.65;
        // Despawn surviving enemies cleanly WITHOUT killing them (no extra kills or XP drops!)
        this.enemies = [];
        this.enemyProjectiles = [];
        this.hazardZones = [];
        this.acidPools = [];
        this.supplyCrates = [];
        for (const p of this.players.values()) {
          p.pendingQuickPerks = null;
        }
        this.activeBanner = {
          title: '★ 時間到・關卡過關！',
          subtitle: '正在自動回收場上殘留魔力結晶……',
          ttl: 2.0,
        };
      } else {
        this.completeCurrentStage(stage);
      }
    }
  }

  private completeCurrentStage(stage: StageConfig): void {
    this.tickEvents.push({ type: 'stage_clear', stageId: stage.id });
    const nextTarget: CutsceneRuntimeState['targetPhaseAfter'] = stage.nextStageId
      ? 'STAGE_PREP'
      : 'VICTORY';

    if (this.storyEnabled && stage.clearCutsceneId && CUTSCENES[stage.clearCutsceneId]) {
      this.startCutscene(stage.clearCutsceneId, nextTarget);
    } else {
      this.transitionAfterCutscene(nextTarget);
    }
  }

  private updateFloodCycle(stage: StageConfig): void {
    if (this.bossStunRewardCooldown > 0) {
      this.bossStunRewardCooldown = Math.max(0, this.bossStunRewardCooldown - SIM_DT);
    }

    if (this.frozenWaterZoneTimer > 0) {
      this.frozenWaterZoneTimer = Math.max(0, this.frozenWaterZoneTimer - SIM_DT);
      if (this.frozenWaterZoneTimer <= 0) {
        this.frozenWaterZoneId = null;
      }
    }

    if (this.barrierBroken && this.rainSurge < 1) {
      this.rainSurge = Math.min(1, this.rainSurge + SIM_DT / 3.5);
    }

    if (this.bossSecondVolleyTimer > 0) {
      this.bossSecondVolleyTimer -= SIM_DT;
      if (this.bossSecondVolleyTimer <= 0 && this.bossSecondVolleyOrigin) {
        const { x, y, ang, kind } = this.bossSecondVolleyOrigin;
        this.bossSecondVolleyOrigin = null;
        if (kind === 'nova') {
          this.fireBossNovaVolley(x, y, ang + Math.PI / 10, 10, 'wisp');
        } else if (kind === 'frost_nova') {
          this.fireBossNovaVolley(x, y, ang + Math.PI / 16, 16, 'frost', 148, 24);
        } else if (kind === 'frost_fan') {
          this.fireBossFanVolley(x, y, ang, 7, 0.16, 'frost', 164, 24);
        } else if (kind === 'earth_nova') {
          this.fireBossNovaVolley(x, y, ang + Math.PI / 16, 16, 'earth', 154, 19);
        } else if (kind === 'earth_fan') {
          this.fireBossFanVolley(x, y, ang, 7, 0.16, 'earth', 176, 19);
        } else {
          this.fireBossFanVolley(x, y, ang, 4, 0.22, 'wisp');
        }
      }
    }

    if (this.floodActive) {
      this.floodRemaining -= SIM_DT;
      if (this.floodRemaining <= 0) {
        this.floodActive = false;
        this.floodRemaining = 0;
      }
      return;
    }

    const fc = stage.floodCycle;
    if (!fc) return;

    if (this.stageElapsed >= this.nextFloodAtSec) {
      this.floodActive = true;
      this.floodRemaining = fc.durationSec;
      this.nextFloodAtSec += fc.intervalSec;
      this.activeBanner = {
        title: '🌊 古老水閘開啟・水渠漲潮！',
        subtitle: `全遺跡漫水 ${fc.durationSec} 秒 — 水系強化＆敵人全面潮濕！`,
        ttl: 3.0,
      };
      this.tickEvents.push({
        type: 'wave_banner',
        title: this.activeBanner.title,
        subtitle: this.activeBanner.subtitle,
      });
    }
  }

  /**
   * Stage 5 canyon rockfalls & Stage 9 exam-forest rival earth-spike ambushes
   * (reuses existing hazardZones with zero extra wire or rendering overhead!).
   */
  private updateCanyonRockfall(stage: StageConfig): void {
    const isCanyon = stage.id === 'stage_5_canyon';
    const isExamForest = stage.id === 'stage_9_exam_forest';
    if (!isCanyon && !isExamForest) return;
    this.canyonRockfallTimer -= SIM_DT;
    if (this.canyonRockfallTimer > 0) return;

    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
    if (alivePlayers.length === 0) {
      this.canyonRockfallTimer = 2.0;
      return;
    }

    const lateWave = this.stageElapsed >= 65;
    const midWave = this.stageElapsed >= 30;
    this.canyonRockfallTimer = isExamForest
      ? lateWave
        ? 2.9
        : midWave
          ? 3.5
          : 4.2
      : lateWave
        ? 3.2
        : midWave
          ? 3.8
          : 4.4;

    const pad = stage.wallThickness + 34;
    const baseCount = lateWave ? 3 : midWave ? 3 : 2;
    const totalRocks = alivePlayers.length > 1 ? baseCount + 1 : baseCount;
    const dmg = isExamForest ? (lateWave ? 24 : 20) : lateWave ? 22 : 18;
    const radius = isExamForest ? 38 : 36;

    for (let i = 0; i < totalRocks; i++) {
      const p = alivePlayers[i % alivePlayers.length];
      // First rock per player drops right on/ahead of current footing to punish standing still; extra rocks bracket nearby
      const isDirect = i < alivePlayers.length;
      const spreadAng = this.rng.range(0, Math.PI * 2);
      const spreadDist = isDirect ? this.rng.range(0, 14) : this.rng.range(48, 86);
      const rx = p.x + p.vx * (isDirect ? 0.22 : 0.35) + Math.cos(spreadAng) * spreadDist;
      const ry = p.y + p.vy * (isDirect ? 0.22 : 0.35) + Math.sin(spreadAng) * spreadDist;
      const delay = 0.85 + i * 0.16;
      this.hazardZones.push({
        id: this.nextEntityId++,
        x: Math.max(pad, Math.min(stage.width - pad, rx)),
        y: Math.max(pad, Math.min(stage.height - pad, ry)),
        radius,
        damage: dmg,
        delay,
        maxDelay: delay,
      });
    }
  }

  private updateWavesAndSpawning(stage: StageConfig): void {
    // Handle Boss Stage spawn once vanguard countdown finishes!
    if (stage.objective === 'defeat_boss' && stage.boss) {
      if (!this.bossSpawned && this.stageElapsed >= stage.boss.spawnAtSec) {
        this.bossSpawned = true;
        this.spawnBoss(stage, stage.boss.type);
        const bossTip =
          stage.boss.type === 'boss_frost_wyrm'
            ? '小心冰翼突襲與召喚魔物潮，蓄力時優先擊碎雙冰核！'
            : stage.boss.type === 'boss_earth_mage'
              ? '純粹魔導決戰！先擊破土黃色大地防護罩才能傷及本體，善用岩壁在無水絕境撐下去！'
              : '引導衝撞石牆可造成破防暈眩！';
        this.activeBanner = {
          title: `⚠ BOSS 降臨 — ${stage.boss.name}！`,
          subtitle: `${stage.boss.title}（${bossTip}）`,
          ttl: 2.8,
        };
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
      }

      if (this.bossSpawned) {
        // Stage 10 Earth Mage is an anime-faithful zero-mob boss duel!
        if (stage.boss.type === 'boss_earth_mage') {
          return;
        }
        // 0-XP support spawns during Stage 4 & Stage 8 boss duels
        this.spawnTimer -= SIM_DT;
        const nonCoreCount = this.enemies.filter((e) => e.type !== 'frost_core').length;
        const activeBoss = this.enemies.find((e) => e.isBoss && e.hp > 0);
        const phase = activeBoss?.bossPhase ?? 1;
        const isFrostWyrm = stage.boss.type === 'boss_frost_wyrm';
        const cap = isFrostWyrm
          ? phase >= 3
            ? 9
            : phase === 2
              ? 7
              : 5
          : phase >= 3
            ? 13
            : phase === 2
              ? 11
              : 9;
        if (this.spawnTimer <= 0 && nonCoreCount < cap) {
          const baseInterval = isFrostWyrm
            ? phase >= 3
              ? 2.8
              : phase === 2
                ? 3.8
                : 5.0
            : phase >= 3
              ? 1.65
              : phase === 2
                ? 2.0
                : 2.5;
          this.spawnTimer = this.players.size > 1 ? baseInterval * 0.78 : baseInterval;
          let supportType: EnemyType;
          if (isFrostWyrm) {
            const roll = this.rng.next();
            supportType =
              roll < 0.40
                ? 'phantom_eye'
                : roll < 0.75
                  ? 'canyon_hawk'
                  : 'dash_wolf';
          } else {
            const roll = this.rng.next();
            supportType = roll < 0.50 ? 'aqueduct_wisp' : roll < 0.80 ? 'dash_wolf' : 'slime';
          }
          this.spawnEnemy(stage, supportType);
        }
        return;
      }
    }

    let waveIdx = stage.waves.findIndex(
      (w) => this.stageElapsed >= w.startSec && this.stageElapsed < w.endSec,
    );
    if (waveIdx === -1) {
      waveIdx = stage.waves.length - 1;
    }
    const wave = stage.waves[waveIdx];
    if (!wave) return;

    if (waveIdx !== this.currentWaveIndex) {
      this.currentWaveIndex = waveIdx;
      if (wave.bannerTitle) {
        this.activeBanner = {
          title: wave.bannerTitle,
          subtitle: wave.bannerSubtitle ?? '',
          ttl: 2.3,
        };
        this.tickEvents.push({
          type: 'wave_banner',
          title: wave.bannerTitle,
          subtitle: wave.bannerSubtitle ?? '',
        });
      }
    }
    if (wave.maxEnemies <= 0) return;

    // Check elite spawn (supports multi-elite pushes in tougher out-of-school stages!)
    if (
      wave.spawnEliteAtSec !== undefined &&
      this.stageElapsed >= wave.spawnEliteAtSec &&
      !this.eliteSpawnedWaves.has(waveIdx)
    ) {
      this.eliteSpawnedWaves.add(waveIdx);
      const count = wave.spawnEliteCount ?? 1;
      for (let k = 0; k < count; k++) {
        this.spawnEnemy(stage, 'elite_golem');
      }
    }

    // Scale spawn cadence slightly in 2P co-op
    const coopFactor = this.players.size > 1 ? 0.72 : 1.0;
    const maxCap = Math.round(wave.maxEnemies * (this.players.size > 1 ? 1.35 : 1));

    this.spawnTimer -= SIM_DT;
    if (this.spawnTimer <= 0 && this.enemies.length < maxCap) {
      this.spawnTimer = wave.spawnInterval * coopFactor;
      const type = this.pickWeightedEnemy(wave.weights);
      this.spawnEnemy(stage, type);
    }
  }

  private pickWeightedEnemy(weights: Partial<Record<EnemyType, number>>): EnemyType {
    const entries = Object.entries(weights) as Array<[EnemyType, number]>;
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    if (total <= 0) return 'slime';
    let roll = this.rng.next() * total;
    for (const [type, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return type;
    }
    return entries[entries.length - 1][0];
  }

  private spawnEnemy(stage: StageConfig, type: EnemyType): void {
    const tpl = ENEMY_TEMPLATES[type];
    const margin = stage.wallThickness + tpl.radius + 6;
    const minX = margin;
    const maxX = stage.width - margin;
    const minY = margin;
    const maxY = stage.height - margin;

    let x = minX;
    let y = minY;
    // Try up to 8 perimeter positions to avoid spawning right on top of a player
    for (let attempt = 0; attempt < 8; attempt++) {
      const side = this.rng.int(0, 3);
      if (side === 0) {
        x = this.rng.range(minX, maxX);
        y = minY;
      } else if (side === 1) {
        x = this.rng.range(minX, maxX);
        y = maxY;
      } else if (side === 2) {
        x = minX;
        y = this.rng.range(minY, maxY);
      } else {
        x = maxX;
        y = this.rng.range(minY, maxY);
      }

      let safe = true;
      for (const p of this.players.values()) {
        if (Math.hypot(p.x - x, p.y - y) < 135) {
          safe = false;
          break;
        }
      }
      if (safe) break;
    }

    // Meaningful HP & damage scaling across stages (school drills 1-4 -> real out-of-school threats 5-7+!)
    const stageScale =
      stage.index === 1
        ? 1.0
        : stage.index === 2
          ? 1.35
          : stage.index === 3
            ? 1.65
            : stage.index === 4
              ? 1.95
              : stage.index === 5
                ? 3.5
                : stage.index === 6
                  ? 3.8
                  : stage.index >= 9
                    ? 4.8
                    : 4.5;
    const dmgScale = stage.index <= 4 ? 1.0 : stage.index === 5 ? 1.25 : stage.index === 6 ? 1.4 : 1.55;
    const coopHpScale = this.players.size > 1 ? 1.3 : 1.0;
    // Anti-XP-farm: support mobs spawned AFTER the Boss arrives drop 0 XP and are lighter (0.6x HP) so they don't sponge Boss DPS!
    const isBossSupportMob = stage.objective === 'defeat_boss' && this.bossSpawned && !tpl.isBoss;
    const supportHpMult = isBossSupportMob ? 0.6 : 1.0;
    const maxHp = Math.round(tpl.maxHp * stageScale * coopHpScale * supportHpMult);
    const contactDamage = Math.round(tpl.contactDamage * dmgScale);

    this.enemies.push({
      id: this.nextEntityId++,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: tpl.radius,
      hp: maxHp,
      maxHp,
      shield: 0,
      shieldMax: 0,
      speed: tpl.speed,
      contactDamage,
      xpValue: isBossSupportMob ? 0 : tpl.xpValue,
      armorPct: tpl.armorPct,
      isElite: tpl.isElite,
      isBoss: tpl.isBoss,
      bossPhase: 1,
      bossAttackKind: 'none',
      bossPatternIdx: 0,
      phaseInvulnTimer: 0,
      channelTimer: 0,
      channelMax: 0,
      stunTimer: 0,
      facing: 1,
      animPhase: this.rng.next() * 10,
      wetTimer: 0,
      freezeTimer: 0,
      freezeResistTimer: 0,
      slowTimer: 0,
      hitFlashTicks: 0,
      attackCooldown: tpl.isElite
        ? 2.0
        : type === 'dash_wolf' || type === 'canyon_hawk'
          ? this.rng.range(1.6, 2.8)
          : type === 'swamp_toad'
            ? this.rng.range(1.8, 3.0)
            : type === 'aqueduct_wisp' || type === 'phantom_eye'
              ? this.rng.range(1.5, 2.6)
              : 3.4,
      telegraphTimer: 0,
      telegraphMax: 0,
      telegraphTargetX: x,
      telegraphTargetY: y,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
    });
  }

  private spawnBoss(stage: StageConfig, type: EnemyType): void {
    const tpl = ENEMY_TEMPLATES[type];
    const coopHpScale = this.players.size > 1 ? 1.7 : 1.0;
    const maxHp = Math.round(tpl.maxHp * coopHpScale);

    // Spawn Boss at the farthest open canal/chamber spot from living players
    const cx = Math.round(stage.width / 2);
    const cy = Math.round(stage.height / 2);
    const padX = stage.wallThickness + 120;
    const padY = stage.wallThickness + 88;
    const candidates = [
      { x: cx, y: padY },
      { x: cx, y: stage.height - padY },
      { x: padX, y: cy },
      { x: stage.width - padX, y: cy },
    ];
    let best = candidates[0];
    let bestMinDist = -1;
    for (const c of candidates) {
      let minD = Infinity;
      for (const p of this.players.values()) {
        minD = Math.min(minD, Math.hypot(p.x - c.x, p.y - c.y));
      }
      if (minD > bestMinDist) {
        bestMinDist = minD;
        best = c;
      }
    }

    const shieldMax =
      type === 'boss_earth_mage' ? Math.round(2600 * coopHpScale) : 0;

    this.enemies.push({
      id: this.nextEntityId++,
      type,
      x: best.x,
      y: best.y,
      vx: 0,
      vy: 0,
      radius: tpl.radius,
      hp: maxHp,
      maxHp,
      shield: shieldMax,
      shieldMax,
      speed: tpl.speed,
      contactDamage: tpl.contactDamage,
      xpValue: tpl.xpValue,
      armorPct: tpl.armorPct,
      isElite: true,
      isBoss: true,
      bossPhase: 1,
      bossAttackKind: 'none',
      bossPatternIdx: 0,
      phaseInvulnTimer: 0,
      channelTimer: 0,
      channelMax: 0,
      stunTimer: 0,
      facing: 1,
      animPhase: 0,
      wetTimer: 0,
      freezeTimer: 0,
      freezeResistTimer: 0,
      slowTimer: 0,
      hitFlashTicks: 0,
      attackCooldown: 0.9,
      telegraphTimer: 0,
      telegraphMax: 0,
      telegraphTargetX: best.x,
      telegraphTargetY: best.y,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
    });
  }

  private spawnFrostCores(stage: StageConfig, bossX: number, bossY: number): void {
    const tpl = ENEMY_TEMPLATES.frost_core;
    const maxHp = this.players.size > 1 ? Math.round(tpl.maxHp * 1.5) : tpl.maxHp;
    const pad = stage.wallThickness + 95;
    // Place 2 destructible Frost Cores at distinct open quadrants around the Boss
    const spots = [
      { x: Math.max(pad, Math.min(stage.width - pad, bossX - 155)), y: Math.max(pad, Math.min(stage.height - pad, bossY - 78)) },
      { x: Math.max(pad, Math.min(stage.width - pad, bossX + 155)), y: Math.max(pad, Math.min(stage.height - pad, bossY + 78)) },
    ];
    for (const sp of spots) {
      // Nudge slightly clear of obstacles if needed
      let cx = sp.x;
      let cy = sp.y;
      for (const obs of stage.obstacles) {
        if (Math.hypot(cx - obs.x, cy - obs.y) < 52) {
          cx = cx < stage.width / 2 ? cx + 65 : cx - 65;
        }
      }
      this.enemies.push({
        id: this.nextEntityId++,
        type: 'frost_core',
        x: Math.max(pad, Math.min(stage.width - pad, cx)),
        y: Math.max(pad, Math.min(stage.height - pad, cy)),
        vx: 0,
        vy: 0,
        radius: tpl.radius,
        hp: maxHp,
        maxHp,
        shield: 0,
        shieldMax: 0,
        speed: 0,
        contactDamage: 0,
        xpValue: 0,
        armorPct: 0,
        isElite: false,
        isBoss: false,
        bossPhase: 1,
        bossAttackKind: 'none',
        bossPatternIdx: 0,
        phaseInvulnTimer: 0,
        channelTimer: 0,
        channelMax: 0,
        stunTimer: 0,
        facing: 1,
        animPhase: 0,
        wetTimer: 0,
        freezeTimer: 0,
        freezeResistTimer: 0,
        slowTimer: 0,
        hitFlashTicks: 0,
        attackCooldown: 99,
        telegraphTimer: 0,
        telegraphMax: 0,
        telegraphTargetX: cx,
        telegraphTargetY: cy,
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0,
      });
    }
  }

  private getPlayerWaterEmpower(player: PlayerState): WaterEmpowerBonus {
    const active =
      player.characterId === 'kanne' &&
      (player.inWaterSource || player.waterChargeTimer > 0);
    return getKanneWaterEmpowerBonus(player.level, active);
  }

  private getPlayerPowerMult(player: PlayerState, element?: ElementType): number {
    let mult = 1 + player.stats.power * 0.06 + player.stageBonuses.powerPct;
    if (player.characterId === 'lawine') {
      // Lawine's elite individual mage proficiency (+10% baseline magic power even without water!)
      mult *= 1.1;
    }
    if (element === 'water') {
      mult *= this.getPlayerWaterEmpower(player).damageMult;
      // Stage 10 Torrential Overdrive: sky-shatter rain surges far beyond ordinary water empowerment!
      if (this.barrierBroken) {
        mult *= 1.35;
      }
    } else if (element === 'ice' && this.barrierBroken) {
      mult *= 1.2;
    }
    return mult;
  }

  private getPlayerAreaMult(player: PlayerState, element: ElementType): number {
    let mult = 1 + player.stats.area * 0.06 + player.stageBonuses.areaPct;
    if (element === 'water') {
      mult *= this.getPlayerWaterEmpower(player).areaMult;
      if (this.barrierBroken) {
        mult *= 1.35;
      }
    } else if (element === 'ice' && this.barrierBroken) {
      mult *= 1.2;
    }
    return mult;
  }

  private getPlayerCooldownMult(player: PlayerState, element: ElementType): number {
    let mult = Math.max(0.42, 1 - player.stats.haste * 0.04 - player.stageBonuses.hastePct);
    if (element === 'water') {
      mult *= this.getPlayerWaterEmpower(player).cooldownMult;
      if (this.barrierBroken) {
        mult *= 0.72;
      }
    } else if (element === 'ice' && this.barrierBroken) {
      mult *= 0.78;
    } else if (this.barrierBroken) {
      mult *= 0.85;
    }
    if (player.rushTimer > 0) {
      mult *= 0.82;
    }
    const exhaust = getBossManaExhaustion(this.bossBattleElapsed);
    if (exhaust.cooldownMult > 1) {
      mult *= exhaust.cooldownMult;
    }
    return mult;
  }

  private getPlayerSpeed(player: PlayerState): number {
    const exhaust = getBossManaExhaustion(this.bossBattleElapsed);
    if (exhaust.paralyzed) return 0;
    const base = CHARACTERS[player.characterId].baseSpeed;
    const rushMult = player.rushTimer > 0 ? 1.18 : 1.0;
    const inFrostTrail = this.acidPools.some(
      (ap) => ap.variant === 'frost' && Math.hypot(player.x - ap.x, player.y - ap.y) <= ap.radius + 4,
    );
    const chillMult = inFrostTrail ? 0.78 : 1.0;
    return (
      base *
      (1 + player.stats.speed * 0.04 + player.stageBonuses.speedPct) *
      rushMult *
      chillMult *
      exhaust.speedMult
    );
  }

  private getPlayerMagnetRadius(player: PlayerState): number {
    return 54 * (1 + player.stats.magnet * 0.14 + player.stageBonuses.magnetPct);
  }

  private updatePlayers(stage: StageConfig): void {
    const playerRadius = 8;

    for (const player of this.players.values()) {
      if (player.invulnTicks > 0) player.invulnTicks -= 1;
      if (player.hurtFlashTicks > 0) player.hurtFlashTicks -= 1;
      if (player.rushTimer > 0) player.rushTimer = Math.max(0, player.rushTimer - SIM_DT);

      if (player.downed) {
        player.vx = 0;
        player.vy = 0;
        // Check teammate proximity revive in coop
        let beingRevived = false;
        for (const other of this.players.values()) {
          if (other.id !== player.id && !other.downed) {
            if (Math.hypot(other.x - player.x, other.y - player.y) <= 46) {
              beingRevived = true;
              break;
            }
          }
        }
        if (beingRevived) {
          player.reviveProgress = Math.min(1, player.reviveProgress + SIM_DT / 2.5);
          if (player.reviveProgress >= 1) {
            player.downed = false;
            player.reviveProgress = 0;
            player.hp = Math.round(player.maxHp * 0.45);
            player.invulnTicks = 45;
          }
        } else {
          player.reviveProgress = Math.max(0, player.reviveProgress - SIM_DT * 0.35);
        }
        continue;
      }

      const input = this.inputs.get(player.id) ?? { dx: 0, dy: 0 };
      const speed = this.getPlayerSpeed(player);
      player.vx = input.dx * speed;
      player.vy = input.dy * speed;
      player.x += player.vx * SIM_DT;
      player.y += player.vy * SIM_DT;

      if (Math.abs(player.vx) > 2) {
        player.facing = player.vx >= 0 ? 1 : -1;
      }
      if (Math.hypot(player.vx, player.vy) > 4) {
        player.animTime += SIM_DT;
      } else {
        player.animTime = 0;
      }

      this.resolveActorCollisions(player, playerRadius, stage);

      // Check ONLY real environmental water sources (flood surge, fountains, flowing creeks, aqueduct canals).
      // Kanne cannot conjure water out of thin air; stepping into natural water infuses 5s of drawn-water momentum!
      let nearWater = this.floodActive || this.barrierBroken;
      if (!nearWater) {
        for (const wz of stage.waterZones) {
          if (wz.id === this.frozenWaterZoneId) continue;
          if (Math.hypot(player.x - wz.x, player.y - wz.y) <= wz.buffRadius) {
            nearWater = true;
            break;
          }
        }
      }
      if (!nearWater && stage.riverPaths) {
        for (const rv of stage.riverPaths) {
          if (distanceToRiver(player.x, player.y, rv) <= rv.halfWidth + rv.buffMargin) {
            nearWater = true;
            break;
          }
        }
      }
      player.inWaterSource = nearWater;
      if (player.characterId === 'kanne') {
        if (nearWater) {
          player.waterChargeTimer = KANNE_WATER_CHARGE_DURATION;
        } else if (player.waterChargeTimer > 0) {
          player.waterChargeTimer = Math.max(0, player.waterChargeTimer - SIM_DT);
        }
      } else {
        player.waterChargeTimer = 0;
      }

      // Paralyzed by total mana depletion (5:00+ Boss fight): cannot cast or maintain barriers
      if (getBossManaExhaustion(this.bossBattleElapsed).paralyzed) {
        player.shieldActive = false;
        continue;
      }

      // Update skills & defense barrier
      for (const slot of player.skills) {
        const cfg = SKILLS[slot.id];
        const lv = cfg.levels[slot.level - 1];

        if (slot.id === 'defense_barrier') {
          if (!player.shieldActive) {
            player.shieldCooldown -= SIM_DT;
            if (player.shieldCooldown <= 0) {
              player.shieldActive = true;
              player.shieldCooldown = 0;
              this.tickEvents.push({
                type: 'skill_cast',
                playerId: player.id,
                skillId: 'defense_barrier',
                x: player.x,
                y: player.y,
                radius: 18,
              });
            }
          }
          continue;
        }

        if (slot.id === 'aqua_orbit') {
          // Continuous rotating orbs handled in updateOrbitOrbs
          continue;
        }

        slot.cooldown -= SIM_DT;
        if (slot.cooldown <= 0) {
          const castSuccess = this.castSkill(player, slot.id, slot.level);
          if (castSuccess) {
            slot.cooldown = lv.cooldown * this.getPlayerCooldownMult(player, cfg.element);
          } else {
            slot.cooldown = 0.2;
          }
        }
      }
    }
  }

  private castSkill(player: PlayerState, skillId: SkillId, level: number): boolean {
    const cfg = SKILLS[skillId];
    const lv = cfg.levels[level - 1];
    const powerMult = this.getPlayerPowerMult(player, cfg.element);
    const areaMult = this.getPlayerAreaMult(player, cfg.element);
    const damage = Math.round(lv.damage * powerMult);
    const waterEmp = this.getPlayerWaterEmpower(player);

    switch (skillId) {
      case 'water_bolt': {
        // Empowered Kanne gains +1 pierce at Lv.3+, +1 orb in Lv.6+, AND +1 torrential orb in Stage 10 downpour!
        const shotCount =
          lv.count + (waterEmp.active && level >= 6 ? 1 : 0) + (this.barrierBroken ? 1 : 0);
        const bonusPierce = waterEmp.active && level >= 3 ? 1 : 0;
        const targets = this.findNearestEnemies(player.x, player.y, shotCount, 335);
        if (targets.length === 0) return false;
        for (let i = 0; i < shotCount; i++) {
          const target = targets[i % targets.length];
          const targetingCore = target.type === 'frost_core';
          const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
          const spread = !targetingCore && shotCount > 1 ? (i - (shotCount - 1) / 2) * 0.13 : 0;
          const angle = baseAngle + spread;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: player.id,
            skillId,
            element: 'water',
            x: player.x,
            y: player.y,
            vx: Math.cos(angle) * lv.speed,
            vy: Math.sin(angle) * lv.speed,
            radius: Math.round(6 * Math.min(1.45, areaMult)),
            damage,
            pierceLeft: lv.pierce + bonusPierce,
            hitEnemyIds: [],
            ttl: 1.5,
            targetCoreId: targetingCore ? target.id : undefined,
          });
        }
        this.tickEvents.push({ type: 'skill_cast', playerId: player.id, skillId, x: player.x, y: player.y });
        return true;
      }

      case 'tidal_orb': {
        // Mid-close range heavy water smash (no full-screen sniping!) — gains +1 giant orb in Stage 10 rainstorm!
        const orbCount = lv.count + (this.barrierBroken ? 1 : 0);
        const targets = this.findNearestEnemies(player.x, player.y, orbCount, this.barrierBroken ? 280 : 210);
        if (targets.length === 0) return false;
        const stage = this.getStage();
        const pad = stage.wallThickness + 20;
        for (let i = 0; i < orbCount; i++) {
          const target = targets[i % targets.length];
          const ox = Math.max(pad, Math.min(stage.width - pad, target.x + this.rng.range(-12, 12)));
          const oy = Math.max(pad, Math.min(stage.height - pad, target.y + this.rng.range(-12, 12)));
          this.waterOrbs.push({
            id: this.nextEntityId++,
            ownerId: player.id,
            x: ox,
            y: oy,
            radius: Math.round(lv.radius * areaMult),
            damage,
            empowered: waterEmp.active,
            delay: 0.62,
            maxDelay: 0.62,
          });
        }
        this.tickEvents.push({ type: 'skill_cast', playerId: player.id, skillId, x: player.x, y: player.y });
        return true;
      }

      case 'ice_arrow': {
        const targets = this.findNearestEnemies(player.x, player.y, lv.count, 360);
        if (targets.length === 0) return false;
        for (let i = 0; i < lv.count; i++) {
          const target = targets[i % targets.length];
          const targetingCore = target.type === 'frost_core';
          const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
          const spread = !targetingCore && lv.count > 1 ? (i - (lv.count - 1) / 2) * 0.12 : 0;
          const angle = baseAngle + spread;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: player.id,
            skillId,
            element: 'ice',
            x: player.x,
            y: player.y,
            vx: Math.cos(angle) * lv.speed,
            vy: Math.sin(angle) * lv.speed,
            radius: lv.radius,
            damage,
            pierceLeft: lv.pierce,
            hitEnemyIds: [],
            ttl: 1.4,
            targetCoreId: targetingCore ? target.id : undefined,
          });
        }
        this.tickEvents.push({ type: 'skill_cast', playerId: player.id, skillId, x: player.x, y: player.y });
        return true;
      }

      case 'frost_nova': {
        const radius = Math.round(lv.radius * areaMult);
        this.tickEvents.push({
          type: 'skill_cast',
          playerId: player.id,
          skillId,
          x: player.x,
          y: player.y,
          radius,
        });
        for (const enemy of this.enemies) {
          if (Math.hypot(enemy.x - player.x, enemy.y - player.y) <= radius + enemy.radius) {
            this.damageEnemy(enemy, player, damage, 'ice', lv.duration);
          }
        }
        if (this.barrierBroken) {
          this.smashDynamicWallsInRadius(player.x, player.y, radius + 12);
        }
        return true;
      }

      case 'icicle_drop': {
        const targets = this.findNearestEnemies(player.x, player.y, lv.count, 320);
        if (targets.length === 0) return false;
        for (let i = 0; i < lv.count; i++) {
          const target = targets[i % targets.length];
          this.icicles.push({
            id: this.nextEntityId++,
            ownerId: player.id,
            x: target.x + this.rng.range(-10, 10),
            y: target.y + this.rng.range(-10, 10),
            radius: Math.round(lv.radius * areaMult),
            damage,
            delay: 0.42,
            maxDelay: 0.42,
          });
        }
        this.tickEvents.push({ type: 'skill_cast', playerId: player.id, skillId, x: player.x, y: player.y });
        return true;
      }

      case 'zoltraak': {
        // Zoltraak requires clear line of sight past solid stone walls/pillars (smartly targets visible foes!)
        const targets = this.findNearestEnemies(player.x, player.y, lv.count, 340, this.getStage());
        if (targets.length === 0) return false;
        for (const target of targets) {
          this.beams.push({
            id: this.nextEntityId++,
            x1: player.x,
            y1: player.y - 4,
            x2: target.x,
            y2: target.y,
            ttl: lv.duration,
            maxTtl: lv.duration,
          });
          this.damageEnemy(target, player, damage, 'arcane', 0);
        }
        this.tickEvents.push({ type: 'skill_cast', playerId: player.id, skillId, x: player.x, y: player.y });
        return true;
      }

      default:
        return false;
    }
  }

  private updateProjectiles(stage: StageConfig): void {
    const alive: ProjectileState[] = [];
    const pad = stage.wallThickness - 4;

    for (const proj of this.projectiles) {
      proj.x += proj.vx * SIM_DT;
      proj.y += proj.vy * SIM_DT;
      proj.ttl -= SIM_DT;

      if (
        proj.ttl <= 0 ||
        proj.x < pad ||
        proj.x > stage.width - pad ||
        proj.y < pad ||
        proj.y > stage.height - pad
      ) {
        continue;
      }

      // Stop if hitting solid pillar/tree/boulder (fountain & low crates allow projectiles across)
      let hitWall = false;
      for (const obs of stage.obstacles) {
        if (obs.kind === 'fountain' || obs.kind === 'crate') continue;
        if (obs.shape === 'rect' && obs.w && obs.h) {
          const halfW = obs.w / 2;
          const halfH = obs.h / 2;
          if (
            proj.x + proj.radius > obs.x - halfW &&
            proj.x - proj.radius < obs.x + halfW &&
            proj.y + proj.radius > obs.y - halfH &&
            proj.y - proj.radius < obs.y + halfH
          ) {
            hitWall = true;
            break;
          }
        } else if (obs.shape === 'circle' && obs.r) {
          if (Math.hypot(proj.x - obs.x, proj.y - obs.y) <= obs.r + proj.radius - 2) {
            hitWall = true;
            break;
          }
        }
      }
      if (!hitWall && this.dynamicWalls.length > 0) {
        for (const dw of this.dynamicWalls) {
          if (dw.delay > 0) continue;
          if (
            proj.x + proj.radius > dw.x - dw.w / 2 &&
            proj.x - proj.radius < dw.x + dw.w / 2 &&
            proj.y + proj.radius > dw.y - dw.h / 2 &&
            proj.y - proj.radius < dw.y + dw.h / 2
          ) {
            hitWall = true;
            break;
          }
        }
      }
      if (hitWall) continue;

      const owner = this.players.get(proj.ownerId);
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        if (proj.hitEnemyIds.includes(enemy.id)) continue;

        if (Math.hypot(enemy.x - proj.x, enemy.y - proj.y) <= enemy.radius + proj.radius) {
          proj.hitEnemyIds.push(enemy.id);
          // Shots locked onto a Frost Core pass cleanly past body-blocking mobs until hitting the core!
          if (!proj.targetCoreId || enemy.id === proj.targetCoreId) {
            proj.pierceLeft -= 1;
          }

          if (owner) {
            this.damageEnemy(enemy, owner, proj.damage, proj.element, proj.element === 'ice' ? 1.8 : 0);

            // Water Bolt splash wets & splashes damage onto nearby foes (never raw-damages fragile Frost Cores!)
            if (proj.skillId === 'water_bolt') {
              const slot = owner.skills.find((s) => s.id === 'water_bolt');
              const lv = SKILLS.water_bolt.levels[(slot?.level ?? 1) - 1];
              const splashRadius = lv.radius * this.getPlayerAreaMult(owner, 'water');
              const splashDmg = Math.max(4, Math.round(proj.damage * 0.45));
              for (const near of this.enemies) {
                if (near.id !== enemy.id && near.hp > 0 && near.type !== 'frost_core') {
                  if (Math.hypot(near.x - enemy.x, near.y - enemy.y) <= splashRadius) {
                    near.wetTimer = Math.max(near.wetTimer, 4.2);
                    near.slowTimer = Math.max(near.slowTimer, 1.1);
                    near.hp -= splashDmg;
                    near.hitFlashTicks = 2;
                    owner.damageDealt += splashDmg;
                    if (near.hp <= 0) {
                      this.handleEnemyKilled(near, owner);
                    }
                  }
                }
              }
            }
          }

          if (proj.pierceLeft <= 0) break;
        }
      }

      if (proj.pierceLeft > 0) {
        alive.push(proj);
      }
    }
    this.projectiles = alive;
  }

  private updateEnemyProjectiles(stage: StageConfig): void {
    const alive: EnemyProjectileState[] = [];
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
    const pad = stage.wallThickness - 4;

    for (const ep of this.enemyProjectiles) {
      // Gentle homing steering for Phantom Eye orbs (can be cleanly shed behind stone pillars!)
      if (ep.homingTurnRate && ep.homingTurnRate > 0 && alivePlayers.length > 0) {
        let closest: PlayerState | null = null;
        let bestD = Infinity;
        for (const p of alivePlayers) {
          const d = Math.hypot(p.x - ep.x, p.y - ep.y);
          if (d < bestD) {
            bestD = d;
            closest = p;
          }
        }
        if (closest && bestD > 6) {
          const spd = Math.hypot(ep.vx, ep.vy);
          const curAng = Math.atan2(ep.vy, ep.vx);
          const wantAng = Math.atan2(closest.y - ep.y, closest.x - ep.x);
          let diff = wantAng - curAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxStep = ep.homingTurnRate * SIM_DT;
          const nextAng = curAng + Math.max(-maxStep, Math.min(maxStep, diff));
          ep.vx = Math.cos(nextAng) * spd;
          ep.vy = Math.sin(nextAng) * spd;
        }
      }

      ep.x += ep.vx * SIM_DT;
      ep.y += ep.vy * SIM_DT;
      ep.ttl -= SIM_DT;

      if (
        ep.ttl <= 0 ||
        ep.x < pad ||
        ep.x > stage.width - pad ||
        ep.y < pad ||
        ep.y > stage.height - pad
      ) {
        continue;
      }

      // Blocked by solid stone pillars, trees & boulders, but flies right over the central fountain & creek!
      let blocked = false;
      for (const obs of stage.obstacles) {
        if (obs.kind === 'fountain' || obs.kind === 'crate') continue;
        if (obs.shape === 'rect' && obs.w && obs.h) {
          if (
            ep.x + ep.radius > obs.x - obs.w / 2 &&
            ep.x - ep.radius < obs.x + obs.w / 2 &&
            ep.y + ep.radius > obs.y - obs.h / 2 &&
            ep.y - ep.radius < obs.y + obs.h / 2
          ) {
            blocked = true;
            break;
          }
        } else if (obs.shape === 'circle' && obs.r) {
          if (Math.hypot(ep.x - obs.x, ep.y - obs.y) <= obs.r + ep.radius - 1) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked && this.dynamicWalls.length > 0) {
        for (const dw of this.dynamicWalls) {
          if (dw.delay > 0) continue;
          if (
            ep.x + ep.radius > dw.x - dw.w / 2 &&
            ep.x - ep.radius < dw.x + dw.w / 2 &&
            ep.y + ep.radius > dw.y - dw.h / 2 &&
            ep.y - ep.radius < dw.y + dw.h / 2
          ) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;

      let hitPlayer = false;
      for (const p of alivePlayers) {
        if (p.invulnTicks > 0) continue;
        if (Math.hypot(p.x - ep.x, p.y - ep.y) <= ep.radius + 7) {
          this.hurtPlayer(p, ep.damage);
          hitPlayer = true;
          break;
        }
      }
      if (!hitPlayer) {
        alive.push(ep);
      }
    }
    this.enemyProjectiles = alive;
  }

  private updateHazardZones(): void {
    const alive: HazardZoneState[] = [];
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);

    for (const hz of this.hazardZones) {
      hz.delay -= SIM_DT;
      if (hz.delay > 0) {
        alive.push(hz);
        continue;
      }

      this.tickEvents.push({
        type: 'hazard_detonate',
        x: hz.x,
        y: hz.y,
        radius: hz.radius,
      });

      for (const p of alivePlayers) {
        if (p.invulnTicks > 0) continue;
        if (Math.hypot(p.x - hz.x, p.y - hz.y) <= hz.radius + 6) {
          this.hurtPlayer(p, hz.damage);
        }
      }
    }

    this.hazardZones = alive;
  }

  private spawnEarthWalls(stage: StageConfig, target: PlayerState, count: number): void {
    const padX = stage.wallThickness + 62;
    const padY = stage.wallThickness + 56;
    const maxWalls = 4;
    for (let i = 0; i < count; i++) {
      if (this.dynamicWalls.length >= maxWalls) {
        // Retire oldest erupted wall so arena stays fresh & never clogs
        const oldIdx = this.dynamicWalls.findIndex((w) => w.delay <= 0);
        if (oldIdx >= 0) this.dynamicWalls.splice(oldIdx, 1);
        else break;
      }
      const horizontal = (this.tick + i) % 2 === 0;
      const w = horizontal ? 92 : 24;
      const h = horizontal ? 24 : 92;
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + this.rng.range(-0.45, 0.45);
      const dist = this.rng.range(76, 138);
      const wx = Math.max(padX, Math.min(stage.width - padX, target.x + target.vx * 0.35 + Math.cos(ang) * dist));
      const wy = Math.max(padY, Math.min(stage.height - padY, target.y + target.vy * 0.35 + Math.sin(ang) * dist));
      // Avoid stacking right on top of permanent pillars
      if (stage.obstacles.some((o) => Math.hypot(o.x - wx, o.y - wy) < 62)) continue;
      if (this.dynamicWalls.some((o) => Math.hypot(o.x - wx, o.y - wy) < 66)) continue;
      this.dynamicWalls.push({
        id: this.nextEntityId++,
        x: Math.round(wx),
        y: Math.round(wy),
        w,
        h,
        delay: 0.78,
        maxDelay: 0.78,
        ttl: 8.5,
        maxTtl: 8.5,
      });
    }
  }

  private updateDynamicWalls(stage: StageConfig): void {
    if (this.dynamicWalls.length === 0) return;
    const alive: DynamicWallState[] = [];
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);

    for (const dw of this.dynamicWalls) {
      if (dw.delay > 0) {
        dw.delay -= SIM_DT;
        if (dw.delay <= 0) {
          dw.delay = 0;
          this.tickEvents.push({
            type: 'hazard_detonate',
            x: dw.x,
            y: dw.y,
            radius: Math.round(Math.max(dw.w, dw.h) * 0.42),
          });
          // Damage & push out any player caught right on top of the erupting earth wall
          const wallObs: ObstacleDef = {
            id: `dw_${dw.id}`,
            kind: 'canyon_rock',
            shape: 'rect',
            x: dw.x,
            y: dw.y,
            w: dw.w,
            h: dw.h,
          };
          for (const p of alivePlayers) {
            if (
              Math.abs(p.x - dw.x) < dw.w / 2 + 7 &&
              Math.abs(p.y - dw.y) < dw.h / 2 + 7
            ) {
              if (p.invulnTicks <= 0) {
                this.hurtPlayer(p, 22);
              }
              this.pushOutOfObstacle(p, 8, wallObs);
            }
          }
          for (const e of this.enemies) {
            if (e.hp > 0) {
              this.pushOutOfObstacle(e, e.radius, wallObs);
            }
          }
        }
        alive.push(dw);
      } else {
        dw.ttl -= SIM_DT;
        if (dw.ttl > 0) {
          alive.push(dw);
        } else {
          // Wall crumbles gently into dust
          this.tickEvents.push({
            type: 'shatter',
            x: dw.x,
            y: dw.y,
            radius: 26,
          });
        }
      }
    }
    this.dynamicWalls = alive;
    void stage;
  }

  private updateAcidPools(): void {
    const alive: AcidPoolState[] = [];
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);

    for (const pool of this.acidPools) {
      pool.ttl -= SIM_DT;
      if (pool.ttl <= 0) continue;

      pool.tickTimer -= SIM_DT;
      const shouldDamage = pool.tickTimer <= 0;
      if (shouldDamage) {
        pool.tickTimer = 0.65;
      }

      if (shouldDamage) {
        for (const p of alivePlayers) {
          if (p.invulnTicks > 0) continue;
          if (Math.hypot(p.x - pool.x, p.y - pool.y) <= pool.radius + 5) {
            this.hurtPlayer(p, pool.damagePerTick);
          }
        }
      }
      alive.push(pool);
    }

    this.acidPools = alive;
  }

  private fireBossFanVolley(
    x: number,
    y: number,
    centerAngle: number,
    count: number,
    stepAngle: number,
    variant: 'wisp' | 'frost' | 'earth' = 'wisp',
    orbSpeed = 114,
    damage = 11,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = centerAngle + (i - (count - 1) / 2) * stepAngle;
      this.enemyProjectiles.push({
        id: this.nextEntityId++,
        x,
        y,
        vx: Math.cos(ang) * orbSpeed,
        vy: Math.sin(ang) * orbSpeed,
        radius: variant === 'earth' ? 5.5 : 5,
        damage,
        ttl: 3.2,
        variant,
      });
    }
  }

  private fireBossNovaVolley(
    x: number,
    y: number,
    baseAngle: number,
    count: number,
    variant: 'wisp' | 'frost' | 'earth' = 'wisp',
    orbSpeedOverride?: number,
    damageOverride?: number,
  ): void {
    const orbSpeed = orbSpeedOverride ?? (variant === 'frost' ? 132 : variant === 'earth' ? 140 : 102);
    const damage = damageOverride ?? (variant === 'frost' || variant === 'earth' ? 22 : 10);
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (i * Math.PI * 2) / count;
      this.enemyProjectiles.push({
        id: this.nextEntityId++,
        x,
        y,
        vx: Math.cos(ang) * orbSpeed,
        vy: Math.sin(ang) * orbSpeed,
        radius: 4.5,
        damage,
        ttl: 3.4,
        variant,
      });
    }
  }

  private updateWaterOrbs(): void {
    const pending: WaterOrbStrikeState[] = [];
    for (const orb of this.waterOrbs) {
      orb.delay -= SIM_DT;
      if (orb.delay > 0) {
        pending.push(orb);
        continue;
      }

      const owner = this.players.get(orb.ownerId);
      this.tickEvents.push({
        type: 'skill_cast',
        playerId: orb.ownerId,
        skillId: 'tidal_orb',
        x: orb.x,
        y: orb.y,
        radius: orb.radius,
      });

      if (owner) {
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const dist = Math.hypot(enemy.x - orb.x, enemy.y - orb.y);
          if (dist <= orb.radius + enemy.radius) {
            this.damageEnemy(enemy, owner, orb.damage, 'water', 0);
            enemy.wetTimer = Math.max(enemy.wetTimer, 5.0);
            enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
            // Gentle stagger outward (not screen-wide knockback invincibility)
            if (!enemy.isBoss && enemy.type !== 'frost_core' && enemy.hp > 0) {
              const ang = dist > 0.5 ? Math.atan2(enemy.y - orb.y, enemy.x - orb.x) : 0;
              const kb = enemy.isElite ? 3 : orb.empowered ? 8 : 4;
              enemy.x += Math.cos(ang) * kb;
              enemy.y += Math.sin(ang) * kb;
            }
          }
        }
      }
      if (this.barrierBroken) {
        this.smashDynamicWallsInRadius(orb.x, orb.y, orb.radius + 14);
      }
    }
    this.waterOrbs = pending;
  }

  private smashDynamicWallsInRadius(x: number, y: number, radius: number): void {
    if (this.dynamicWalls.length === 0) return;
    const kept: DynamicWallState[] = [];
    for (const dw of this.dynamicWalls) {
      if (dw.delay > 0) {
        kept.push(dw);
        continue;
      }
      const closestX = Math.max(dw.x - dw.w / 2, Math.min(dw.x + dw.w / 2, x));
      const closestY = Math.max(dw.y - dw.h / 2, Math.min(dw.y + dw.h / 2, y));
      if (Math.hypot(x - closestX, y - closestY) <= radius) {
        this.tickEvents.push({
          type: 'shatter',
          x: dw.x,
          y: dw.y,
          radius: 46,
        });
      } else {
        kept.push(dw);
      }
    }
    this.dynamicWalls = kept;
  }

  private updateIcicles(): void {
    const pending: IcicleStrikeState[] = [];
    for (const ic of this.icicles) {
      ic.delay -= SIM_DT;
      if (ic.delay > 0) {
        pending.push(ic);
        continue;
      }

      const owner = this.players.get(ic.ownerId);
      this.tickEvents.push({
        type: 'skill_cast',
        playerId: ic.ownerId,
        skillId: 'icicle_drop',
        x: ic.x,
        y: ic.y,
        radius: ic.radius,
      });

      if (owner) {
        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          if (Math.hypot(enemy.x - ic.x, enemy.y - ic.y) <= ic.radius + enemy.radius) {
            this.damageEnemy(enemy, owner, ic.damage, 'ice', 2.2);
          }
        }
      }
      if (this.barrierBroken) {
        this.smashDynamicWallsInRadius(ic.x, ic.y, ic.radius + 14);
      }
    }
    this.icicles = pending;
  }

  private updateOrbitOrbs(): void {
    this.orbitAngle += SIM_DT * 3.4;
    // Decay per-enemy orbit hit cooldowns
    for (const [key, val] of this.orbitHitCooldowns.entries()) {
      const next = val - SIM_DT;
      if (next <= 0) this.orbitHitCooldowns.delete(key);
      else this.orbitHitCooldowns.set(key, next);
    }

    const exhaust = getBossManaExhaustion(this.bossBattleElapsed);
    if (exhaust.paralyzed) {
      this.orbitOrbs = [];
      return;
    }

    const orbs: OrbitOrbState[] = [];
    for (const player of this.players.values()) {
      if (player.downed) continue;
      const slot = player.skills.find((s) => s.id === 'aqua_orbit');
      if (!slot) continue;

      const lv = SKILLS.aqua_orbit.levels[slot.level - 1];
      const orbitDist = lv.radius * this.getPlayerAreaMult(player, 'water');
      const damage = Math.round(lv.damage * this.getPlayerPowerMult(player, 'water'));
      const speedRatio = lv.speed / 3.4;

      for (let i = 0; i < lv.count; i++) {
        const angle = this.orbitAngle * speedRatio + (i * Math.PI * 2) / lv.count;
        const ox = player.x + Math.cos(angle) * orbitDist;
        const oy = player.y + Math.sin(angle) * orbitDist;
        const orbRadius = 7;

        orbs.push({ ownerId: player.id, x: ox, y: oy, radius: orbRadius, angle });

        for (const enemy of this.enemies) {
          if (enemy.hp <= 0) continue;
          const cdKey = `${player.id}:${enemy.id}`;
          if (this.orbitHitCooldowns.has(cdKey)) continue;

          if (Math.hypot(enemy.x - ox, enemy.y - oy) <= enemy.radius + orbRadius) {
            this.orbitHitCooldowns.set(cdKey, lv.cooldown * exhaust.cooldownMult);
            this.damageEnemy(enemy, player, damage, 'water', 0);
            // Gentle knockback outward from player
            if (!enemy.isBoss && enemy.type !== 'frost_core') {
              const ang = Math.atan2(enemy.y - player.y, enemy.x - player.x);
              const kb = enemy.isElite ? 3 : 10;
              enemy.x += Math.cos(ang) * kb;
              enemy.y += Math.sin(ang) * kb;
            }
          }
        }
      }
    }
    this.orbitOrbs = orbs;
  }

  private updateBeams(): void {
    this.beams = this.beams.filter((b) => {
      b.ttl -= SIM_DT;
      return b.ttl > 0;
    });
  }

  private damageEnemy(
    enemy: EnemyState,
    attacker: PlayerState,
    rawDamage: number,
    element: ElementType,
    freezeDuration: number,
  ): void {
    if (enemy.hp <= 0) return;
    if (enemy.phaseInvulnTimer > 0) return;

    // Fragile Weak-Point Frost Core: every skill hit cleanly cracks exact 1 pip (6 cracks to shatter, 0.12s same-frame ICD)!
    // Works equally well for dry Kanne, defensive builds & Lawine without lowering Boss overall difficulty.
    if (enemy.type === 'frost_core') {
      if ((this.frostCoreHitCooldowns.get(enemy.id) ?? 0) > 0) return;
      this.frostCoreHitCooldowns.set(enemy.id, 0.12);
      enemy.hp = Math.max(0, enemy.hp - 1);
      enemy.hitFlashTicks = 5;
      this.tickEvents.push({
        type: 'damage',
        x: enemy.x + this.rng.range(-3, 3),
        y: enemy.y - enemy.radius - 3,
        amount: 1,
        element,
        isCrit: true,
        isShatter: true,
        isFreeze: false,
      });
      if (enemy.hp <= 0) {
        this.frostCoreHitCooldowns.delete(enemy.id);
        this.handleEnemyKilled(enemy, attacker);
      }
      return;
    }

    let finalDamage = rawDamage;
    let isCrit = false;
    let isShatter = false;
    let isFreeze = false;

    // Stage 10 Earth Mage Renewable Earth-Yellow Protective Barrier:
    // Blocks ALL HP damage until shattered! Torrential Overdrive (after 60s sky shatter) shreds shields dramatically!
    if (enemy.shield > 0) {
      if (element === 'water') {
        enemy.wetTimer = Math.max(enemy.wetTimer, 4.2);
      } else if (element === 'ice') {
        enemy.slowTimer = Math.max(enemy.slowTimer, 1.2);
        if (enemy.wetTimer > 0) {
          const iceMult = attacker.characterId === 'lawine' ? 1.32 : 1.15;
          finalDamage = Math.round(finalDamage * iceMult);
          isCrit = true;
          isShatter = true;
          this.tickEvents.push({
            type: 'shatter',
            x: enemy.x,
            y: enemy.y,
            radius: 36,
          });
        }
      }

      if (this.barrierBroken) {
        const shieldBreakMult =
          element === 'water' ? 2.4 : element === 'ice' ? 2.2 : 1.5;
        finalDamage = Math.round(finalDamage * shieldBreakMult);
        isCrit = true;
      }

      const dealtShield = Math.max(1, finalDamage);
      enemy.shield = Math.max(0, enemy.shield - dealtShield);
      enemy.hitFlashTicks = 3;
      attacker.damageDealt += dealtShield;

      this.tickEvents.push({
        type: 'damage',
        x: enemy.x + this.rng.range(-5, 5),
        y: enemy.y - enemy.radius - 4,
        amount: dealtShield,
        element,
        isCrit,
        isShatter,
        isFreeze: false,
        isShieldHit: true,
      });

      if (enemy.shield <= 0) {
        const stage = this.getStage();
        this.earthShieldRegenTimer = this.barrierBroken ? 4.2 : 4.6;
        this.tickEvents.push({
          type: 'shatter',
          x: enemy.x,
          y: enemy.y,
          radius: 64,
        });
        this.tickEvents.push({ type: 'boss_stun', x: enemy.x, y: enemy.y });

        const wasChanneling = enemy.channelTimer > 0;
        if (wasChanneling) {
          enemy.channelTimer = 0;
          enemy.channelMax = 0;
          enemy.bossAttackKind = 'none';
          enemy.stunTimer = 2.05;
          enemy.attackCooldown = this.barrierBroken ? 0.85 : 1.0;
          if (this.bossStunRewardCooldown <= 0) {
            this.bossStunRewardCooldown = 20;
            this.pickups.push({
              id: this.nextEntityId++,
              kind: 'herb',
              x: Math.max(stage.wallThickness + 24, Math.min(stage.width - stage.wallThickness - 24, enemy.x)),
              y: Math.max(stage.wallThickness + 24, Math.min(stage.height - stage.wallThickness - 24, enemy.y + 18)),
              value: 24,
              magnetTargetId: null,
            });
          }
          this.activeBanner = {
            title: '★ 大地防護罩粉碎・大招中斷！',
            subtitle: '岩盾碎裂且暈眩 2.0 秒 — 把握本體破防窗口全力輸出！',
            ttl: 2.3,
          };
        } else {
          enemy.stunTimer = 1.55;
          if (this.bossStunRewardCooldown <= 0) {
            this.bossStunRewardCooldown = 22;
            this.pickups.push({
              id: this.nextEntityId++,
              kind: 'herb',
              x: Math.max(stage.wallThickness + 24, Math.min(stage.width - stage.wallThickness - 24, enemy.x)),
              y: Math.max(stage.wallThickness + 24, Math.min(stage.height - stage.wallThickness - 24, enemy.y + 18)),
              value: 18,
              magnetTargetId: null,
            });
          }
          this.activeBanner = this.barrierBroken
            ? {
                title: '✦ 土黃防護罩擊破！暴雨破防！',
                subtitle: '大雨中護盾不再循環重築 — 趁現在對本體傾瀉火力！',
                ttl: 2.0,
              }
            : {
                title: '✦ 土黃防護罩擊破！本體暴露破防！',
                subtitle: '護盾將於數秒後重聚 — 趁現在對本體傾瀉火力！',
                ttl: 2.0,
              };
        }
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
      }
      return;
    }

    // Wall-slam stun shatters Boss water-pressure armor and deals +45% guard-break crit!
    // Otherwise Boss Phase 2/3 armor OR heavy stone-shelled foes (rock_beetle 35% armor)
    // reduce chip damage — EXCEPT empowered Kanne's high-mass physical water strikes punch through 60% of armor!
    const waterEmp = element === 'water' ? this.getPlayerWaterEmpower(attacker) : null;
    const rawArmor = enemy.isBoss
      ? enemy.channelTimer > 0
        ? enemy.type === 'boss_earth_mage'
          ? 0.45
          : this.bossChannelCoresBroken >= 1
            ? 0.25
            : 0.55
        : enemy.type === 'boss_frost_wyrm' || enemy.type === 'boss_earth_mage'
          ? enemy.bossPhase >= 3
            ? 0.30
            : enemy.bossPhase === 2
              ? 0.25
              : 0
          : enemy.bossPhase >= 3
            ? 0.25
            : enemy.bossPhase === 2
              ? 0.2
              : 0
      : enemy.armorPct;

    if (enemy.stunTimer > 0) {
      finalDamage = Math.round(finalDamage * (enemy.type === 'boss_frost_wyrm' ? 1.35 : 1.45));
      isCrit = true;
    } else if (rawArmor > 0) {
      const effectiveArmor = rawArmor * (1 - (waterEmp?.active ? waterEmp.armorPierceFrac : 0));
      finalDamage = Math.max(1, Math.round(finalDamage * (1 - effectiveArmor)));
      if (waterEmp?.active) {
        isCrit = true;
      }
    }

    if (element === 'water') {
      enemy.wetTimer = Math.max(enemy.wetTimer, 4.2);
      enemy.slowTimer = Math.max(enemy.slowTimer, 0.9);
    }

    if (element === 'ice') {
      enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
      const canTriggerCombo = enemy.wetTimer > 0 || enemy.freezeTimer > 0;
      if (canTriggerCombo) {
        const bonusMult = enemy.isBoss
          ? attacker.characterId === 'lawine'
            ? 1.32
            : 1.15
          : attacker.characterId === 'lawine'
            ? 1.45
            : 1.25;
        finalDamage = Math.round(finalDamage * bonusMult);
        isCrit = true;
        isShatter = true;

        const bossBusy =
          enemy.isBoss && (enemy.telegraphTimer > 0 || enemy.dashTimer > 0 || enemy.channelTimer > 0);
        const canFreeze =
          enemy.freezeTimer <= 0 &&
          (!enemy.isBoss || (enemy.freezeResistTimer <= 0 && !bossBusy));

        if (canFreeze) {
          isFreeze = true;
          const dur = enemy.isBoss
            ? 0.55
            : enemy.isElite
              ? Math.min(0.85, (freezeDuration || 1.6) * 0.45)
              : freezeDuration || 1.8;
          enemy.freezeTimer = Math.max(enemy.freezeTimer, dur);
          if (enemy.isBoss) {
            // Prevent perma-freezing the Boss while keeping water×ice shatter bursts rewarding!
            enemy.freezeResistTimer = 7.0;
          }
          this.tickEvents.push({ type: 'freeze', x: enemy.x, y: enemy.y });
        }

        // Shatter splash damage around frozen/wet target!
        const shatterRadius = 36;
        const shatterDmg = Math.max(4, Math.round(rawDamage * 0.38));
        this.tickEvents.push({
          type: 'shatter',
          x: enemy.x,
          y: enemy.y,
          radius: shatterRadius,
        });
        for (const other of this.enemies) {
          if (other.id !== enemy.id && other.hp > 0 && other.type !== 'frost_core') {
            if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= shatterRadius) {
              other.hp -= shatterDmg;
              other.hitFlashTicks = 3;
              attacker.damageDealt += shatterDmg;
              if (other.hp <= 0) {
                this.handleEnemyKilled(other, attacker);
              }
            }
          }
        }
      }
    }

    enemy.hp -= finalDamage;
    // Stage 10 pre-60s climax guard: if an over-leveled build somehow pushes Earth Mage to 25% HP before the sky breaks,
    // he slams up a fresh fortified Earth Shield so players always experience the 1-minute rainstorm reversal!
    if (enemy.type === 'boss_earth_mage' && !this.barrierBroken && enemy.hp < Math.ceil(enemy.maxHp * 0.25)) {
      enemy.hp = Math.ceil(enemy.maxHp * 0.25);
      if (enemy.shieldMax > 0) {
        enemy.shield = enemy.shieldMax;
        enemy.stunTimer = 0;
      }
    }
    enemy.hitFlashTicks = 3;
    attacker.damageDealt += finalDamage;

    this.tickEvents.push({
      type: 'damage',
      x: enemy.x + this.rng.range(-4, 4),
      y: enemy.y - enemy.radius - 2,
      amount: finalDamage,
      element,
      isCrit,
      isShatter,
      isFreeze,
    });

    if (enemy.hp <= 0) {
      this.handleEnemyKilled(enemy, attacker);
    }
  }

  private handleEnemyKilled(enemy: EnemyState, killer: PlayerState): void {
    killer.kills += 1;
    this.tickEvents.push({
      type: 'enemy_death',
      enemyType: enemy.type,
      x: enemy.x,
      y: enemy.y,
      isElite: enemy.isElite,
    });

    if (enemy.isBoss) {
      const stage = this.getStage();
      const bountyXp = stage.boss?.bountyXp ?? 2200;
      this.bossDefeated = true;
      this.bossBattleElapsed = 0;
      this.lastManaExhaustTier = 0;
      this.bossClearDelay = 3.2;
      this.bossMagnetDelay = 0.55;
      this.lastBossBountyXp = bountyXp;
      this.hazardZones = [];
      this.acidPools = [];
      this.dynamicWalls = [];
      this.enemyProjectiles = [];
      this.frozenWaterZoneId = null;
      this.frozenWaterZoneTimer = 0;

      // Vaporize leftover stray mobs & frost cores cleanly so the victory crystal celebration is 100% safe!
      for (const other of this.enemies) {
        if (other.id !== enemy.id && other.hp > 0) {
          other.hp = 0;
          this.tickEvents.push({
            type: 'enemy_death',
            enemyType: other.type,
            x: other.x,
            y: other.y,
            isElite: other.isElite,
          });
        }
      }

      // Erupt gleaming large golden Boss Mana Crystals totaling exact fixed bountyXp!
      const crystalCount = bountyXp >= 4000 ? 16 : 12;
      const baseVal = Math.floor(bountyXp / crystalCount);
      let remVal = bountyXp - baseVal * crystalCount;
      const pad = stage.wallThickness + 24;
      for (let c = 0; c < crystalCount; c++) {
        const ang = (c / crystalCount) * Math.PI * 2 + 0.22;
        const ringR = c % 2 === 0 ? 48 : 30;
        const cx = Math.max(pad, Math.min(stage.width - pad, enemy.x + Math.cos(ang) * ringR));
        const cy = Math.max(pad, Math.min(stage.height - pad, enemy.y + Math.sin(ang) * ringR));
        const val = baseVal + (remVal > 0 ? 1 : 0);
        if (remVal > 0) remVal -= 1;
        this.pickups.push({
          id: this.nextEntityId++,
          kind: 'xp_large',
          x: cx,
          y: cy,
          value: val,
          magnetTargetId: null,
        });
      }

      // Bonus Boss trophy points on top of all level-up SP/AP earned from the crystal burst!
      for (const p of this.players.values()) {
        p.sp += 1;
        p.ap += 1;
        p.pendingQuickPerks = null;
      }

      this.activeBanner = {
        title: `★ 討伐成功 — ${stage.boss?.name ?? 'BOSS'} 擊破！`,
        subtitle: `爆出巨額魔力結晶（+${bountyXp} XP・額外 +1 SP / +1 AP）— 全圖吸收升級中！`,
        ttl: 3.4,
      };
      this.tickEvents.push({
        type: 'wave_banner',
        title: this.activeBanner.title,
        subtitle: this.activeBanner.subtitle,
      });
      return;
    }

    if (enemy.type === 'frost_core') {
      this.bossChannelCoresBroken += 1;
      // Modest shatter recoil pulse (keeps nearby mobs from instant body-blocking without wiping the wave!)
      const blastRadius = 65;
      this.tickEvents.push({ type: 'shatter', x: enemy.x, y: enemy.y, radius: blastRadius });
      for (const other of this.enemies) {
        if (other.id === enemy.id || other.hp <= 0 || other.isBoss || other.type === 'frost_core') continue;
        const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
        if (d <= blastRadius) {
          const ang = d > 0.5 ? Math.atan2(other.y - enemy.y, other.x - enemy.x) : 0;
          other.x += Math.cos(ang) * 20;
          other.y += Math.sin(ang) * 20;
          other.slowTimer = Math.max(other.slowTimer, 0.8);
          other.hp -= 35;
          other.hitFlashTicks = 3;
          if (other.hp <= 0) {
            this.handleEnemyKilled(other, killer);
          }
        }
      }
      // Breaking 1/2 Frost Core cracks Boss's channeling shield (55% -> 25%) and weakens impending cataclysm!
      if (this.bossChannelCoresBroken === 1) {
        this.activeBanner = {
          title: '✦ 擊碎 1/2 冰核！古龍護盾龜裂（55% → 25%）！',
          subtitle: '再擊碎第 2 核即可完全斷招並解凍活水！',
          ttl: 2.0,
        };
      }
      return;
    }

    if (enemy.isElite) {
      // Elite drops 4 rich mana gems + guaranteed healing herb
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.4;
        this.pickups.push({
          id: this.nextEntityId++,
          kind: 'xp_large',
          x: enemy.x + Math.cos(ang) * 14,
          y: enemy.y + Math.sin(ang) * 14,
          value: Math.round(enemy.xpValue / 4),
          magnetTargetId: null,
        });
      }
      this.pickups.push({
        id: this.nextEntityId++,
        kind: 'herb',
        x: enemy.x,
        y: enemy.y,
        value: 28,
        magnetTargetId: null,
      });
    } else {
      if (enemy.xpValue > 0) {
        this.spawnOrMergeXpPickup(enemy.x, enemy.y, enemy.xpValue);
      }
      if (this.rng.next() < 0.045) {
        this.pickups.push({
          id: this.nextEntityId++,
          kind: 'herb',
          x: enemy.x + 6,
          y: enemy.y,
          value: 16,
          magnetTargetId: null,
        });
      }
    }
  }

  private spawnOrMergeXpPickup(x: number, y: number, value: number): void {
    // Merge into nearby unmagnetized XP gem so battlefield & network snapshots stay tidy
    const smallCount = this.pickups.filter((p) => p.kind === 'xp_small' && !p.magnetTargetId).length;
    const mergeRadius = smallCount > 24 ? 42 : 20;
    for (const pk of this.pickups) {
      if ((pk.kind === 'xp_small' || pk.kind === 'xp_large') && !pk.magnetTargetId) {
        if (Math.hypot(pk.x - x, pk.y - y) <= mergeRadius) {
          pk.value += value;
          pk.kind = 'xp_large';
          return;
        }
      }
    }
    this.pickups.push({
      id: this.nextEntityId++,
      kind: value >= 10 ? 'xp_large' : 'xp_small',
      x,
      y,
      value,
      magnetTargetId: null,
    });
  }

  private updateEnemies(stage: StageConfig): void {
    // Decay per-core fragile hit cooldowns (0.12s same-frame spread protection)
    for (const [id, cd] of this.frostCoreHitCooldowns.entries()) {
      const next = cd - SIM_DT;
      if (next <= 0) this.frostCoreHitCooldowns.delete(id);
      else this.frostCoreHitCooldowns.set(id, next);
    }

    // Filter out killed enemies first
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.hitFlashTicks > 0) e.hitFlashTicks -= 1;
      if (e.wetTimer > 0) e.wetTimer = Math.max(0, e.wetTimer - SIM_DT);
      if (e.freezeResistTimer > 0) e.freezeResistTimer = Math.max(0, e.freezeResistTimer - SIM_DT);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - SIM_DT);

      // Stationary destructible Frost Core crystals spawned by Stage 8 Boss during crystal_channel
      if (e.type === 'frost_core') {
        e.vx = 0;
        e.vy = 0;
        e.animPhase += SIM_DT * 4;
        continue;
      }

      // Splash wet onto enemies during flood surge, Stage 10 rainstorm, near fountain rim, or wading in creek/canal!
      if (this.floodActive || this.barrierBroken) {
        e.wetTimer = Math.max(e.wetTimer, 2.2);
      }
      for (const wz of stage.waterZones) {
        if (wz.id === this.frozenWaterZoneId) continue;
        if (Math.hypot(e.x - wz.x, e.y - wz.y) <= wz.wetRadius) {
          e.wetTimer = Math.max(e.wetTimer, 2.8);
        }
      }
      if (stage.riverPaths) {
        for (const rv of stage.riverPaths) {
          if (distanceToRiver(e.x, e.y, rv) <= rv.halfWidth + 8) {
            e.wetTimer = Math.max(e.wetTimer, 3.0);
          }
        }
      }

      if (e.phaseInvulnTimer > 0) {
        e.phaseInvulnTimer = Math.max(0, e.phaseInvulnTimer - SIM_DT);
        e.telegraphTimer = 0;
        e.dashTimer = 0;
        e.vx = 0;
        e.vy = 0;
        continue;
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - SIM_DT);
        e.telegraphTimer = 0;
        e.dashTimer = 0;
        e.vx = 0;
        e.vy = 0;
        continue;
      }

      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - SIM_DT);
        if (!e.isBoss) {
          e.telegraphTimer = 0;
          e.dashTimer = 0;
        }
        e.vx = 0;
        e.vy = 0;
        continue;
      }

      // Bleak atmospheric reminder mid-duel (pure rain-outside-the-dome mood, zero hint of barrier cracking!)
      if (
        e.isBoss &&
        e.type === 'boss_earth_mage' &&
        !this.barrierBroken &&
        !this.barrierCrackWhispered &&
        this.bossBattleElapsed >= 35
      ) {
        this.barrierCrackWhispered = true;
        this.activeBanner = {
          title: '🌧 結界外的雨依舊劈啪作響……',
          subtitle: '暴雨正猛烈敲打著天幕之外，但乾涸的石谷裡依舊滴水未落。',
          ttl: 3.0,
        };
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
      }

      // Stage 10 Climax: Sky Barrier Shatters unannounced after holding out for 1 full minute (60s) in the dry gorge!
      if (
        e.isBoss &&
        e.type === 'boss_earth_mage' &&
        !this.barrierBroken &&
        this.bossBattleElapsed >= 60
      ) {
        this.barrierBroken = true;
        this.rainSurge = 0.02;
        e.wetTimer = Math.max(e.wetTimer, 2.5);
        e.bossPhase = 2;
        e.phaseInvulnTimer = 0.9;
        e.bossAttackKind = 'none';
        e.telegraphTimer = 0;
        e.channelTimer = 0;
        e.channelMax = 0;
        e.attackCooldown = 1.25;
        // Clear pending pre-shatter rocks/spikes and grant a dramatic rainstorm rally heal (+30% HP, reviving downed partner in 2P!)
        this.enemyProjectiles = [];
        this.hazardZones = [];
        for (const pl of this.players.values()) {
          if (pl.downed) {
            pl.downed = false;
            pl.reviveProgress = 0;
            pl.hp = Math.round(pl.maxHp * 0.45);
            pl.invulnTicks = Math.max(pl.invulnTicks, 45);
          } else {
            pl.hp = Math.min(pl.maxHp, pl.hp + Math.round(pl.maxHp * 0.30));
            pl.invulnTicks = Math.max(pl.invulnTicks, 36);
          }
        }
        const coopMult = this.players.size > 1 ? 1.7 : 1.0;
        e.shieldMax = Math.round(3200 * coopMult);
        e.shield = e.shieldMax;
        this.pickups.push({
          id: this.nextEntityId++,
          kind: 'herb',
          x: Math.round(stage.width / 2),
          y: Math.round(stage.height / 2),
          value: 30,
          magnetTargetId: null,
        });
        this.activeBanner = {
          title: '★ 蒼白結界破碎！傾盆大雨傾瀉而下！',
          subtitle: '「結界竟然被打破了……！？」— 全谷積水暴漲，暴雨解放可一舉沖碎岩盾與岩壁！',
          ttl: 3.8,
        };
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
        continue;
      }

      // Pre-60s dry standoff: Richter passively regenerates his ochre Earth Shield every ~4.6s to stay overwhelming!
      // Post-60s rainstorm: NO boring 4s stall loop — he only slams up desperation shields at 62% HP, 32% HP, and Earth Bastion!
      if (
        e.isBoss &&
        e.type === 'boss_earth_mage' &&
        !this.barrierBroken &&
        e.shield <= 0 &&
        e.shieldMax > 0
      ) {
        this.earthShieldRegenTimer -= SIM_DT;
        if (this.earthShieldRegenTimer <= 0) {
          const coopMult = this.players.size > 1 ? 1.7 : 1.0;
          e.shieldMax = Math.round(2600 * coopMult);
          e.shield = e.shieldMax;
          this.tickEvents.push({
            type: 'shatter',
            x: e.x,
            y: e.y,
            radius: 44,
          });
        }
      }

      // Post-60s desperation stand at 62% HP: frantic shield reform + cross-fissure eruption!
      if (
        e.isBoss &&
        e.type === 'boss_earth_mage' &&
        this.barrierBroken &&
        !this.earthDesperation62Triggered &&
        e.hp <= e.maxHp * 0.62
      ) {
        this.earthDesperation62Triggered = true;
        const coopMult = this.players.size > 1 ? 1.7 : 1.0;
        e.shieldMax = Math.round(3000 * coopMult);
        e.shield = e.shieldMax;
        if (alivePlayers.length > 0) {
          this.spawnEarthWalls(stage, alivePlayers[0], 2);
        }
        this.tickEvents.push({ type: 'shatter', x: e.x, y: e.y, radius: 52 });
      }

      // Boss 3-Phase Escalation (65% HP -> Phase 2 Armor, 30%/35% HP -> Phase 3 Final Overload / Berserk!)
      // No free full-map floods: enraging makes the Boss MORE dangerous rather than handing players global buffs!
      if (e.isBoss && e.type !== 'boss_earth_mage' && e.bossPhase === 1 && e.hp <= e.maxHp * 0.65) {
        e.bossPhase = 2;
        e.phaseInvulnTimer = 1.0;
        e.bossAttackKind = 'none';
        e.channelTimer = 0;
        e.channelMax = 0;
        e.attackCooldown = 0.65;
        if (e.type === 'boss_frost_wyrm') {
          this.bossChannelCoresBroken = 0;
          this.frozenWaterZoneId = null;
          this.frozenWaterZoneTimer = 0;
          for (const other of this.enemies) {
            if (other.type === 'frost_core' && other.hp > 0) {
              other.hp = 0;
            }
          }
          // Phase 2 summons a crisp pair of 0-XP guards (keeps focus on the Frost Wyrm!)
          this.spawnEnemy(stage, 'phantom_eye');
          this.spawnEnemy(stage, 'canyon_hawk');
          this.activeBanner = {
            title: '⚡ 霜鎧古龍・第 2 階段！霜鎧護盾與魔物軍勢！',
            subtitle: '古龍減傷 25%、召喚大量魔物並加速翼襲突擊！',
            ttl: 2.5,
          };
        } else {
          this.spawnEnemy(stage, 'aqueduct_wisp');
          this.spawnEnemy(stage, 'aqueduct_wisp');
          this.activeBanner = {
            title: '⚡ 古代水道巨獸・第 2 階段！展開水壓護膜！',
            subtitle: '減傷 20% 並召喚水道幽靈 — 引導衝鋒撞牆可擊碎護膜！',
            ttl: 2.6,
          };
        }
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
        continue;
      }

      const phase3Threshold =
        e.type === 'boss_earth_mage' ? 0.32 : e.type === 'boss_frost_wyrm' ? 0.35 : 0.30;
      if (e.isBoss && e.bossPhase === 2 && e.hp <= e.maxHp * phase3Threshold) {
        e.bossPhase = 3;
        e.phaseInvulnTimer = 0.9;
        e.bossAttackKind = 'none';
        e.channelTimer = 0;
        e.channelMax = 0;
        e.attackCooldown = 0.5;
        if (e.type === 'boss_frost_wyrm') {
          for (const other of this.enemies) {
            if (other.type === 'frost_core' && other.hp > 0) {
              other.hp = 0;
            }
          }
          if (stage.waterZones.length > 0) {
            this.frozenWaterZoneId = stage.waterZones[0].id;
            this.frozenWaterZoneTimer = 12.0;
          }
          // Phase 3 BERSERK summons an agile 3-mob guard pack (no spongy obsidian_golem)
          this.spawnEnemy(stage, 'canyon_hawk');
          this.spawnEnemy(stage, 'dash_wolf');
          this.spawnEnemy(stage, 'phantom_eye');
          this.activeBanner = {
            title: '🔥 霜鎧古龍・極寒暴走！攻速移速全面激增！',
            subtitle: '解鎖 14 向極寒星環、高速連段翼襲與暴走魔物潮！',
            ttl: 2.6,
          };
        } else if (e.type === 'boss_earth_mage') {
          // Pure zero-mob Phase 3: frantically reforms Earth Shield & raises 3 earthen stone walls!
          const coopMult = this.players.size > 1 ? 1.7 : 1.0;
          e.shieldMax = Math.round(3200 * coopMult);
          e.shield = e.shieldMax;
          if (alivePlayers.length > 0) {
            this.spawnEarthWalls(stage, alivePlayers[0], 3);
          }
          this.activeBanner = {
            title: '🔥 利希塔・焦躁狂攻！',
            subtitle: '土黃護盾重築、裂谷十字地裂與岩牆襲來——趁暴雨一次轟碎他的防線！',
            ttl: 2.6,
          };
        } else {
          this.spawnEnemy(stage, 'aqueduct_wisp');
          this.spawnEnemy(stage, 'aqueduct_wisp');
          this.activeBanner = {
            title: '🔥 最終過載・第 3 階段！全周水壓彈幕解鎖！',
            subtitle: '水壓護膜強化至 25% 且攻擊全面加速 — 抓準破防做最後一擊！',
            ttl: 2.6,
          };
        }
        this.tickEvents.push({
          type: 'wave_banner',
          title: this.activeBanner.title,
          subtitle: this.activeBanner.subtitle,
        });
        continue;
      }

      // Stage 10 Earth Mage fortified quake channel (Earth Bastion: drops quake rings -> massive 16-way stone burst unless shield is shattered!)
      if (e.isBoss && e.type === 'boss_earth_mage' && e.channelTimer > 0) {
        e.channelTimer = Math.max(0, e.channelTimer - SIM_DT);
        e.vx = 0;
        e.vy = 0;
        e.animPhase += SIM_DT * 6;
        if (alivePlayers.length > 0 && e.channelTimer > 0.55) {
          this.bossChannelHarassTimer -= SIM_DT;
          if (this.bossChannelHarassTimer <= 0) {
            this.bossChannelHarassTimer = 1.28;
            const pad = stage.wallThickness + 34;
            for (let r = 0; r < 3; r++) {
              const pT = alivePlayers[r % alivePlayers.length];
              const oa = this.rng.range(0, Math.PI * 2);
              const od = r === 0 ? 10 : 56;
              this.hazardZones.push({
                id: this.nextEntityId++,
                x: Math.max(pad, Math.min(stage.width - pad, pT.x + pT.vx * 0.28 + Math.cos(oa) * od)),
                y: Math.max(pad, Math.min(stage.height - pad, pT.y + pT.vy * 0.28 + Math.sin(oa) * od)),
                radius: 44,
                damage: e.bossPhase >= 3 ? 22 : 19,
                delay: 0.76 + r * 0.14,
                maxDelay: 0.76 + r * 0.14,
              });
            }
          }
        }
        if (e.channelTimer <= 0) {
          e.channelMax = 0;
          e.bossAttackKind = 'none';
          const count = e.bossPhase >= 3 ? 18 : 16;
          this.fireBossNovaVolley(e.x, e.y, 0.2, count, 'earth', 156, e.bossPhase >= 3 ? 22 : 19);
          this.bossSecondVolleyTimer = 0.30;
          this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang: 0.2, kind: 'earth_nova' };
          e.attackCooldown = e.bossPhase >= 3 ? 0.95 : 1.18;
        }
        continue;
      }

      // Stage 8 Frost Wyrm Active Crystal Channeling:
      // - Break 1/2 Frost Core -> cracks shield (55%->25%), weakens cataclysm (10-way + 4 blasts + 1 guard) + 0.85s stagger opening!
      // - Break 2/2 Frost Cores -> full interrupt (zero cataclysm!) + thaw vent + 1.6s guard-break stun (+35% dmg)!
      // - Break 0/2 Frost Cores -> full Frost Cataclysm (14-way frost nova + 7 blasts + 2 extra guards)!
      if (e.isBoss && e.channelTimer > 0) {
        e.channelTimer = Math.max(0, e.channelTimer - SIM_DT);
        e.vx = 0;
        e.vy = 0;
        e.animPhase += SIM_DT * 6;
        // Light periodic ice-ring harass during channel so the Wyrm stays active while players shatter Frost Cores
        if (e.type === 'boss_frost_wyrm' && alivePlayers.length > 0 && e.channelTimer > 0.9) {
          this.bossChannelHarassTimer -= SIM_DT;
          if (this.bossChannelHarassTimer <= 0) {
            this.bossChannelHarassTimer = 2.3;
            const pad = stage.wallThickness + 34;
            for (let r = 0; r < 2; r++) {
              const pT = alivePlayers[r % alivePlayers.length];
              const offsetAng = this.rng.range(0, Math.PI * 2);
              const offsetDist = r === 0 ? 12 : 46;
              const hx = Math.max(
                pad,
                Math.min(stage.width - pad, pT.x + pT.vx * 0.24 + Math.cos(offsetAng) * offsetDist),
              );
              const hy = Math.max(
                pad,
                Math.min(stage.height - pad, pT.y + pT.vy * 0.24 + Math.sin(offsetAng) * offsetDist),
              );
              this.hazardZones.push({
                id: this.nextEntityId++,
                x: hx,
                y: hy,
                radius: 42,
                damage: 18,
                delay: 0.68 + r * 0.16,
                maxDelay: 0.68 + r * 0.16,
              });
            }
          }
        }
        const coresLeft = this.enemies.filter((x) => x.type === 'frost_core' && x.hp > 0).length;
        if (coresLeft === 0) {
          e.channelTimer = 0;
          e.channelMax = 0;
          e.bossAttackKind = 'none';
          e.stunTimer = 1.6;
          e.attackCooldown = e.bossPhase >= 3 ? 0.85 : 1.25;
          this.bossChannelCoresBroken = 0;
          this.frozenWaterZoneId = null;
          this.frozenWaterZoneTimer = 0;
          this.tickEvents.push({ type: 'boss_stun', x: e.x, y: e.y });
          if (this.bossStunRewardCooldown <= 0) {
            this.bossStunRewardCooldown = 22;
            this.pickups.push({
              id: this.nextEntityId++,
              kind: 'herb',
              x: Math.max(stage.wallThickness + 24, Math.min(stage.width - stage.wallThickness - 24, e.x)),
              y: Math.max(stage.wallThickness + 24, Math.min(stage.height - stage.wallThickness - 24, e.y + 18)),
              value: 22,
              magnetTargetId: null,
            });
          }
          this.activeBanner = {
            title: '★ 雙冰核全碎！古龍斷招並破防 1.6 秒！',
            subtitle: '大招完全中斷且活水解凍 — 把握破防反擊（+35% 傷）！',
            ttl: 2.1,
          };
        } else if (e.channelTimer <= 0) {
          const partialBreak = this.bossChannelCoresBroken >= 1;
          this.bossChannelCoresBroken = 0;
          e.channelMax = 0;
          e.bossAttackKind = 'none';
          e.attackCooldown = e.bossPhase >= 3 ? 0.9 : 1.3;
          // Consume remaining frost cores cleanly (burst FX without falsely showing player "冰核擊碎!" text)
          for (const other of this.enemies) {
            if (other.type === 'frost_core' && other.hp > 0) {
              other.hp = 0;
              this.tickEvents.push({
                type: 'shatter',
                x: other.x,
                y: other.y,
                radius: 28,
              });
            }
          }
          if (partialBreak) {
            // Partial 1/2 break: reduced (still threatening!) cataclysm + brief 0.85s stagger opening!
            e.stunTimer = 0.85;
            if (this.frozenWaterZoneId) {
              this.frozenWaterZoneTimer = Math.min(this.frozenWaterZoneTimer, 2.5);
            }
            this.tickEvents.push({ type: 'boss_stun', x: e.x, y: e.y });
            if (this.bossStunRewardCooldown <= 0) {
              this.bossStunRewardCooldown = 22;
              this.pickups.push({
                id: this.nextEntityId++,
                kind: 'herb',
                x: Math.max(stage.wallThickness + 24, Math.min(stage.width - stage.wallThickness - 24, e.x)),
                y: Math.max(stage.wallThickness + 24, Math.min(stage.height - stage.wallThickness - 24, e.y + 18)),
                value: 22,
                magnetTargetId: null,
              });
            }
            this.fireBossNovaVolley(e.x, e.y, 0.25, 12, 'frost', 138, 22);
            this.spawnEnemy(stage, 'canyon_hawk');
            const pad = stage.wallThickness + 34;
            for (let h = 0; h < 5; h++) {
              const pTarget = alivePlayers.length > 0 ? alivePlayers[h % alivePlayers.length] : null;
              const ang = (h / 5) * Math.PI * 2 + 0.45;
              const leadX = pTarget ? pTarget.x + pTarget.vx * 0.28 : e.x;
              const leadY = pTarget ? pTarget.y + pTarget.vy * 0.28 : e.y;
              const distR = h === 0 ? 10 : 56;
              const bx = leadX + Math.cos(ang) * distR;
              const by = leadY + Math.sin(ang) * distR;
              this.hazardZones.push({
                id: this.nextEntityId++,
                x: Math.max(pad, Math.min(stage.width - pad, bx)),
                y: Math.max(pad, Math.min(stage.height - pad, by)),
                radius: 45,
                damage: 24,
                delay: 0.56 + h * 0.10,
                maxDelay: 0.56 + h * 0.10,
              });
            }
            this.activeBanner = {
              title: '✦ 單核反噬！大招削弱、古龍失衡破防 0.85 秒！',
              subtitle: '閃避殘餘極寒冰爆並抓準短暫破綻輸出！',
              ttl: 2.1,
            };
          } else {
            // 0/2 cores broken: devastating double-weave Frost Cataclysm cutting off escape lanes!
            if (this.frozenWaterZoneId) {
              this.frozenWaterZoneTimer = Math.max(this.frozenWaterZoneTimer, 6.0);
            }
            this.fireBossNovaVolley(e.x, e.y, 0.22, 16, 'frost', 152, 26);
            this.bossSecondVolleyTimer = 0.32;
            this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang: 0.22, kind: 'frost_nova' };
            this.spawnEnemy(stage, 'canyon_hawk');
            this.spawnEnemy(stage, 'dash_wolf');
            const pad = stage.wallThickness + 34;
            for (let h = 0; h < 9; h++) {
              const pTarget = alivePlayers.length > 0 ? alivePlayers[h % alivePlayers.length] : null;
              const ang = (h / 8) * Math.PI * 2 + 0.35;
              const leadX = pTarget ? pTarget.x + pTarget.vx * (0.22 + (h % 3) * 0.12) : e.x;
              const leadY = pTarget ? pTarget.y + pTarget.vy * (0.22 + (h % 3) * 0.12) : e.y;
              const ringR = h === 0 ? 0 : h <= 4 ? 54 : 104;
              const bx = leadX + Math.cos(ang) * ringR;
              const by = leadY + Math.sin(ang) * ringR;
              this.hazardZones.push({
                id: this.nextEntityId++,
                x: Math.max(pad, Math.min(stage.width - pad, bx)),
                y: Math.max(pad, Math.min(stage.height - pad, by)),
                radius: 50,
                damage: 30,
                delay: 0.50 + h * 0.08,
                maxDelay: 0.50 + h * 0.08,
              });
            }
            // Drop 3 chilling frost zones around player escape lanes so jogging straight out is punished!
            const pEsc = alivePlayers[0];
            if (pEsc) {
              for (let f = 0; f < 3 && this.acidPools.length < 20; f++) {
                const fa = (f / 3) * Math.PI * 2 + 0.6;
                this.acidPools.push({
                  id: this.nextEntityId++,
                  x: Math.max(pad, Math.min(stage.width - pad, pEsc.x + Math.cos(fa) * 74)),
                  y: Math.max(pad, Math.min(stage.height - pad, pEsc.y + Math.sin(fa) * 74)),
                  radius: 36,
                  damagePerTick: 10,
                  tickTimer: 0.2,
                  ttl: 4.5,
                  maxTtl: 4.5,
                  variant: 'frost',
                });
              }
            }
            this.activeBanner = {
              title: '❄ 極寒大招爆發！雙層極寒彈幕與連環冰爆！',
              subtitle: '未能擊碎冰核 — 全力閃避雙重星環與封位冰霜帶！',
              ttl: 2.3,
            };
          }
        }
        continue;
      }

      e.animPhase += SIM_DT * (e.type === 'mana_bird' || e.type === 'dash_wolf' ? 8 : 5);

      // Pick closest living player
      let target: PlayerState | null = null;
      let bestDist = Infinity;
      for (const p of alivePlayers) {
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < bestDist) {
          bestDist = d;
          target = p;
        }
      }

      if (e.dashTimer > 0) {
        // Active wolf/hawk lunge, Stage 4 Boss wall-breaking charge, OR Stage 8 Frost Wyrm gliding swoop!
        e.dashTimer = Math.max(0, e.dashTimer - SIM_DT);
        e.vx = e.dashVx;
        e.vy = e.dashVy;
        e.x += e.vx * SIM_DT;
        e.y += e.vy * SIM_DT;

        if (e.isBoss && e.type === 'boss_frost_wyrm') {
          // Agile Frost Wyrm swoops over pillars, leaves a chilling frost-trail behind, and stops cleanly at perimeter!
          this.bossDiveTrailTimer -= SIM_DT;
          if (this.bossDiveTrailTimer <= 0 && this.acidPools.length < 18) {
            this.bossDiveTrailTimer = 0.13;
            const pad = stage.wallThickness + 24;
            this.acidPools.push({
              id: this.nextEntityId++,
              x: Math.max(pad, Math.min(stage.width - pad, e.x)),
              y: Math.max(pad, Math.min(stage.height - pad, e.y)),
              radius: 34,
              damagePerTick: e.bossPhase >= 3 ? 11 : 9,
              tickTimer: 0.2,
              ttl: 4.2,
              maxTtl: 4.2,
              variant: 'frost',
            });
          }
          const hitOuter = this.resolveActorCollisions(e, e.radius, stage, true, true);
          if (hitOuter) {
            e.dashTimer = 0;
            e.bossAttackKind = 'none';
          }
          for (const p of alivePlayers) {
            if (p.invulnTicks > 0) continue;
            if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + 8) {
              this.hurtPlayer(p, e.contactDamage + 8);
            }
          }
          continue;
        }

        if (e.isBoss) {
          const hitWall = this.resolveActorCollisions(e, e.radius, stage, false, false);
          if (hitWall) {
            // Skillful counterplay: Boss slammed into a stone wall -> Stun + Armor Shatter (+ small healing herb, NO free flood/rush buffs!)
            e.dashTimer = 0;
            e.bossAttackKind = 'none';
            e.stunTimer = 1.8;
            e.attackCooldown = e.bossPhase >= 3 ? 1.15 : e.bossPhase === 2 ? 1.3 : 1.75;
            this.tickEvents.push({ type: 'boss_stun', x: e.x, y: e.y });
            this.activeBanner = {
              title: '★ 巨獸撞牆碎甲！暈眩 1.8 秒！',
              subtitle: '水壓護膜破碎！把握短暫破防窗口輸出 +45% 傷害！',
              ttl: 2.1,
            };
            if (this.bossStunRewardCooldown <= 0) {
              this.bossStunRewardCooldown = 26;
              this.pickups.push({
                id: this.nextEntityId++,
                kind: 'herb',
                x: Math.max(stage.wallThickness + 24, Math.min(stage.width - stage.wallThickness - 24, e.x)),
                y: Math.max(stage.wallThickness + 24, Math.min(stage.height - stage.wallThickness - 24, e.y + 18)),
                value: 20,
                magnetTargetId: null,
              });
            }
          }
          // Skip default collision at bottom of loop since Boss already resolved above
          for (const p of alivePlayers) {
            if (p.invulnTicks > 0) continue;
            if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + 7) {
              this.hurtPlayer(p, e.contactDamage + 4);
            }
          }
          continue;
        }
      } else if (e.telegraphTimer > 0) {
        // Pausing during clear red/spectral telegraph before executing attack
        e.telegraphTimer = Math.max(0, e.telegraphTimer - SIM_DT);
        e.vx = 0;
        e.vy = 0;
        if (e.telegraphTimer <= 0) {
          const ang = Math.atan2(e.telegraphTargetY - e.y, e.telegraphTargetX - e.x);
          if (e.isBoss) {
            if (e.bossAttackKind === 'fan_barrage') {
              this.fireBossFanVolley(e.x, e.y, ang, e.bossPhase >= 3 ? 6 : 5, 0.20);
              if (e.bossPhase >= 2) {
                this.bossSecondVolleyTimer = 0.36;
                this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang: ang + 0.11, kind: 'fan' };
              }
            } else if (e.bossAttackKind === 'frost_dive') {
              const diveSpd = e.bossPhase >= 3 ? 425 : e.bossPhase === 2 ? 355 : 320;
              e.dashTimer = 0.60;
              e.dashVx = Math.cos(ang) * diveSpd;
              e.dashVy = Math.sin(ang) * diveSpd;
              e.facing = e.dashVx >= 0 ? 1 : -1;
              this.bossDiveTrailTimer = 0;
            } else if (e.bossAttackKind === 'frost_breath') {
              const frostDmg = e.bossPhase >= 3 ? 28 : e.bossPhase === 2 ? 23 : 20;
              const shardCnt = e.bossPhase >= 3 ? 9 : e.bossPhase === 2 ? 8 : 7;
              const breathSpd = e.bossPhase >= 3 ? 172 : 160;
              this.fireBossFanVolley(e.x, e.y, ang, shardCnt, 0.15, 'frost', breathSpd, frostDmg);
              if (e.bossPhase >= 2) {
                this.bossSecondVolleyTimer = e.bossPhase >= 3 ? 0.24 : 0.28;
                this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang: ang + 0.08, kind: 'frost_fan' };
              }
            } else if (e.bossAttackKind === 'nova_barrage') {
              if (e.type === 'boss_frost_wyrm') {
                this.fireBossNovaVolley(e.x, e.y, ang, 16, 'frost', 148, 24);
                this.bossSecondVolleyTimer = 0.30;
                this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang, kind: 'frost_nova' };
              } else {
                this.fireBossNovaVolley(e.x, e.y, ang, 10, 'wisp');
                this.bossSecondVolleyTimer = 0.42;
                this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang, kind: 'nova' };
              }
            } else if (e.bossAttackKind === 'ice_barrage') {
              const pad = stage.wallThickness + 30;
              const ringCount = e.bossPhase >= 3 ? 8 : e.bossPhase === 2 ? 6 : 5;
              const ringDmg = e.bossPhase >= 3 ? 30 : e.bossPhase === 2 ? 26 : 24;
              for (let r = 0; r < ringCount; r++) {
                const leadX = target ? target.x + target.vx * (0.28 * r) : e.telegraphTargetX;
                const leadY = target ? target.y + target.vy * (0.28 * r) : e.telegraphTargetY;
                const hx = Math.max(pad, Math.min(stage.width - pad, leadX + this.rng.range(-18, 18)));
                const hy = Math.max(pad, Math.min(stage.height - pad, leadY + this.rng.range(-18, 18)));
                const baseDelay = e.bossPhase >= 3 ? 0.50 : 0.56;
                this.hazardZones.push({
                  id: this.nextEntityId++,
                  x: hx,
                  y: hy,
                  radius: e.bossPhase >= 3 ? 48 : 46,
                  damage: ringDmg,
                  delay: baseDelay + r * 0.14,
                  maxDelay: baseDelay + r * 0.14,
                });
              }
            } else if (e.bossAttackKind === 'crystal_channel') {
              this.bossChannelCoresBroken = 0;
              this.spawnFrostCores(stage, e.x, e.y);
              // Summon 2 agile 0-XP guard mobs to pressure players while shattering Frost Cores!
              this.spawnEnemy(stage, 'canyon_hawk');
              this.spawnEnemy(stage, 'dash_wolf');
              const chanDur = e.bossPhase >= 3 ? 6.4 : 7.2;
              e.channelTimer = chanDur;
              e.channelMax = chanDur;
              this.bossChannelHarassTimer = 2.0;
              if (stage.waterZones.length > 0) {
                const ventIdx = Math.floor(e.bossPatternIdx / 3) % stage.waterZones.length;
                this.frozenWaterZoneId = stage.waterZones[ventIdx].id;
                this.frozenWaterZoneTimer = chanDur + 2.5;
              }
              this.activeBanner = {
                title: '❄ 霜鎧古龍蓄力詠唱！一處地熱泉已被凍封！',
                subtitle: '快擊碎 2 顆魔力冰核斷招（同時召喚護衛魔物干擾）！',
                ttl: 2.4,
              };
              this.tickEvents.push({
                type: 'wave_banner',
                title: this.activeBanner.title,
                subtitle: this.activeBanner.subtitle,
              });
            } else if (e.bossAttackKind === 'slam_ring') {
              const pad = stage.wallThickness + 28;
              const ringCount = e.bossPhase >= 3 ? 5 : e.bossPhase === 2 ? 4 : 3;
              for (let r = 0; r < ringCount; r++) {
                const leadX = target ? target.x + target.vx * (0.28 * r) : e.telegraphTargetX;
                const leadY = target ? target.y + target.vy * (0.28 * r) : e.telegraphTargetY;
                const hx = Math.max(pad, Math.min(stage.width - pad, leadX + this.rng.range(-18, 18)));
                const hy = Math.max(pad, Math.min(stage.height - pad, leadY + this.rng.range(-18, 18)));
                this.hazardZones.push({
                  id: this.nextEntityId++,
                  x: hx,
                  y: hy,
                  radius: 42,
                  damage: 14,
                  delay: 0.76 + r * 0.22,
                  maxDelay: 0.76 + r * 0.22,
                });
              }
            } else if (e.bossAttackKind === 'stone_volley') {
              const stoneDmg = e.bossPhase >= 3 ? 22 : e.bossPhase === 2 ? 20 : 18;
              const shardCnt = e.bossPhase >= 3 ? 9 : e.bossPhase === 2 ? 8 : 7;
              const stoneSpd = e.bossPhase >= 3 ? 192 : e.bossPhase === 2 ? 182 : 172;
              this.fireBossFanVolley(e.x, e.y, ang, shardCnt, 0.15, 'earth', stoneSpd, stoneDmg);
              // Formidable staggered twin-wave stone salvo even in Phase 1!
              this.bossSecondVolleyTimer = 0.28;
              this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang: ang + 0.08, kind: 'earth_fan' };
            } else if (e.bossAttackKind === 'boulder_ring') {
              const count = e.bossPhase >= 3 ? 18 : e.bossPhase === 2 ? 16 : 14;
              const spd = e.bossPhase >= 3 ? 162 : e.bossPhase === 2 ? 154 : 148;
              this.fireBossNovaVolley(e.x, e.y, ang, count, 'earth', spd, e.bossPhase >= 3 ? 21 : 19);
              this.bossSecondVolleyTimer = 0.32;
              this.bossSecondVolleyOrigin = { x: e.x, y: e.y, ang, kind: 'earth_nova' };
            } else if (e.bossAttackKind === 'earth_bastion') {
              // Post-rainstorm: no repeating shield refills — shields only reform at scripted HP milestones (62%, 32%)
              if (!this.barrierBroken) {
                const coopMult = this.players.size > 1 ? 1.7 : 1.0;
                e.shieldMax = Math.round(2800 * coopMult);
                e.shield = e.shieldMax;
              }
              if (target) {
                this.spawnEarthWalls(stage, target, e.bossPhase >= 2 ? 2 : 1);
              }
              const dur = e.bossPhase >= 3 ? 3.4 : 3.8;
              e.channelTimer = dur;
              e.channelMax = dur;
              this.bossChannelHarassTimer = 0.22;
            } else if (e.bossAttackKind === 'charge') {
              const chargeSpd = e.bossPhase >= 3 ? 286 : e.bossPhase === 2 ? 268 : 242;
              e.dashTimer = 0.70;
              e.dashVx = Math.cos(ang) * chargeSpd;
              e.dashVy = Math.sin(ang) * chargeSpd;
              e.facing = e.dashVx >= 0 ? 1 : -1;
            }
            if (e.channelTimer <= 0) {
              e.bossAttackKind = 'none';
            }
          } else if (e.type === 'dash_wolf' || e.type === 'canyon_hawk') {
            const dashSpd = e.type === 'canyon_hawk' ? 246 : 188;
            e.dashTimer = e.type === 'canyon_hawk' ? 0.48 : 0.42;
            e.dashVx = Math.cos(ang) * dashSpd;
            e.dashVy = Math.sin(ang) * dashSpd;
            e.facing = e.dashVx >= 0 ? 1 : -1;
          } else if (e.type === 'swamp_toad') {
            // Spits a persistent bubbling toxic acid pool to deny standing still / water camping!
            if (this.acidPools.length < 14) {
              const pad = stage.wallThickness + 28;
              const px = Math.max(pad, Math.min(stage.width - pad, e.telegraphTargetX));
              const py = Math.max(pad, Math.min(stage.height - pad, e.telegraphTargetY));
              const acidDmg = stage.index >= 6 ? 11 : 9;
              this.acidPools.push({
                id: this.nextEntityId++,
                x: px,
                y: py,
                radius: 38,
                damagePerTick: acidDmg,
                tickTimer: 0.22,
                ttl: 5.5,
                maxTtl: 5.5,
              });
            }
          } else if (e.type === 'phantom_eye') {
            // Fires a slow gently-homing violet-gold arcane orb (shed it behind fortress stone pillars!)
            const orbSpeed = 88;
            const dmgScale = stage.index <= 4 ? 1.0 : stage.index === 5 ? 1.25 : stage.index === 6 ? 1.4 : 1.55;
            this.enemyProjectiles.push({
              id: this.nextEntityId++,
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * orbSpeed,
              vy: Math.sin(ang) * orbSpeed,
              radius: 5,
              damage: Math.round(10 * dmgScale),
              ttl: 3.6,
              variant: 'homing',
              homingTurnRate: 1.45,
            });
          } else if (e.type === 'aqueduct_wisp') {
            const orbSpeed = 104;
            this.enemyProjectiles.push({
              id: this.nextEntityId++,
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * orbSpeed,
              vy: Math.sin(ang) * orbSpeed,
              radius: 4.5,
              damage: 10,
              ttl: 3.0,
              variant: 'wisp',
            });
          } else {
            // Elite Golem crimson rune orb (scales damage cleanly in out-of-school stages!)
            const orbSpeed = 110;
            const dmgScale = stage.index <= 4 ? 1.0 : stage.index === 5 ? 1.25 : stage.index === 6 ? 1.4 : 1.55;
            this.enemyProjectiles.push({
              id: this.nextEntityId++,
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * orbSpeed,
              vy: Math.sin(ang) * orbSpeed,
              radius: 5,
              damage: Math.round(12 * dmgScale),
              ttl: 3.2,
              variant: 'crimson',
            });
          }
        }
      } else if (target) {
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.max(0.001, Math.hypot(dx, dy));
        const speedMult = e.slowTimer > 0 ? 0.62 : 1.0;

        if (e.type === 'aqueduct_wisp' || e.type === 'phantom_eye') {
          // Ethereal spirits & levitating Phantom Eyes zone at medium distance!
          const farDist = e.type === 'phantom_eye' ? 175 : 155;
          const nearDist = e.type === 'phantom_eye' ? 108 : 92;
          if (dist > farDist) {
            e.vx = (dx / dist) * e.speed * speedMult;
            e.vy = (dy / dist) * e.speed * speedMult;
          } else if (dist < nearDist) {
            e.vx = -(dx / dist) * e.speed * 0.65 * speedMult;
            e.vy = -(dy / dist) * e.speed * 0.65 * speedMult;
          } else {
            e.vx = 0;
            e.vy = 0;
          }
          e.x += e.vx * SIM_DT;
          e.y += e.vy * SIM_DT;
          e.facing = dx >= 0 ? 1 : -1;

          e.attackCooldown -= SIM_DT;
          const fireRange = e.type === 'phantom_eye' ? 255 : 235;
          if (e.attackCooldown <= 0 && dist <= fireRange) {
            e.attackCooldown = e.type === 'phantom_eye' ? 3.4 : 3.2;
            const tele = e.type === 'phantom_eye' ? 0.55 : 0.6;
            e.telegraphTimer = tele;
            e.telegraphMax = tele;
            e.telegraphTargetX = target.x;
            e.telegraphTargetY = target.y;
          }
        } else {
          // Winged Frost Wyrm flies directly over ice pillars; ground enemies use Flow Field (with corner-slide escape for large Boss!)
          let moveDir =
            e.type === 'mana_bird' || e.type === 'canyon_hawk' || e.type === 'boss_frost_wyrm'
              ? { dx: dx / dist, dy: dy / dist }
              : this.flowField.sampleDirection(e.x, e.y, target.x, target.y);

          if (e.isBoss && e.type !== 'boss_frost_wyrm' && this.bossSlideTimer > 0) {
            this.bossSlideTimer = Math.max(0, this.bossSlideTimer - SIM_DT);
            moveDir = { dx: this.bossSlideDirX, dy: this.bossSlideDirY };
          }

          const phaseSpeedBoost =
            e.type === 'boss_frost_wyrm'
              ? e.bossPhase >= 3
                ? 1.34
                : e.bossPhase === 2
                  ? 1.18
                  : 1.0
              : e.isBoss && e.bossPhase >= 3
                ? 1.26
                : e.isBoss && e.bossPhase === 2
                  ? 1.15
                  : 1.0;
          const preMoveX = e.x;
          const preMoveY = e.y;
          e.vx = moveDir.dx * e.speed * speedMult * phaseSpeedBoost;
          e.vy = moveDir.dy * e.speed * speedMult * phaseSpeedBoost;
          e.x += e.vx * SIM_DT;
          e.y += e.vy * SIM_DT;
          if (Math.abs(e.vx) > 1) {
            e.facing = e.vx >= 0 ? 1 : -1;
          }

          // Track wall-corner blocking on large ground Boss so it slides cleanly around L-corners instead of stalling
          if (e.isBoss && e.type !== 'boss_frost_wyrm') {
            const expectedStep = Math.hypot(e.vx * SIM_DT, e.vy * SIM_DT);
            this.resolveActorCollisions(e, e.radius, stage, false, false);
            const actualStep = Math.hypot(e.x - preMoveX, e.y - preMoveY);
            if (expectedStep > 0.35 && actualStep < expectedStep * 0.35) {
              this.bossStuckTimer += SIM_DT;
              if (this.bossStuckTimer >= 0.35) {
                this.bossStuckTimer = 0;
                // Choose the open perpendicular tangent around the corner
                const txA = -moveDir.dy;
                const tyA = moveDir.dx;
                const txB = moveDir.dy;
                const tyB = -moveDir.dx;
                const probeDist = e.radius + 20;
                const blockedA = isLineBlockedByWall(e.x, e.y, e.x + txA * probeDist, e.y + tyA * probeDist, stage, this.dynamicWalls);
                const blockedB = isLineBlockedByWall(e.x, e.y, e.x + txB * probeDist, e.y + tyB * probeDist, stage, this.dynamicWalls);
                let pickA = true;
                if (blockedA !== blockedB) {
                  pickA = !blockedA;
                } else {
                  const dotA = txA * dx + tyA * dy;
                  const dotB = txB * dx + tyB * dy;
                  pickA = dotA >= dotB;
                }
                this.bossSlideDirX = pickA ? txA : txB;
                this.bossSlideDirY = pickA ? tyA : tyB;
                this.bossSlideTimer = 0.65;
              }
            } else {
              this.bossStuckTimer = Math.max(0, this.bossStuckTimer - SIM_DT * 2);
            }
          }

          if (e.isBoss) {
            e.attackCooldown -= SIM_DT;
            if (e.attackCooldown <= 0 && dist <= 460) {
              if (e.type === 'boss_frost_wyrm') {
                const patterns: Array<'frost_dive' | 'frost_breath' | 'ice_barrage' | 'crystal_channel' | 'nova_barrage'> =
                  e.bossPhase >= 3
                    ? ['frost_dive', 'nova_barrage', 'ice_barrage', 'frost_breath', 'frost_dive', 'crystal_channel']
                    : e.bossPhase === 2
                      ? ['frost_dive', 'frost_breath', 'ice_barrage', 'frost_dive', 'crystal_channel']
                      : ['frost_dive', 'frost_breath', 'ice_barrage', 'frost_breath', 'crystal_channel'];
                let pick = patterns[e.bossPatternIdx % patterns.length];
                e.bossPatternIdx += 1;
                if (pick === 'crystal_channel' && this.enemies.some((x) => x.type === 'frost_core' && x.hp > 0)) {
                  pick = 'frost_dive';
                }
                e.attackCooldown = e.bossPhase >= 3 ? 0.78 : e.bossPhase === 2 ? 1.10 : 1.45;

                if (pick === 'ice_barrage') {
                  // Cast ice_barrage ON THE MOVE (no awkward brake-stop!) with clear readable ring delays
                  e.bossAttackKind = 'none';
                  const pad = stage.wallThickness + 30;
                  const ringCount = e.bossPhase >= 3 ? 6 : e.bossPhase === 2 ? 5 : 4;
                  const ringDmg = e.bossPhase >= 3 ? 28 : e.bossPhase === 2 ? 24 : 22;
                  const baseDelay = e.bossPhase >= 3 ? 0.56 : 0.64;
                  for (let r = 0; r < ringCount; r++) {
                    const leadX = target.x + target.vx * (0.26 * r);
                    const leadY = target.y + target.vy * (0.26 * r);
                    const hx = Math.max(pad, Math.min(stage.width - pad, leadX + this.rng.range(-18, 18)));
                    const hy = Math.max(pad, Math.min(stage.height - pad, leadY + this.rng.range(-18, 18)));
                    this.hazardZones.push({
                      id: this.nextEntityId++,
                      x: hx,
                      y: hy,
                      radius: e.bossPhase >= 3 ? 46 : 44,
                      damage: ringDmg,
                      delay: baseDelay + r * 0.14,
                      maxDelay: baseDelay + r * 0.14,
                    });
                  }
                } else {
                  e.bossAttackKind = pick;
                  const telegraphDur =
                    pick === 'crystal_channel'
                      ? 0.42
                      : pick === 'nova_barrage'
                        ? 0.46
                        : pick === 'frost_dive'
                          ? e.bossPhase >= 3
                            ? 0.42
                            : 0.52
                          : e.bossPhase >= 3
                            ? 0.40
                            : 0.52;
                  e.telegraphTimer = telegraphDur;
                  e.telegraphMax = telegraphDur;
                  e.telegraphTargetX = target.x;
                  e.telegraphTargetY = target.y;
                }
              } else if (e.type === 'boss_earth_mage') {
                // Pre-60s dry standoff includes repeating earth_bastion shield refills;
                // Post-60s rainstorm removes repeating shield refills — only scripted milestone shields (60s, 62% HP, 32% HP)!
                const patterns: Array<'stone_volley' | 'earth_spikes' | 'raise_walls' | 'boulder_ring' | 'earth_bastion'> =
                  this.barrierBroken
                    ? e.bossPhase >= 3
                      ? ['earth_spikes', 'stone_volley', 'raise_walls', 'boulder_ring', 'earth_spikes']
                      : ['stone_volley', 'earth_spikes', 'raise_walls', 'boulder_ring', 'earth_spikes']
                    : ['stone_volley', 'earth_spikes', 'raise_walls', 'boulder_ring', 'earth_spikes', 'earth_bastion'];
                let pick = patterns[e.bossPatternIdx % patterns.length];
                e.bossPatternIdx += 1;
                // Anti-wall-cheese: if player hides behind a gorge pillar or rising wall, swap stone_volley -> over-wall earth_spikes!
                if (
                  pick === 'stone_volley' &&
                  isLineBlockedByWall(e.x, e.y, target.x, target.y, stage, this.dynamicWalls)
                ) {
                  pick = 'earth_spikes';
                }
                e.attackCooldown = e.bossPhase >= 3 ? 0.95 : e.bossPhase === 2 ? 1.15 : 1.40;
                if (pick === 'earth_spikes') {
                  // Phase 1: relentless pursuing earth_spikes; Phase 2/3 (in rain!): frantic X-cross canyon rift collapse!
                  e.bossAttackKind = 'none';
                  const pad = stage.wallThickness + 30;
                  const ringDmg = e.bossPhase >= 3 ? 22 : e.bossPhase === 2 ? 21 : 19;
                  if (this.barrierBroken) {
                    // Frantic X-cross seismic fissures tearing diagonally across the flooded gorge around the player!
                    const cx = target.x + target.vx * 0.25;
                    const cy = target.y + target.vy * 0.25;
                    const arms = e.bossPhase >= 3 ? 2 : 1;
                    const baseDelay = e.bossPhase >= 3 ? 0.72 : 0.76;
                    this.hazardZones.push({
                      id: this.nextEntityId++,
                      x: Math.max(pad, Math.min(stage.width - pad, cx)),
                      y: Math.max(pad, Math.min(stage.height - pad, cy)),
                      radius: 44,
                      damage: ringDmg,
                      delay: baseDelay,
                      maxDelay: baseDelay,
                    });
                    for (let step = 1; step <= arms; step++) {
                      const d = step * 72;
                      const dirs = [
                        [1, 1],
                        [-1, 1],
                        [1, -1],
                        [-1, -1],
                      ];
                      for (const [dxD, dyD] of dirs) {
                        this.hazardZones.push({
                          id: this.nextEntityId++,
                          x: Math.max(pad, Math.min(stage.width - pad, cx + dxD * d)),
                          y: Math.max(pad, Math.min(stage.height - pad, cy + dyD * d)),
                          radius: 42,
                          damage: ringDmg,
                          delay: baseDelay + step * 0.14,
                          maxDelay: baseDelay + step * 0.14,
                        });
                      }
                    }
                  } else {
                    const ringCount = 5;
                    const baseDelay = 0.76;
                    for (let r = 0; r < ringCount; r++) {
                      const leadX = target.x + target.vx * (0.24 * r);
                      const leadY = target.y + target.vy * (0.24 * r);
                      this.hazardZones.push({
                        id: this.nextEntityId++,
                        x: Math.max(pad, Math.min(stage.width - pad, leadX + this.rng.range(-16, 16))),
                        y: Math.max(pad, Math.min(stage.height - pad, leadY + this.rng.range(-16, 16))),
                        radius: 42,
                        damage: ringDmg,
                        delay: baseDelay + r * 0.14,
                        maxDelay: baseDelay + r * 0.14,
                      });
                    }
                  }
                } else if (pick === 'raise_walls') {
                  // Raise temporary ochre rock walls ON THE MOVE (reshapes arena & blocks projectiles!)
                  e.bossAttackKind = 'none';
                  this.spawnEarthWalls(stage, target, e.bossPhase >= 2 ? 3 : 2);
                } else {
                  e.bossAttackKind = pick;
                  const telegraphDur =
                    pick === 'earth_bastion' ? 0.58 : pick === 'boulder_ring' ? 0.64 : 0.62;
                  e.telegraphTimer = telegraphDur;
                  e.telegraphMax = telegraphDur;
                  e.telegraphTargetX = target.x;
                  e.telegraphTargetY = target.y;
                }
              } else if (dist <= 390) {
                const patterns: Array<'fan_barrage' | 'slam_ring' | 'charge' | 'nova_barrage'> =
                  e.bossPhase >= 3
                    ? ['fan_barrage', 'slam_ring', 'charge', 'nova_barrage']
                    : ['fan_barrage', 'slam_ring', 'charge'];
                let pick = patterns[e.bossPatternIdx % patterns.length];
                e.bossPatternIdx += 1;
                // Anti-wall-cheese: if player hides behind a solid stone wall, swap blocked fan_barrage -> over-wall slam_ring!
                if (pick === 'fan_barrage' && isLineBlockedByWall(e.x, e.y, target.x, target.y, stage)) {
                  pick = 'slam_ring';
                }
                e.bossAttackKind = pick;
                e.attackCooldown = e.bossPhase >= 3 ? 1.15 : e.bossPhase === 2 ? 1.35 : 1.85;
                const telegraphDur =
                  pick === 'charge'
                    ? 0.72
                    : pick === 'nova_barrage'
                      ? 0.70
                      : pick === 'slam_ring'
                        ? 0.50
                        : 0.65;
                e.telegraphTimer = telegraphDur;
                e.telegraphMax = telegraphDur;
                e.telegraphTargetX = target.x;
                e.telegraphTargetY = target.y;
              }
            }
          } else if (e.type === 'dash_wolf' || e.type === 'canyon_hawk') {
            e.attackCooldown -= SIM_DT;
            const maxRange = e.type === 'canyon_hawk' ? 315 : 195;
            if (e.attackCooldown <= 0 && dist <= maxRange && dist >= 55) {
              e.attackCooldown = e.type === 'canyon_hawk' ? 2.8 : 3.5;
              const tele = e.type === 'canyon_hawk' ? 0.48 : 0.55;
              e.telegraphTimer = tele;
              e.telegraphMax = tele;
              e.telegraphTargetX = target.x;
              e.telegraphTargetY = target.y;
            }
          } else if (e.type === 'swamp_toad') {
            e.attackCooldown -= SIM_DT;
            if (e.attackCooldown <= 0 && dist <= 235 && dist >= 45) {
              e.attackCooldown = 3.3;
              e.telegraphTimer = 0.52;
              e.telegraphMax = 0.52;
              e.telegraphTargetX = target.x;
              e.telegraphTargetY = target.y;
            }
          } else if (e.isElite) {
            e.attackCooldown -= SIM_DT;
            if (e.attackCooldown <= 0 && dist <= 280 && dist >= 46) {
              e.attackCooldown = 2.7;
              e.telegraphTimer = 0.45;
              e.telegraphMax = 0.45;
              e.telegraphTargetX = target.x;
              e.telegraphTargetY = target.y;
            }
          } else if (stage.index > 1 && e.type === 'mana_bird') {
            e.attackCooldown -= SIM_DT;
            if (e.attackCooldown <= 0 && dist <= 240 && dist >= 54) {
              e.attackCooldown = 4.6;
              const ang = Math.atan2(dy, dx);
              this.enemyProjectiles.push({
                id: this.nextEntityId++,
                x: e.x,
                y: e.y,
                vx: Math.cos(ang) * 96,
                vy: Math.sin(ang) * 96,
                radius: 4,
                damage: 8,
                ttl: 3.0,
                variant: 'crimson',
              });
            }
          }
        }
      }

      // Soft separation between nearby enemies so swarms stay readable
      for (let j = i + 1; j < this.enemies.length; j++) {
        const other = this.enemies[j];
        const dx = other.x - e.x;
        const dy = other.y - e.y;
        const minDist = e.radius + other.radius - 1;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.001 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const push = (minDist - d) * 0.35;
          const nx = dx / d;
          const ny = dy / d;
          if (!e.isBoss) {
            e.x -= nx * push;
            e.y -= ny * push;
          }
          if (!other.isBoss && other.type !== 'frost_core') {
            other.x += nx * push;
            other.y += ny * push;
          }
        }
      }

      // Aqueduct wisps, Phantom Eyes, Canyon Hawks & winged Frost Wyrm glide smoothly over obstacles/pillars
      this.resolveActorCollisions(
        e,
        e.radius,
        stage,
        e.type === 'mana_bird' ||
          e.type === 'canyon_hawk' ||
          e.type === 'phantom_eye' ||
          e.type === 'boss_frost_wyrm',
        e.type === 'aqueduct_wisp' ||
          e.type === 'canyon_hawk' ||
          e.type === 'phantom_eye' ||
          e.type === 'boss_frost_wyrm',
      );

      // Contact damage against alive players
      for (const p of alivePlayers) {
        if (p.invulnTicks > 0) continue;
        if (Math.hypot(p.x - e.x, p.y - e.y) <= e.radius + 7) {
          this.hurtPlayer(p, e.contactDamage);
        }
      }
    }
  }

  private hurtPlayer(player: PlayerState, amount: number): void {
    // Check hexagonal defense barrier first!
    if (player.shieldActive) {
      const slot = player.skills.find((s) => s.id === 'defense_barrier');
      const lv = SKILLS.defense_barrier.levels[(slot?.level ?? 1) - 1];
      player.shieldActive = false;
      player.shieldCooldown = lv.cooldown * this.getPlayerCooldownMult(player, 'arcane');
      player.invulnTicks = 24;

      // Shockwave pushback + damage
      const radius = lv.radius * this.getPlayerAreaMult(player, 'arcane');
      const dmg = Math.round(lv.damage * this.getPlayerPowerMult(player));
      for (const enemy of this.enemies) {
        const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
        if (d <= radius) {
          if (enemy.type !== 'frost_core' && !enemy.isBoss) {
            const ang = Math.atan2(enemy.y - player.y, enemy.x - player.x);
            enemy.x += Math.cos(ang) * (enemy.isElite ? 12 : 28);
            enemy.y += Math.sin(ang) * (enemy.isElite ? 12 : 28);
          }
          this.damageEnemy(enemy, player, dmg, 'arcane', 0);
        }
      }
      this.tickEvents.push({
        type: 'player_hurt',
        playerId: player.id,
        amount: 0,
        blocked: true,
        x: player.x,
        y: player.y,
      });
      return;
    }

    const exhaust = getBossManaExhaustion(this.bossBattleElapsed);
    const scaledAmount = Math.max(1, Math.round(amount * exhaust.damageTakenMult));
    player.hp = Math.max(0, player.hp - scaledAmount);
    player.invulnTicks = 24;
    player.hurtFlashTicks = 8;
    this.tickEvents.push({
      type: 'player_hurt',
      playerId: player.id,
      amount: scaledAmount,
      blocked: false,
      x: player.x,
      y: player.y,
    });

    if (player.hp <= 0) {
      player.downed = true;
      player.reviveProgress = 0;
    }
  }

  private updatePickups(): void {
    const remaining: PickupState[] = [];
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);
    const bossBurstPause = this.bossDefeated && this.bossMagnetDelay > 0;
    const bossVacuum = this.bossDefeated && this.bossMagnetDelay <= 0;
    const sweepVacuum = this.stageClearSweep;

    for (const pk of this.pickups) {
      if (bossBurstPause) {
        remaining.push(pk);
        continue;
      }
      const globalPull = bossVacuum || (sweepVacuum && pk.kind !== 'herb');
      let target: PlayerState | null = null;
      if (pk.magnetTargetId) {
        const existing = this.players.get(pk.magnetTargetId);
        if (existing && !existing.downed) {
          target = existing;
        }
      }

      if (!target) {
        let bestDist = Infinity;
        for (const p of alivePlayers) {
          const d = Math.hypot(p.x - pk.x, p.y - pk.y);
          const range = globalPull ? Infinity : this.getPlayerMagnetRadius(p);
          if (d <= range && d < bestDist) {
            bestDist = d;
            target = p;
          }
        }
        if (target) {
          pk.magnetTargetId = target.id;
        }
      }

      if (target) {
        const dx = target.x - pk.x;
        const dy = target.y - pk.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= (sweepVacuum ? 18 : bossVacuum ? 16 : 11)) {
          this.collectPickup(target, pk);
          continue;
        }
        const pullSpeed = sweepVacuum ? 520 : bossVacuum ? 460 : 240;
        pk.x += (dx / dist) * pullSpeed * SIM_DT;
        pk.y += (dy / dist) * pullSpeed * SIM_DT;
      }

      remaining.push(pk);
    }

    this.pickups = remaining;
  }

  private updateSupplyCrates(stage: StageConfig): void {
    const alivePlayers = [...this.players.values()].filter((p) => !p.downed);

    if (stage.allowTimedSupplyCrates !== false) {
      this.supplySpawnTimer -= SIM_DT;
      if (this.supplySpawnTimer <= 0 && this.supplyCrates.length < 2) {
        this.supplySpawnTimer = 26;
        const pad = stage.wallThickness + 44;
        let sx = stage.width / 2;
        let sy = stage.height / 2;
        for (let attempt = 0; attempt < 16; attempt++) {
          const cx = this.rng.range(pad, stage.width - pad);
          const cy = this.rng.range(pad, stage.height - pad);
          let ok = true;
          for (const obs of stage.obstacles) {
            const minR = (obs.r ?? Math.max(obs.w ?? 30, obs.h ?? 30) * 0.6) + 26;
            if (Math.hypot(cx - obs.x, cy - obs.y) < minR) {
              ok = false;
              break;
            }
          }
          if (ok) {
            for (const p of alivePlayers) {
              if (Math.hypot(cx - p.x, cy - p.y) < 145) {
                ok = false;
                break;
              }
            }
          }
          if (ok) {
            sx = cx;
            sy = cy;
            break;
          }
        }
        this.supplyCrates.push({
          id: this.nextEntityId++,
          x: sx,
          y: sy,
          ttl: 18,
          maxTtl: 18,
        });
        this.tickEvents.push({ type: 'supply_spawn', x: sx, y: sy });
      }
    }

    const remaining: SupplyCrateState[] = [];
    for (const crate of this.supplyCrates) {
      crate.ttl -= SIM_DT;
      if (crate.ttl <= 0) continue;

      let collector: PlayerState | null = null;
      for (const p of alivePlayers) {
        if (Math.hypot(p.x - crate.x, p.y - crate.y) <= 22) {
          collector = p;
          break;
        }
      }

      if (collector) {
        const recipients = this.mode === 'coop' ? alivePlayers : [collector];
        for (const r of recipients) {
          r.hp = Math.min(r.maxHp, r.hp + 18);
          r.rushTimer = Math.max(r.rushTimer, 5.5);
          this.grantXp(r, 22);
        }
        this.tickEvents.push({
          type: 'supply_collect',
          playerId: collector.id,
          x: crate.x,
          y: crate.y,
        });
        continue;
      }

      remaining.push(crate);
    }
    this.supplyCrates = remaining;
  }

  private grantXp(r: PlayerState, amount: number): void {
    r.xp += amount;
    while (r.xp >= r.xpToNext) {
      r.xp -= r.xpToNext;
      r.level += 1;
      r.xpToNext = Math.round(80 + (r.level - 1) * 55 + Math.pow(r.level - 1, 1.75) * 28);
      r.sp += 1;
      r.ap += 1;
      r.hp = Math.min(r.maxHp, r.hp + 8);
      if (!r.pendingQuickPerks && !this.bossDefeated && !this.stageClearSweep) {
        r.pendingQuickPerks = this.rollQuickPerks();
      }
      this.tickEvents.push({
        type: 'level_up',
        playerId: r.id,
        level: r.level,
        x: r.x,
        y: r.y,
      });
    }
  }

  private collectPickup(player: PlayerState, pk: PickupState): void {
    this.tickEvents.push({
      type: 'pickup',
      playerId: player.id,
      kind: pk.kind,
      value: pk.value,
      x: player.x,
      y: player.y,
    });

    if (pk.kind === 'herb') {
      player.hp = Math.min(player.maxHp, player.hp + pk.value);
      return;
    }

    // In 2P co-op, XP crystals grant team XP to all alive players so both grow evenly!
    const recipients =
      this.mode === 'coop'
        ? [...this.players.values()].filter((p) => !p.downed)
        : [player];

    for (const r of recipients) {
      this.grantXp(r, pk.value);
    }
  }

  private rollQuickPerks(): QuickPerkOption[] {
    return this.rng.shuffle(QUICK_PERK_POOL).slice(0, 3);
  }

  private applyQuickPerk(player: PlayerState, choice: QuickPerkOption): void {
    player.quickPerksChosen += 1;
    if (choice.stat === 'heal') {
      player.hp = Math.min(player.maxHp, player.hp + choice.value);
      return;
    }
    player.stageBonuses[choice.stat] += choice.value;
  }

  private resolveActorCollisions(
    actor: { x: number; y: number },
    radius: number,
    stage: StageConfig,
    isFlying = false,
    isEthereal = false,
  ): boolean {
    const minX = stage.wallThickness + radius;
    const maxX = stage.width - stage.wallThickness - radius;
    const minY = stage.wallThickness + radius;
    const maxY = stage.height - stage.wallThickness - radius;

    let hitWall = false;
    if (actor.x < minX || actor.x > maxX || actor.y < minY || actor.y > maxY) {
      hitWall = true;
    }

    actor.x = Math.max(minX, Math.min(maxX, actor.x));
    actor.y = Math.max(minY, Math.min(maxY, actor.y));

    if (!isEthereal) {
      for (const obs of stage.obstacles) {
        if (isFlying && (obs.kind === 'fountain' || obs.kind === 'crate')) continue;
        const bx = actor.x;
        const by = actor.y;
        this.pushOutOfObstacle(actor, radius, obs);
        if (
          (obs.kind === 'ruin_wall' || obs.kind === 'pillar' || obs.kind === 'ice_pillar') &&
          (Math.abs(actor.x - bx) > 0.25 || Math.abs(actor.y - by) > 0.25)
        ) {
          hitWall = true;
        }
      }
      if (this.dynamicWalls.length > 0) {
        for (const dw of this.dynamicWalls) {
          if (dw.delay > 0) continue;
          const bx = actor.x;
          const by = actor.y;
          this.pushOutOfObstacle(actor, radius, {
            id: `dw_${dw.id}`,
            kind: 'canyon_rock',
            shape: 'rect',
            x: dw.x,
            y: dw.y,
            w: dw.w,
            h: dw.h,
          });
          if (Math.abs(actor.x - bx) > 0.25 || Math.abs(actor.y - by) > 0.25) {
            hitWall = true;
          }
        }
      }
    }

    actor.x = Math.max(minX, Math.min(maxX, actor.x));
    actor.y = Math.max(minY, Math.min(maxY, actor.y));
    return hitWall;
  }

  private pushOutOfObstacle(
    actor: { x: number; y: number },
    radius: number,
    obs: ObstacleDef,
  ): void {
    if (obs.shape === 'circle' && obs.r) {
      const dx = actor.x - obs.x;
      const dy = actor.y - obs.y;
      const minDist = obs.r + radius;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist) {
        const d = Math.max(0.001, Math.sqrt(dSq));
        actor.x = obs.x + (dx / d) * minDist;
        actor.y = obs.y + (dy / d) * minDist;
      }
      return;
    }

    if (obs.shape === 'rect' && obs.w && obs.h) {
      const halfW = obs.w / 2;
      const halfH = obs.h / 2;
      const closestX = Math.max(obs.x - halfW, Math.min(obs.x + halfW, actor.x));
      const closestY = Math.max(obs.y - halfH, Math.min(obs.y + halfH, actor.y));
      const dx = actor.x - closestX;
      const dy = actor.y - closestY;
      const dSq = dx * dx + dy * dy;
      if (dSq < radius * radius) {
        if (dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          actor.x = closestX + (dx / d) * radius;
          actor.y = closestY + (dy / d) * radius;
        } else {
          // Inside rect center fallback: push along shallowest axis
          const penX = halfW - Math.abs(actor.x - obs.x);
          const penY = halfH - Math.abs(actor.y - obs.y);
          if (penX < penY) {
            actor.x = obs.x + (actor.x >= obs.x ? halfW + radius : -halfW - radius);
          } else {
            actor.y = obs.y + (actor.y >= obs.y ? halfH + radius : -halfH - radius);
          }
        }
      }
    }
  }

  private findNearestEnemies(
    x: number,
    y: number,
    count: number,
    maxRange: number,
    losStage?: StageConfig,
  ): EnemyState[] {
    const scored: Array<{ enemy: EnemyState; score: number }> = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d <= maxRange) {
        if (losStage && isLineBlockedByWall(x, y, e.x, e.y, losStage, this.dynamicWalls)) continue;
        // Prioritize nearby Frost Cores so swarming support mobs never hijack skills away from the crystal!
        const score = e.type === 'frost_core' && d <= 195 ? d * 0.22 : d;
        scored.push({ enemy: e, score });
      }
    }
    scored.sort((a, b) => a.score - b.score);
    return scored.slice(0, count).map((s) => s.enemy);
  }

  private getActiveHint(stage: StageConfig): string | null {
    if (!stage.tutorialHints) return null;
    for (const h of stage.tutorialHints) {
      if (this.stageElapsed >= h.startSec && this.stageElapsed < h.endSec) {
        return h.text;
      }
    }
    return null;
  }

  public getSnapshot(): RoomSnapshot {
    const stage = this.getStage();
    const activeBoss = this.enemies.find((e) => e.isBoss && e.hp > 0);
    return {
      tick: this.tick,
      mode: this.mode,
      phase: this.phase,
      stageId: this.stageId,
      startStageId: this.startStageId,
      stageElapsed: this.stageElapsed,
      stageDuration: stage.durationSec,
      objective: stage.objective ?? 'survive',
      bossActive: Boolean(activeBoss),
      bossName: activeBoss && stage.boss ? stage.boss.name : null,
      bossTitle: activeBoss && stage.boss ? stage.boss.title : null,
      bossPhase: activeBoss ? activeBoss.bossPhase : 1,
      bossHp: activeBoss ? Math.max(0, activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? activeBoss.maxHp : 0,
      bossShield: activeBoss ? Math.max(0, activeBoss.shield) : 0,
      bossShieldMax: activeBoss ? activeBoss.shieldMax : 0,
      bossElapsedSec: activeBoss ? this.bossBattleElapsed : 0,
      bossVictoryActive: this.bossDefeated && this.bossClearDelay > 0,
      stageSweepActive: this.stageClearSweep,
      frozenWaterZoneId: this.frozenWaterZoneId,
      lastBossBountyXp: this.lastBossBountyXp,
      floodActive: this.floodActive,
      floodRemaining: this.floodRemaining,
      barrierBroken: this.barrierBroken,
      rainSurge: this.rainSurge,
      storyEnabled: this.storyEnabled,
      cutscene: this.cutscene
        ? {
            ...this.cutscene,
            votesAdvance: [...this.cutscene.votesAdvance],
            votesSkip: [...this.cutscene.votesSkip],
          }
        : null,
      players: [...this.players.values()].map((p) => ({
        ...p,
        skills: p.skills.map((s) => ({ ...s })),
        stats: { ...p.stats },
        stageBonuses: { ...p.stageBonuses },
        pendingQuickPerks: p.pendingQuickPerks ? p.pendingQuickPerks.map((q) => ({ ...q })) : null,
      })),
      enemies: this.enemies.map((e) => ({ ...e })),
      projectiles: this.projectiles.map((p) => ({ ...p, hitEnemyIds: [...p.hitEnemyIds] })),
      enemyProjectiles: this.enemyProjectiles.map((ep) => ({ ...ep })),
      waterOrbs: this.waterOrbs.map((wo) => ({ ...wo })),
      icicles: this.icicles.map((ic) => ({ ...ic })),
      orbitOrbs: this.orbitOrbs.map((o) => ({ ...o })),
      beams: this.beams.map((b) => ({ ...b })),
      pickups: this.pickups.map((pk) => ({ ...pk })),
      supplyCrates: this.supplyCrates.map((sc) => ({ ...sc })),
      hazardZones: this.hazardZones.map((hz) => ({ ...hz })),
      acidPools: this.acidPools.map((ap) => ({ ...ap })),
      dynamicWalls: this.dynamicWalls.map((dw) => ({ ...dw })),
      events: [...this.tickEvents],
      activeBanner: this.activeBanner ? { ...this.activeBanner } : null,
      activeHint: this.phase === 'PLAYING' ? this.getActiveHint(stage) : null,
    };
  }
}
