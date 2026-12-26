export const SIM_TICK_RATE = 30;
export const SIM_DT = 1 / SIM_TICK_RATE;
export const MAX_SKILL_SLOTS = 6;
export const MAX_SKILL_LEVEL = 8;

export type CharacterId = 'kanne' | 'lawine';
export type ElementType = 'water' | 'ice' | 'arcane';
export type RoomMode = 'solo' | 'coop';

export type RoomPhase =
  | 'LOBBY'
  | 'CUTSCENE'
  | 'PLAYING'
  | 'STAGE_PREP'
  | 'VICTORY'
  | 'GAME_OVER';

export type SkillId =
  | 'water_bolt'
  | 'tidal_orb'
  | 'aqua_orbit'
  | 'ice_arrow'
  | 'frost_nova'
  | 'icicle_drop'
  | 'zoltraak'
  | 'defense_barrier';

export type StatId =
  | 'power'
  | 'haste'
  | 'area'
  | 'speed'
  | 'vitality'
  | 'magnet';

export type EnemyType =
  | 'slime'
  | 'wood_golem'
  | 'mana_bird'
  | 'dash_wolf'
  | 'aqueduct_wisp'
  | 'rock_beetle'
  | 'canyon_hawk'
  | 'swamp_toad'
  | 'phantom_eye'
  | 'obsidian_golem'
  | 'frost_core'
  | 'elite_golem'
  | 'boss_aqueduct'
  | 'boss_frost_wyrm'
  | 'boss_earth_mage';

export type PortraitMood = 'neutral' | 'angry' | 'flustered' | 'smile';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  enName: string;
  title: string;
  element: ElementType;
  startingSkill: SkillId;
  passiveName: string;
  passiveDesc: string;
  baseHp: number;
  baseSpeed: number;
  accentColor: string;
}

export interface SkillLevelStats {
  damage: number;
  cooldown: number; // seconds
  count: number;
  radius: number;
  pierce: number;
  duration: number; // seconds (for puddles / freeze / orbits)
  speed: number;
  summary: string;
}

export interface SkillConfig {
  id: SkillId;
  name: string;
  subtitle: string;
  owner: CharacterId | 'shared';
  element: ElementType;
  description: string;
  iconKey: string;
  levels: readonly SkillLevelStats[];
}

export interface StatConfig {
  id: StatId;
  name: string;
  shortDesc: string;
  perRankLabel: string;
  maxRank: number;
}

export interface QuickPerkOption {
  id: string;
  name: string;
  desc: string;
  stat: 'powerPct' | 'hastePct' | 'speedPct' | 'areaPct' | 'magnetPct' | 'heal';
  value: number;
}

export interface ObstacleDef {
  id: string;
  kind:
    | 'fountain'
    | 'pillar'
    | 'crate'
    | 'tree'
    | 'boulder'
    | 'ruin_wall'
    | 'brazier'
    | 'canyon_rock'
    | 'river_ledge'
    | 'ice_pillar';
  shape: 'circle' | 'rect';
  x: number;
  y: number;
  r?: number;
  w?: number;
  h?: number;
}

export interface WaterZoneDef {
  id: string;
  x: number;
  y: number;
  buffRadius: number; // Grants water source buff to Kanne
  wetRadius: number;  // Applies wet to enemies stepping near splash rim
}

export interface RiverBridgeDef {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
}

export interface RiverPathDef {
  id: string;
  points: Array<{ x: number; y: number }>;
  halfWidth: number;
  buffMargin: number;
  bridges: RiverBridgeDef[];
}

export interface WaveSegmentDef {
  startSec: number;
  endSec: number;
  spawnInterval: number; // seconds between spawns
  maxEnemies: number;
  weights: Partial<Record<EnemyType, number>>;
  bannerTitle?: string;
  bannerSubtitle?: string;
  spawnEliteAtSec?: number;
  spawnEliteCount?: number;
}

export interface FloodCycleDef {
  firstAtSec: number;
  intervalSec: number;
  durationSec: number;
}

export interface StageBossDef {
  type: EnemyType;
  name: string;
  title: string;
  spawnAtSec: number;
  bountyXp?: number;
}

export interface StageConfig {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  objective?: 'survive' | 'defeat_boss';
  boss?: StageBossDef;
  allowTimedSupplyCrates?: boolean;
  theme:
    | 'courtyard_day'
    | 'courtyard_dusk'
    | 'creek_woods_day'
    | 'creek_woods_dusk'
    | 'aqueduct_ruins'
    | 'canyon_day'
    | 'dry_riverbed'
    | 'fortress_hall'
    | 'frost_ruins'
    | 'exam_forest'
    | 'broken_barrier';
  durationSec: number;
  width: number;
  height: number;
  wallThickness: number;
  spawns: Array<{ x: number; y: number }>;
  obstacles: ObstacleDef[];
  waterZones: WaterZoneDef[];
  riverPaths?: RiverPathDef[];
  floodCycle?: FloodCycleDef;
  waves: WaveSegmentDef[];
  introCutsceneId?: string;
  clearCutsceneId?: string;
  nextStageId: string | null;
  tutorialHints?: Array<{
    startSec: number;
    endSec: number;
    text: string;
  }>;
}

export interface CutsceneNode {
  id: string;
  speaker: CharacterId | 'narrator' | 'rival' | 'frieren';
  speakerName: string;
  leftMood?: PortraitMood;
  rightMood?: PortraitMood;
  activeSide?: 'left' | 'right' | 'none';
  text: string;
  nextNodeId?: string | null;
}

export interface CutsceneScript {
  id: string;
  title: string;
  startNodeId: string;
  nodes: Record<string, CutsceneNode>;
}

export interface PlayerSkillSlot {
  id: SkillId;
  level: number;
  cooldown: number;
}

export interface StageQuickBonuses {
  powerPct: number;
  hastePct: number;
  speedPct: number;
  areaPct: number;
  magnetPct: number;
}

export interface PlayerState {
  id: string;
  name: string;
  characterId: CharacterId;
  ready: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  animTime: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  sp: number;
  ap: number;
  inWaterSource: boolean;
  waterChargeTimer: number; // Seconds of drawn natural water momentum retained after stepping out of water
  rushTimer: number; // Temporary speed + haste surge from supply crates
  invulnTicks: number;
  hurtFlashTicks: number;
  shieldActive: boolean;
  shieldCooldown: number;
  downed: boolean;
  reviveProgress: number;
  skills: PlayerSkillSlot[];
  stats: Record<StatId, number>;
  pendingQuickPerks: QuickPerkOption[] | null;
  stageBonuses: StageQuickBonuses;
  kills: number;
  damageDealt: number;
  quickPerksChosen: number;
}

export interface EnemyState {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  shieldMax: number;
  speed: number;
  contactDamage: number;
  xpValue: number;
  armorPct: number;
  isElite: boolean;
  isBoss: boolean;
  bossPhase: 1 | 2 | 3;
  bossAttackKind:
    | 'none'
    | 'fan_barrage'
    | 'slam_ring'
    | 'charge'
    | 'nova_barrage'
    | 'frost_breath'
    | 'ice_barrage'
    | 'frost_dive'
    | 'crystal_channel'
    | 'stone_volley'
    | 'earth_spikes'
    | 'boulder_ring'
    | 'earth_bastion'
    | 'raise_walls';
  bossPatternIdx: number;
  phaseInvulnTimer: number;
  channelTimer: number;
  channelMax: number;
  stunTimer: number;
  facing: -1 | 1;
  animPhase: number;
  wetTimer: number;    // seconds remaining of Wet status
  freezeTimer: number; // seconds remaining of Freeze status
  freezeResistTimer: number; // Boss frost-immunity cooldown to prevent perma-freeze
  slowTimer: number;   // seconds remaining of Slow status
  hitFlashTicks: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphMax: number;
  telegraphTargetX: number;
  telegraphTargetY: number;
  dashTimer: number;
  dashVx: number;
  dashVy: number;
}

export interface ProjectileState {
  id: number;
  ownerId: string;
  skillId: SkillId;
  element: ElementType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierceLeft: number;
  hitEnemyIds: number[];
  ttl: number;
  targetCoreId?: number;
}

export interface EnemyProjectileState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  ttl: number;
  variant: 'crimson' | 'wisp' | 'homing' | 'frost' | 'earth';
  homingTurnRate?: number;
}

export interface WaterOrbStrikeState {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  damage: number;
  empowered: boolean;
  delay: number;
  maxDelay: number;
}

export interface IcicleStrikeState {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  damage: number;
  delay: number;
  maxDelay: number;
}

export interface OrbitOrbState {
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  angle: number;
}

export interface BeamEffectState {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  ttl: number;
  maxTtl: number;
}

export interface PickupState {
  id: number;
  kind: 'xp_small' | 'xp_large' | 'herb';
  x: number;
  y: number;
  value: number;
  magnetTargetId: string | null;
}

export interface SupplyCrateState {
  id: number;
  x: number;
  y: number;
  ttl: number;
  maxTtl: number;
}

export interface HazardZoneState {
  id: number;
  x: number;
  y: number;
  radius: number;
  damage: number;
  delay: number;
  maxDelay: number;
}

export interface AcidPoolState {
  id: number;
  x: number;
  y: number;
  radius: number;
  damagePerTick: number;
  tickTimer: number;
  ttl: number;
  maxTtl: number;
  variant?: 'acid' | 'frost';
}

export interface DynamicWallState {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  delay: number;
  maxDelay: number;
  ttl: number;
  maxTtl: number;
}

export interface CutsceneRuntimeState {
  scriptId: string;
  nodeId: string;
  targetPhaseAfter: 'PLAYING' | 'STAGE_PREP' | 'VICTORY';
  votesAdvance: string[];
  votesSkip: string[];
}

export type SimEvent =
  | {
      type: 'damage';
      x: number;
      y: number;
      amount: number;
      element: ElementType;
      isCrit: boolean;
      isShatter: boolean;
      isFreeze: boolean;
      isShieldHit?: boolean;
    }
  | {
      type: 'skill_cast';
      playerId: string;
      skillId: SkillId;
      x: number;
      y: number;
      radius?: number;
    }
  | { type: 'freeze'; x: number; y: number }
  | { type: 'shatter'; x: number; y: number; radius: number }
  | { type: 'enemy_death'; enemyType: EnemyType; x: number; y: number; isElite: boolean }
  | { type: 'level_up'; playerId: string; level: number; x: number; y: number }
  | { type: 'player_hurt'; playerId: string; amount: number; blocked: boolean; x: number; y: number }
  | { type: 'pickup'; playerId: string; kind: PickupState['kind']; value: number; x: number; y: number }
  | { type: 'supply_spawn'; x: number; y: number }
  | { type: 'supply_collect'; playerId: string; x: number; y: number }
  | { type: 'hazard_detonate'; x: number; y: number; radius: number }
  | { type: 'boss_stun'; x: number; y: number }
  | { type: 'wave_banner'; title: string; subtitle: string }
  | { type: 'stage_clear'; stageId: string };

export interface RoomSnapshot {
  tick: number;
  mode: RoomMode;
  phase: RoomPhase;
  stageId: string;
  startStageId: string;
  stageElapsed: number;
  stageDuration: number;
  objective: 'survive' | 'defeat_boss';
  bossActive: boolean;
  bossName: string | null;
  bossTitle: string | null;
  bossPhase: 1 | 2 | 3;
  bossHp: number;
  bossMaxHp: number;
  bossShield: number;
  bossShieldMax: number;
  bossElapsedSec: number;
  bossVictoryActive: boolean;
  stageSweepActive: boolean;
  frozenWaterZoneId: string | null;
  lastBossBountyXp: number;
  floodActive: boolean;
  floodRemaining: number;
  barrierBroken: boolean;
  rainSurge: number;
  storyEnabled: boolean;
  cutscene: CutsceneRuntimeState | null;
  players: PlayerState[];
  enemies: EnemyState[];
  projectiles: ProjectileState[];
  enemyProjectiles: EnemyProjectileState[];
  waterOrbs: WaterOrbStrikeState[];
  icicles: IcicleStrikeState[];
  orbitOrbs: OrbitOrbState[];
  beams: BeamEffectState[];
  pickups: PickupState[];
  supplyCrates: SupplyCrateState[];
  hazardZones: HazardZoneState[];
  acidPools: AcidPoolState[];
  dynamicWalls: DynamicWallState[];
  events: SimEvent[];
  activeBanner: { title: string; subtitle: string; ttl: number } | null;
  activeHint: string | null;
}

export type ClientCommand =
  | { type: 'select_character'; characterId: CharacterId }
  | { type: 'set_story_enabled'; enabled: boolean }
  | { type: 'set_start_stage'; stageId: string }
  | { type: 'start_game' }
  | { type: 'input'; dx: number; dy: number }
  | { type: 'pick_quick_perk'; index: 0 | 1 | 2 }
  | { type: 'cutscene_advance' }
  | { type: 'cutscene_skip' }
  | { type: 'prep_learn_skill'; skillId: SkillId }
  | { type: 'prep_upgrade_skill'; skillId: SkillId }
  | { type: 'prep_allocate_stat'; statId: StatId }
  | { type: 'prep_ready'; ready: boolean }
  | { type: 'return_lobby' }
  | { type: 'restart_run' };
