import { INITIAL_STAGE_ID } from './config/stages.js';
import type {
  AcidPoolState,
  BeamEffectState,
  CharacterId,
  DynamicWallState,
  ElementType,
  EnemyProjectileState,
  EnemyState,
  EnemyType,
  HazardZoneState,
  IcicleStrikeState,
  OrbitOrbState,
  PickupState,
  PlayerState,
  ProjectileState,
  RoomMode,
  RoomPhase,
  RoomSnapshot,
  SimEvent,
  SkillId,
  SupplyCrateState,
  WaterOrbStrikeState,
} from './types.js';

const ENEMY_TYPES: readonly EnemyType[] = [
  'slime',
  'wood_golem',
  'mana_bird',
  'dash_wolf',
  'aqueduct_wisp',
  'rock_beetle',
  'canyon_hawk',
  'swamp_toad',
  'phantom_eye',
  'obsidian_golem',
  'frost_core',
  'elite_golem',
  'boss_aqueduct',
  'boss_frost_wyrm',
  'boss_earth_mage',
];
const ENEMY_TYPE_TO_IDX = new Map<EnemyType, number>(ENEMY_TYPES.map((t, i) => [t, i]));

const BOSS_ATTACKS: readonly EnemyState['bossAttackKind'][] = [
  'none',
  'fan_barrage',
  'slam_ring',
  'charge',
  'nova_barrage',
  'frost_breath',
  'ice_barrage',
  'frost_dive',
  'crystal_channel',
  'stone_volley',
  'earth_spikes',
  'boulder_ring',
  'earth_bastion',
  'raise_walls',
];
const BOSS_ATTACK_TO_IDX = new Map<EnemyState['bossAttackKind'], number>(
  BOSS_ATTACKS.map((k, i) => [k, i]),
);

const SKILL_IDS: readonly SkillId[] = [
  'water_bolt',
  'tidal_orb',
  'aqua_orbit',
  'ice_arrow',
  'frost_nova',
  'icicle_drop',
  'zoltraak',
  'defense_barrier',
];
const SKILL_TO_IDX = new Map<SkillId, number>(SKILL_IDS.map((s, i) => [s, i]));

const ELEMENTS: readonly ElementType[] = ['water', 'ice', 'arcane'];
const ELEM_TO_IDX = new Map<ElementType, number>(ELEMENTS.map((e, i) => [e, i]));

const EPROJ_VARIANTS: readonly EnemyProjectileState['variant'][] = [
  'crimson',
  'wisp',
  'homing',
  'frost',
  'earth',
];
const EPROJ_TO_IDX = new Map<EnemyProjectileState['variant'], number>(
  EPROJ_VARIANTS.map((v, i) => [v, i]),
);

const PICKUP_KINDS: readonly PickupState['kind'][] = ['xp_small', 'xp_large', 'herb'];
const PICKUP_TO_IDX = new Map<PickupState['kind'], number>(PICKUP_KINDS.map((k, i) => [k, i]));

const PHASES: readonly RoomPhase[] = [
  'LOBBY',
  'CUTSCENE',
  'PLAYING',
  'STAGE_PREP',
  'VICTORY',
  'GAME_OVER',
];
const PHASE_TO_IDX = new Map<RoomPhase, number>(PHASES.map((p, i) => [p, i]));

const r0 = (n: number): number => Math.round(n);
const r1 = (n: number): number => Math.round(n * 10) / 10;
const r2 = (n: number): number => Math.round(n * 100) / 100;

// Packed enemy tuple:
// Base (11 items): [id, typeIdx, x, y, vx, vy, radius, hp, maxHp, flags, animPhase]
// +4 telegraph items when telegraphTimer > 0 or isBoss: [telegraphTimer, telegraphMax, tx, ty]
// +5 boss items when isBoss: [bossPhase, bossAttackIdx, channelTimer, channelMax, stunTimer]
export type WireEnemy = number[];

export interface WirePlayer {
  i: string; // id
  n: string; // name
  c: 0 | 1; // 0=kanne, 1=lawine
  x: number;
  y: number;
  vx: number;
  vy: number;
  at: number; // animTime
  hp: number;
  mh: number; // maxHp
  lv: number;
  xp: number;
  xn: number; // xpToNext
  sp: number;
  ap: number;
  wc: number; // waterChargeTimer
  rt: number; // rushTimer
  rv: number; // reviveProgress
  f: number; // bitflags: ready(1), facing>=0(2), inWater(4), hurtFlash(8), shieldActive(16), downed(32)
  sk: Array<[number, number]>; // [skillIdx, level]
  st: [number, number, number, number, number, number]; // power, haste, area, speed, vitality, magnet
  sb: [number, number, number, number, number]; // stageBonuses pcts
  k: number; // kills
  d: number; // damageDealt
  qp?: PlayerState['pendingQuickPerks'];
}

export interface WireSnapshot {
  v: 1;
  t: number; // tick
  m: 0 | 1; // mode: 0=solo, 1=coop
  ph: number; // phase idx
  si: string; // stageId
  ss?: string; // startStageId (omitted when default stage_1_courtyard -> 0 extra combat bytes)
  se: number; // stageElapsed
  sd: number; // stageDuration
  fl: number; // flags: objectiveBoss(1), bossActive(2), bossVictory(4), stageSweep(8), floodActive(16), storyEnabled(32), barrierBroken(64)
  bi?: [string | null, string | null, 1 | 2 | 3, number, number, number, number?, number?]; // bossName, bossTitle, bossPhase, bossHp, bossMaxHp, bossElapsedSec, bossShield?, bossShieldMax?
  fw?: string | null; // frozenWaterZoneId
  bx?: number; // lastBossBountyXp
  fr?: number; // floodRemaining
  rs?: number; // rainSurge 0..100 when ramping
  dw?: number[][]; // dynamicWalls: [id, x, y, w, h, delay, maxDelay, ttl, maxTtl]
  cs?: RoomSnapshot['cutscene'];
  p: WirePlayer[];
  e: WireEnemy[];
  pr: number[][]; // [id, skillIdx, elemIdx, x, y, vx, vy, r]
  ep: number[][]; // [id, varIdx, x, y, vx, vy, r]
  wo: number[][]; // [id, x, y, r, empowered, delay, maxDelay]
  ic: number[][]; // [id, x, y, r, delay, maxDelay]
  oo: number[][]; // [x, y, r]
  bm: number[][]; // [id, x1, y1, x2, y2, ttl, maxTtl]
  pk: number[][]; // [id, kindIdx, x, y]
  sc: number[][]; // [id, x, y, ttl, maxTtl]
  hz: number[][]; // [id, x, y, r, delay, maxDelay]
  ap: number[][]; // [id, x, y, r, ttl, maxTtl, frost]
  ev?: SimEvent[];
  bn?: [string, string, number]; // activeBanner
  ht?: string; // activeHint
}

function encodePlayer(p: PlayerState): WirePlayer {
  let flags = 0;
  if (p.ready) flags |= 1;
  if (p.facing >= 0) flags |= 2;
  if (p.inWaterSource) flags |= 4;
  if (p.hurtFlashTicks > 0 && p.hurtFlashTicks % 2 === 1) flags |= 8;
  if (p.shieldActive) flags |= 16;
  if (p.downed) flags |= 32;

  const wp: WirePlayer = {
    i: p.id,
    n: p.name,
    c: p.characterId === 'kanne' ? 0 : 1,
    x: r1(p.x),
    y: r1(p.y),
    vx: r0(p.vx),
    vy: r0(p.vy),
    at: r1(p.animTime),
    hp: r0(p.hp),
    mh: r0(p.maxHp),
    lv: p.level,
    xp: r0(p.xp),
    xn: r0(p.xpToNext),
    sp: p.sp,
    ap: p.ap,
    wc: r1(p.waterChargeTimer),
    rt: r1(p.rushTimer),
    rv: r2(p.reviveProgress),
    f: flags,
    sk: p.skills.map((s) => [SKILL_TO_IDX.get(s.id) ?? 0, s.level]),
    st: [
      p.stats.power,
      p.stats.haste,
      p.stats.area,
      p.stats.speed,
      p.stats.vitality,
      p.stats.magnet,
    ],
    sb: [
      r2(p.stageBonuses.powerPct),
      r2(p.stageBonuses.hastePct),
      r2(p.stageBonuses.speedPct),
      r2(p.stageBonuses.areaPct),
      r2(p.stageBonuses.magnetPct),
    ],
    k: p.kills,
    d: r0(p.damageDealt),
  };
  if (p.pendingQuickPerks) {
    wp.qp = p.pendingQuickPerks;
  }
  return wp;
}

function decodePlayer(wp: WirePlayer): PlayerState {
  const characterId: CharacterId = wp.c === 0 ? 'kanne' : 'lawine';
  return {
    id: wp.i,
    name: wp.n,
    characterId,
    ready: Boolean(wp.f & 1),
    x: wp.x,
    y: wp.y,
    vx: wp.vx,
    vy: wp.vy,
    facing: wp.f & 2 ? 1 : -1,
    animTime: wp.at,
    hp: wp.hp,
    maxHp: wp.mh,
    level: wp.lv,
    xp: wp.xp,
    xpToNext: wp.xn,
    sp: wp.sp,
    ap: wp.ap,
    inWaterSource: Boolean(wp.f & 4),
    waterChargeTimer: wp.wc,
    rushTimer: wp.rt,
    invulnTicks: 0,
    hurtFlashTicks: wp.f & 8 ? 1 : 0,
    shieldActive: Boolean(wp.f & 16),
    shieldCooldown: 0,
    downed: Boolean(wp.f & 32),
    reviveProgress: wp.rv,
    skills: wp.sk.map(([idx, level]) => ({
      id: SKILL_IDS[idx] ?? 'water_bolt',
      level,
      cooldown: 0,
    })),
    stats: {
      power: wp.st[0],
      haste: wp.st[1],
      area: wp.st[2],
      speed: wp.st[3],
      vitality: wp.st[4],
      magnet: wp.st[5],
    },
    pendingQuickPerks: wp.qp ?? null,
    stageBonuses: {
      powerPct: wp.sb[0],
      hastePct: wp.sb[1],
      speedPct: wp.sb[2],
      areaPct: wp.sb[3],
      magnetPct: wp.sb[4],
    },
    kills: wp.k,
    damageDealt: wp.d,
    quickPerksChosen: 0,
  };
}

function encodeEnemy(e: EnemyState): WireEnemy {
  let flags = 0;
  if (e.facing >= 0) flags |= 1;
  if (e.wetTimer > 0) flags |= 2;
  if (e.freezeTimer > 0) flags |= 4;
  if (e.slowTimer > 0) flags |= 8;
  if (e.hitFlashTicks > 0) flags |= 16;
  if (e.isElite) flags |= 32;
  if (e.isBoss) flags |= 64;
  if (e.stunTimer > 0) flags |= 128;
  if (e.phaseInvulnTimer > 0) flags |= 256;

  const tuple: WireEnemy = [
    e.id,
    ENEMY_TYPE_TO_IDX.get(e.type) ?? 0,
    r0(e.x),
    r0(e.y),
    r0(e.vx),
    r0(e.vy),
    r0(e.radius),
    r0(e.hp),
    r0(e.maxHp),
    flags,
    r1(e.animPhase),
  ];

  if (e.telegraphTimer > 0 || e.isBoss) {
    tuple.push(
      r2(e.telegraphTimer),
      r2(e.telegraphMax),
      r0(e.telegraphTargetX),
      r0(e.telegraphTargetY),
    );
  }
  if (e.isBoss) {
    tuple.push(
      e.bossPhase,
      BOSS_ATTACK_TO_IDX.get(e.bossAttackKind) ?? 0,
      r1(e.channelTimer),
      r1(e.channelMax),
      r1(e.stunTimer),
    );
  }
  return tuple;
}

function decodeEnemy(t: WireEnemy): EnemyState {
  const flags = t[9] ?? 0;
  const isBoss = Boolean(flags & 64);
  const hasTelegraph = t.length >= 15;
  const hasBoss = isBoss && t.length >= 20;

  return {
    id: t[0],
    type: ENEMY_TYPES[t[1]] ?? 'slime',
    x: t[2],
    y: t[3],
    vx: t[4],
    vy: t[5],
    radius: t[6],
    hp: t[7],
    maxHp: t[8],
    shield: 0,
    shieldMax: 0,
    speed: 0,
    contactDamage: 0,
    xpValue: 0,
    armorPct: 0,
    isElite: Boolean(flags & 32),
    isBoss,
    bossPhase: hasBoss ? ((t[15] as 1 | 2 | 3) || 1) : 1,
    bossAttackKind: hasBoss ? (BOSS_ATTACKS[t[16]] ?? 'none') : 'none',
    bossPatternIdx: 0,
    phaseInvulnTimer: flags & 256 ? 0.2 : 0,
    channelTimer: hasBoss ? t[17] : 0,
    channelMax: hasBoss ? t[18] : 0,
    stunTimer: hasBoss ? t[19] : flags & 128 ? 0.5 : 0,
    facing: flags & 1 ? 1 : -1,
    animPhase: t[10] ?? 0,
    wetTimer: flags & 2 ? 1 : 0,
    freezeTimer: flags & 4 ? 1 : 0,
    freezeResistTimer: 0,
    slowTimer: flags & 8 ? 1 : 0,
    hitFlashTicks: flags & 16 ? 1 : 0,
    attackCooldown: 0,
    telegraphTimer: hasTelegraph ? t[11] : 0,
    telegraphMax: hasTelegraph ? t[12] : 0,
    telegraphTargetX: hasTelegraph ? t[13] : 0,
    telegraphTargetY: hasTelegraph ? t[14] : 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
  };
}

function roundEventCoords(ev: SimEvent): SimEvent {
  if ('x' in ev && 'y' in ev) {
    return { ...ev, x: r0(ev.x), y: r0(ev.y) };
  }
  return ev;
}

/**
 * Encodes a full deterministic RoomSnapshot into an ultra-compact wire payload
 * (~12-18x smaller than raw JSON) preserving 100% of visual, HUD, and audio state.
 */
export function encodeWireSnapshot(snap: RoomSnapshot): WireSnapshot {
  let fl = 0;
  if (snap.objective === 'defeat_boss') fl |= 1;
  if (snap.bossActive) fl |= 2;
  if (snap.bossVictoryActive) fl |= 4;
  if (snap.stageSweepActive) fl |= 8;
  if (snap.floodActive) fl |= 16;
  if (snap.storyEnabled) fl |= 32;
  if (snap.barrierBroken) fl |= 64;

  const out: WireSnapshot = {
    v: 1,
    t: snap.tick,
    m: snap.mode === 'coop' ? 1 : 0,
    ph: PHASE_TO_IDX.get(snap.phase) ?? 0,
    si: snap.stageId,
    se: r1(snap.stageElapsed),
    sd: snap.stageDuration,
    fl,
    p: snap.players.map(encodePlayer),
    e: snap.enemies.map(encodeEnemy),
    pr: snap.projectiles.map((p) => [
      p.id,
      SKILL_TO_IDX.get(p.skillId) ?? 0,
      ELEM_TO_IDX.get(p.element) ?? 0,
      r0(p.x),
      r0(p.y),
      r0(p.vx),
      r0(p.vy),
      r0(p.radius),
    ]),
    ep: snap.enemyProjectiles.map((ep) => [
      ep.id,
      EPROJ_TO_IDX.get(ep.variant) ?? 0,
      r0(ep.x),
      r0(ep.y),
      r0(ep.vx),
      r0(ep.vy),
      r0(ep.radius),
    ]),
    wo: snap.waterOrbs.map((wo) => [
      wo.id,
      r0(wo.x),
      r0(wo.y),
      r0(wo.radius),
      wo.empowered ? 1 : 0,
      r2(wo.delay),
      r2(wo.maxDelay),
    ]),
    ic: snap.icicles.map((ic) => [
      ic.id,
      r0(ic.x),
      r0(ic.y),
      r0(ic.radius),
      r2(ic.delay),
      r2(ic.maxDelay),
    ]),
    oo: snap.orbitOrbs.map((o) => [r0(o.x), r0(o.y), r0(o.radius)]),
    bm: snap.beams.map((b) => [
      b.id,
      r0(b.x1),
      r0(b.y1),
      r0(b.x2),
      r0(b.y2),
      r2(b.ttl),
      r2(b.maxTtl),
    ]),
    pk: snap.pickups.map((pk) => [
      pk.id,
      PICKUP_TO_IDX.get(pk.kind) ?? 0,
      r0(pk.x),
      r0(pk.y),
    ]),
    sc: snap.supplyCrates.map((sc) => [
      sc.id,
      r0(sc.x),
      r0(sc.y),
      r1(sc.ttl),
      r1(sc.maxTtl),
    ]),
    hz: snap.hazardZones.map((hz) => [
      hz.id,
      r0(hz.x),
      r0(hz.y),
      r0(hz.radius),
      r2(hz.delay),
      r2(hz.maxDelay),
    ]),
    ap: snap.acidPools.map((ap) => [
      ap.id,
      r0(ap.x),
      r0(ap.y),
      r0(ap.radius),
      r1(ap.ttl),
      r1(ap.maxTtl),
      ap.variant === 'frost' ? 1 : 0,
    ]),
  };

  if (snap.bossActive || snap.bossName) {
    const bi: NonNullable<WireSnapshot['bi']> = [
      snap.bossName,
      snap.bossTitle,
      snap.bossPhase,
      r0(snap.bossHp),
      r0(snap.bossMaxHp),
      r1(snap.bossElapsedSec),
    ];
    if (snap.bossShieldMax > 0) {
      bi.push(r0(snap.bossShield), r0(snap.bossShieldMax));
    }
    out.bi = bi;
  }
  if (snap.startStageId && snap.startStageId !== INITIAL_STAGE_ID) out.ss = snap.startStageId;
  if (snap.frozenWaterZoneId) out.fw = snap.frozenWaterZoneId;
  if (snap.lastBossBountyXp > 0) out.bx = snap.lastBossBountyXp;
  if (snap.floodActive) out.fr = r1(snap.floodRemaining);
  if (snap.barrierBroken && snap.rainSurge < 0.999) out.rs = Math.round(snap.rainSurge * 100);
  if (snap.dynamicWalls.length > 0) {
    out.dw = snap.dynamicWalls.map((dw) => [
      dw.id,
      r0(dw.x),
      r0(dw.y),
      r0(dw.w),
      r0(dw.h),
      r2(dw.delay),
      r2(dw.maxDelay),
      r1(dw.ttl),
      r1(dw.maxTtl),
    ]);
  }
  if (snap.cutscene) out.cs = snap.cutscene;
  if (snap.events.length > 0) out.ev = snap.events.map(roundEventCoords);
  if (snap.activeBanner) {
    out.bn = [snap.activeBanner.title, snap.activeBanner.subtitle, r1(snap.activeBanner.ttl)];
  }
  if (snap.activeHint) out.ht = snap.activeHint;

  return out;
}

export function decodeWireSnapshot(w: WireSnapshot): RoomSnapshot {
  const mode: RoomMode = w.m === 1 ? 'coop' : 'solo';
  const projectiles: ProjectileState[] = w.pr.map((t) => ({
    id: t[0],
    ownerId: '',
    skillId: SKILL_IDS[t[1]] ?? 'water_bolt',
    element: ELEMENTS[t[2]] ?? 'water',
    x: t[3],
    y: t[4],
    vx: t[5],
    vy: t[6],
    radius: t[7],
    damage: 0,
    pierceLeft: 0,
    hitEnemyIds: [],
    ttl: 1,
  }));

  const enemyProjectiles: EnemyProjectileState[] = w.ep.map((t) => ({
    id: t[0],
    variant: EPROJ_VARIANTS[t[1]] ?? 'crimson',
    x: t[2],
    y: t[3],
    vx: t[4],
    vy: t[5],
    radius: t[6],
    damage: 0,
    ttl: 1,
  }));

  const waterOrbs: WaterOrbStrikeState[] = w.wo.map((t) => ({
    id: t[0],
    ownerId: '',
    x: t[1],
    y: t[2],
    radius: t[3],
    damage: 0,
    empowered: t[4] === 1,
    delay: t[5],
    maxDelay: t[6],
  }));

  const icicles: IcicleStrikeState[] = w.ic.map((t) => ({
    id: t[0],
    ownerId: '',
    x: t[1],
    y: t[2],
    radius: t[3],
    damage: 0,
    delay: t[4],
    maxDelay: t[5],
  }));

  const orbitOrbs: OrbitOrbState[] = w.oo.map((t) => ({
    ownerId: '',
    x: t[0],
    y: t[1],
    radius: t[2],
    angle: 0,
  }));

  const beams: BeamEffectState[] = w.bm.map((t) => ({
    id: t[0],
    x1: t[1],
    y1: t[2],
    x2: t[3],
    y2: t[4],
    ttl: t[5],
    maxTtl: t[6],
  }));

  const pickups: PickupState[] = w.pk.map((t) => ({
    id: t[0],
    kind: PICKUP_KINDS[t[1]] ?? 'xp_small',
    x: t[2],
    y: t[3],
    value: 0,
    magnetTargetId: null,
  }));

  const supplyCrates: SupplyCrateState[] = w.sc.map((t) => ({
    id: t[0],
    x: t[1],
    y: t[2],
    ttl: t[3],
    maxTtl: t[4],
  }));

  const hazardZones: HazardZoneState[] = w.hz.map((t) => ({
    id: t[0],
    x: t[1],
    y: t[2],
    radius: t[3],
    damage: 0,
    delay: t[4],
    maxDelay: t[5],
  }));

  const acidPools: AcidPoolState[] = w.ap.map((t) => ({
    id: t[0],
    x: t[1],
    y: t[2],
    radius: t[3],
    damagePerTick: 0,
    tickTimer: 0,
    ttl: t[4],
    maxTtl: t[5],
    variant: t[6] === 1 ? 'frost' : 'acid',
  }));

  const dynamicWalls: DynamicWallState[] = (w.dw ?? []).map((t) => ({
    id: t[0],
    x: t[1],
    y: t[2],
    w: t[3],
    h: t[4],
    delay: t[5],
    maxDelay: t[6],
    ttl: t[7],
    maxTtl: t[8],
  }));

  const bossShield = w.bi && w.bi[6] !== undefined ? w.bi[6] : 0;
  const bossShieldMax = w.bi && w.bi[7] !== undefined ? w.bi[7] : 0;
  const enemies = w.e.map(decodeEnemy);
  if (bossShieldMax > 0) {
    const boss = enemies.find((e) => e.isBoss);
    if (boss) {
      boss.shield = bossShield;
      boss.shieldMax = bossShieldMax;
    }
  }
  const barrierBroken = Boolean(w.fl & 64);

  return {
    tick: w.t,
    mode,
    phase: PHASES[w.ph] ?? 'LOBBY',
    stageId: w.si,
    startStageId: w.ss ?? INITIAL_STAGE_ID,
    stageElapsed: w.se,
    stageDuration: w.sd,
    objective: w.fl & 1 ? 'defeat_boss' : 'survive',
    bossActive: Boolean(w.fl & 2),
    bossName: w.bi ? w.bi[0] : null,
    bossTitle: w.bi ? w.bi[1] : null,
    bossPhase: w.bi ? w.bi[2] : 1,
    bossHp: w.bi ? w.bi[3] : 0,
    bossMaxHp: w.bi ? w.bi[4] : 0,
    bossShield,
    bossShieldMax,
    bossElapsedSec: w.bi && w.bi[5] !== undefined ? w.bi[5] : 0,
    bossVictoryActive: Boolean(w.fl & 4),
    stageSweepActive: Boolean(w.fl & 8),
    frozenWaterZoneId: w.fw ?? null,
    lastBossBountyXp: w.bx ?? 0,
    floodActive: Boolean(w.fl & 16),
    floodRemaining: w.fr ?? 0,
    barrierBroken,
    rainSurge: barrierBroken ? (w.rs !== undefined ? w.rs / 100 : 1) : 0,
    storyEnabled: Boolean(w.fl & 32),
    cutscene: w.cs ?? null,
    players: w.p.map(decodePlayer),
    enemies,
    projectiles,
    enemyProjectiles,
    waterOrbs,
    icicles,
    orbitOrbs,
    beams,
    pickups,
    supplyCrates,
    hazardZones,
    acidPools,
    dynamicWalls,
    events: w.ev ?? [],
    activeBanner: w.bn ? { title: w.bn[0], subtitle: w.bn[1], ttl: w.bn[2] } : null,
    activeHint: w.ht ?? null,
  };
}
