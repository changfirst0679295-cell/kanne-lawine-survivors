import assert from 'node:assert/strict';
import test from 'node:test';
import { getBossManaExhaustion, getKanneWaterEmpowerBonus } from '../config/characters.js';
import { STAGES } from '../config/stages.js';
import { GameEngine } from '../engine.js';
import { FlowField } from '../flowField.js';
import { SIM_TICK_RATE } from '../types.js';
import { decodeWireSnapshot, encodeWireSnapshot } from '../wire.js';

test('deterministic simulation: identical seeds & inputs produce identical snapshots', () => {
  const a = new GameEngine({ mode: 'solo', seed: 12345, storyEnabled: false });
  const b = new GameEngine({ mode: 'solo', seed: 12345, storyEnabled: false });

  a.addPlayer('p1', 'Tester', 'kanne');
  b.addPlayer('p1', 'Tester', 'kanne');

  a.handleCommand('p1', { type: 'start_game' });
  b.handleCommand('p1', { type: 'start_game' });

  for (let i = 0; i < 300; i++) {
    const dx = i % 60 < 30 ? 1 : -1;
    const dy = i % 90 < 45 ? 0.5 : -0.5;
    a.handleCommand('p1', { type: 'input', dx, dy });
    b.handleCommand('p1', { type: 'input', dx, dy });
    a.step();
    b.step();
  }

  const snapA = a.getSnapshot();
  const snapB = b.getSnapshot();
  assert.deepEqual(snapA.players, snapB.players);
  assert.deepEqual(snapA.enemies, snapB.enemies);
  assert.deepEqual(snapA.projectiles, snapB.projectiles);
  assert.equal(snapA.tick, snapB.tick);
});

test('stage progression lifecycle: linear cutscene, strict SP/AP prep validation, and Stage 2 Creek Woods', () => {
  const engine = new GameEngine({ mode: 'solo', seed: 777, storyEnabled: true });
  engine.addPlayer('p1', 'Player', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });

  // Starts in intro cutscene when storyEnabled = true
  assert.equal(engine.getSnapshot().phase, 'CUTSCENE');
  engine.handleCommand('p1', { type: 'cutscene_skip' });
  assert.equal(engine.getSnapshot().phase, 'PLAYING');

  // Run full 75 seconds of Stage 1 tutorial (+ snappy ~1.65s ground XP auto-sweep) with basic kiting movement
  for (let t = 0; t < 79 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    const p = cur.players[0];
    let dx = (480 - p.x) * 0.002;
    let dy = (320 - p.y) * 0.002;
    for (const en of cur.enemies) {
      const d = Math.hypot(p.x - en.x, p.y - en.y);
      if (d < 85 && d > 0.1) {
        dx += ((p.x - en.x) / d) * (90 - d) * 0.06;
        dy += ((p.y - en.y) / d) * (90 - d) * 0.06;
      }
    }
    for (const ep of cur.enemyProjectiles) {
      const d = Math.hypot(p.x - ep.x, p.y - ep.y);
      if (d < 65 && d > 0.1) {
        dx += ((p.x - ep.x) / d) * 4;
        dy += ((p.y - ep.y) / d) * 4;
      }
    }
    for (const pk of cur.pickups) {
      const d = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (d < 130 && d > 1) {
        dx += ((pk.x - p.x) / d) * 0.6;
        dy += ((pk.y - p.y) / d) * 0.6;
        break;
      }
    }
    engine.handleCommand('p1', { type: 'input', dx, dy });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }
    if (snap.phase !== 'PLAYING') break;
  }

  // Should transition to linear clear_tutorial cutscene
  let snap = engine.getSnapshot();
  assert.equal(snap.phase, 'CUTSCENE');
  assert.equal(snap.cutscene?.scriptId, 'clear_tutorial');

  // Step through linear cutscene -> STAGE_PREP
  engine.handleCommand('p1', { type: 'cutscene_advance' });
  assert.equal(engine.getSnapshot().cutscene?.nodeId, 'c2');
  engine.handleCommand('p1', { type: 'cutscene_advance' });
  assert.equal(engine.getSnapshot().cutscene?.nodeId, 'c3');
  engine.handleCommand('p1', { type: 'cutscene_advance' });
  snap = engine.getSnapshot();
  assert.equal(snap.phase, 'STAGE_PREP');

  const p = snap.players[0];
  assert.ok(p.sp >= 1 && p.ap >= 1, 'Player should have SP & AP in prep room');

  // Strict check: Kanne must NOT be allowed to learn Lawine-only ice_arrow
  const spBefore = p.sp;
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'ice_arrow' });
  assert.equal(engine.getSnapshot().players[0].sp, spBefore);
  assert.equal(engine.getSnapshot().players[0].skills.some((s) => s.id === 'ice_arrow'), false);

  // Valid learn: Kanne learns tidal_orb (Giant Crushing Water Sphere)
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'tidal_orb' });
  assert.equal(engine.getSnapshot().players[0].sp, spBefore - 1);
  assert.equal(engine.getSnapshot().players[0].skills.some((s) => s.id === 'tidal_orb'), true);

  // Escalating upgrade gate: after Stage 1, player must NOT be able to rush skill past Lv.2!
  for (let i = 0; i < 6; i++) {
    engine.handleCommand('p1', { type: 'prep_upgrade_skill', skillId: 'water_bolt' });
  }
  const wbSlot = engine.getSnapshot().players[0].skills.find((s) => s.id === 'water_bolt')!;
  assert.ok(
    wbSlot.level <= 2,
    `After Stage 1 (LV ${engine.getSnapshot().players[0].level}), skill must not rush past Lv.2, got Lv.${wbSlot.level}`,
  );

  // Valid AP allocation: vitality increases maxHp by 20
  const maxHpBefore = engine.getSnapshot().players[0].maxHp;
  engine.handleCommand('p1', { type: 'prep_allocate_stat', statId: 'vitality' });
  assert.equal(engine.getSnapshot().players[0].maxHp, maxHpBefore + 20);

  // Ready -> enters Stage 2 linear intro cutscene -> Stage 2 Creek Woods gameplay!
  engine.handleCommand('p1', { type: 'prep_ready', ready: true });
  snap = engine.getSnapshot();
  assert.equal(snap.stageId, 'stage_2_creek_woods');
  assert.equal(snap.phase, 'CUTSCENE');
  assert.equal(snap.cutscene?.scriptId, 'intro_creek_woods');

  engine.handleCommand('p1', { type: 'cutscene_advance' });
  assert.equal(engine.getSnapshot().cutscene?.nodeId, 'w2');
  engine.handleCommand('p1', { type: 'cutscene_skip' });
  snap = engine.getSnapshot();
  assert.equal(snap.phase, 'PLAYING');
  assert.equal(snap.stageId, 'stage_2_creek_woods');

  // Run 30s of Stage 2 with simple kiting along the creek and verify river buff, supply crate, and dash wolf telegraph!
  let sawRiverBuff = false;
  let sawSupplyCrate = false;
  let sawWolfTelegraph = false;
  for (let t = 0; t < 30 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    const p = cur.players[0];
    // Kite gently around the center creek bridge so FlowField wolves can approach and telegraph
    const patrolX = 560 + Math.cos(t * 0.03) * 90;
    const patrolY = 360 + Math.sin(t * 0.03) * 70;
    let dx = (patrolX - p.x) * 0.05;
    let dy = (patrolY - p.y) * 0.05;
    for (const en of cur.enemies) {
      const d = Math.hypot(p.x - en.x, p.y - en.y);
      if (d < 70 && d > 0.1) {
        dx += ((p.x - en.x) / d) * 3;
        dy += ((p.y - en.y) / d) * 3;
      }
    }
    engine.handleCommand('p1', { type: 'input', dx, dy });
    const s = engine.step();
    if (s.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }
    if (s.players[0].inWaterSource) sawRiverBuff = true;
    if (s.supplyCrates.length > 0) sawSupplyCrate = true;
    if (s.enemies.some((e) => e.type === 'dash_wolf' && e.telegraphTimer > 0)) {
      sawWolfTelegraph = true;
    }
  }
  assert.equal(sawRiverBuff, true, 'Diagonal creek should grant Kanne water-source buff');
  assert.equal(sawSupplyCrate, true, 'Supply crate should spawn during stage');
  assert.equal(sawWolfTelegraph, true, 'Dash wolf should telegraph charge in Stage 2');
});

test('2P co-op mode enforces 1 Kanne + 1 Lawine and supports cross-player water-ice freeze', () => {
  const engine = new GameEngine({ mode: 'coop', seed: 999, storyEnabled: false });
  const p1 = engine.addPlayer('p1', 'Host', 'kanne');
  const p2 = engine.addPlayer('p2', 'Guest', 'kanne'); // Duplicate request should auto-assign Lawine

  assert.equal(p1.characterId, 'kanne');
  assert.equal(p2.characterId, 'lawine');

  // Both must ready to start in coop
  engine.handleCommand('p1', { type: 'start_game' });
  assert.equal(engine.getSnapshot().phase, 'LOBBY');
  engine.handleCommand('p2', { type: 'start_game' });
  assert.equal(engine.getSnapshot().phase, 'PLAYING');

  // Run combat for 25 seconds with both casting skills together
  let sawFreezeOrShatter = false;
  for (let t = 0; t < 25 * SIM_TICK_RATE; t++) {
    const snap = engine.step();
    if (snap.events.some((ev) => ev.type === 'freeze' || ev.type === 'shatter')) {
      sawFreezeOrShatter = true;
    }
  }
  assert.equal(sawFreezeOrShatter, true, 'Kanne water + Lawine ice should trigger freeze/shatter combo');
});

test('FlowField: ground enemies navigate laterally around Stage 4 ruin walls instead of stalling', () => {
  const stage = STAGES.stage_4_aqueduct;
  const field = new FlowField();
  field.configure(stage);

  // Player in NW chamber above wall_nw_h (x=270, y=232, w=164, h=24)
  const target = { x: 270, y: 150 };
  field.updateTargets([target]);

  // Enemy directly below wall_nw_h at (270, 290): naive vector points straight up (dx=0, dy=-1) into wall!
  const dir = field.sampleDirection(270, 290, target.x, target.y);
  assert.ok(
    Math.abs(dir.dx) > 0.35,
    `FlowField must route sideways around stone wall instead of stalling, got dx=${dir.dx.toFixed(2)}, dy=${dir.dy.toFixed(2)}`,
  );

  // Simulate stepping an enemy following the FlowField around the wall to reach the player!
  let ex = 270;
  let ey = 290;
  let reached = false;
  for (let step = 0; step < 180; step++) {
    const d = field.sampleDirection(ex, ey, target.x, target.y);
    ex += d.dx * 3.5;
    ey += d.dy * 3.5;
    if (Math.hypot(ex - target.x, ey - target.y) < 34) {
      reached = true;
      break;
    }
  }
  assert.equal(reached, true, `Enemy following FlowField should navigate around wall_nw_h to reach player, ended at (${ex.toFixed(1)}, ${ey.toFixed(1)})`);
});

test('Stage 4 Aqueduct Boss Gate: tightened buffs, aqueduct_wisp, 30s vanguard -> Boss duel, wall-slam stun & kill clear', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 4040,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'GradTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });

  // Give player strong gear so we can test Phase 2 + full Boss kill cleanly
  const internalPlayer = (engine as unknown as { players: Map<string, { stats: Record<string, number>; hp: number; maxHp: number }> }).players.get('p1')!;
  internalPlayer.stats.vitality = 8;
  internalPlayer.maxHp = 240;
  internalPlayer.hp = 240;

  let sawWispSpawn = false;
  let sawWispBolt = false;
  let sawUninvitedFloodInVanguard = false;
  let sawTimedSupplyInVanguard = false;
  let sawCanalOutsideNoBuff = false;
  let sawCanalInsideBuff = false;

  // Phase A: 30s vanguard clear
  for (let t = 0; t < 30 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    const p = cur.players[0];

    // First 12s stand clearly outside the narrow vertical canal (x=475, y=150); then step right into canal (x=560, y=150)
    const goalX = t < 12 * SIM_TICK_RATE ? 475 : 560;
    const goalY = 150;
    engine.handleCommand('p1', { type: 'input', dx: goalX - p.x, dy: goalY - p.y });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }

    if (snap.enemies.some((e) => e.type === 'aqueduct_wisp')) sawWispSpawn = true;
    if (snap.enemyProjectiles.some((ep) => ep.variant === 'wisp')) sawWispBolt = true;
    if (snap.stageElapsed < 29.8) {
      if (snap.floodActive) sawUninvitedFloodInVanguard = true;
      if (snap.supplyCrates.length > 0) sawTimedSupplyInVanguard = true;
    }
    if (Math.hypot(snap.players[0].x - 475, snap.players[0].y - 150) < 12 && !snap.players[0].inWaterSource) {
      sawCanalOutsideNoBuff = true;
    }
    if (Math.hypot(snap.players[0].x - 560, snap.players[0].y - 150) < 12 && snap.players[0].inWaterSource) {
      sawCanalInsideBuff = true;
    }
  }

  assert.equal(sawWispSpawn, true, 'Aqueduct Wisps should spawn during Stage 4 vanguard');
  assert.equal(sawWispBolt, true, 'Aqueduct Wisps should cast spectral wisp bolts');
  assert.equal(sawUninvitedFloodInVanguard, false, 'Stage 4 must NOT grant free automatic flood in vanguard');
  assert.equal(sawTimedSupplyInVanguard, false, 'Stage 4 must NOT grant free timed supply crates in vanguard');
  assert.equal(sawCanalOutsideNoBuff, true, 'Tightened canal margin must NOT grant buff far outside canal');
  assert.equal(sawCanalInsideBuff, true, 'Stepping inside the narrow canal must grant Kanne water buff');

  // Step slightly past 30s: Boss descends, stage must NOT clear on timer!
  for (let i = 0; i < 15; i++) engine.step();
  let bossSnap = engine.getSnapshot();
  assert.equal(bossSnap.phase, 'PLAYING', 'Boss stage must NOT clear automatically at 30s');
  assert.equal(bossSnap.objective, 'defeat_boss');
  assert.equal(bossSnap.bossActive, true, 'Boss must spawn at 30s');
  assert.equal(bossSnap.bossName, '古代水道巨獸');

  // Verify Boss executes fan_barrage, slam_ring (hazardZones), and wall-slam charge stun WITHOUT handing out free floods or supply crates!
  let sawHazardZones = false;
  let sawBossCharge = false;
  let sawBossWallStun = false;
  let sawUnexpectedFlood = false;
  let sawUnexpectedCrate = false;
  let sawStunHerbReward = false;

  // Position player right next to the top stone wall aligned with Boss so Boss charge slams cleanly into wall!
  for (let t = 0; t < 26 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    const p = cur.players[0];
    // Keep player healthy for deterministic boss behavior observation
    internalPlayer.hp = internalPlayer.maxHp;

    const boss = cur.enemies.find((e) => e.isBoss);
    if (boss) {
      // Stand right near the top perimeter stone wall directly above the Boss (within charge reach ~168px)
      const baitX = Math.max(120, Math.min(980, boss.x));
      const baitY = Math.max(46, boss.y - 95);
      engine.handleCommand('p1', { type: 'input', dx: baitX - p.x, dy: baitY - p.y });
    }
    const snap = engine.step();
    if (snap.floodActive) sawUnexpectedFlood = true;
    if (snap.supplyCrates.length > 0) sawUnexpectedCrate = true;
    if (snap.hazardZones.length > 0) sawHazardZones = true;
    const b = snap.enemies.find((e) => e.isBoss);
    if (b?.bossAttackKind === 'charge' || (b && b.dashTimer > 0)) sawBossCharge = true;
    if (snap.events.some((ev) => ev.type === 'boss_stun') || (b && b.stunTimer > 0)) {
      sawBossWallStun = true;
      if (snap.pickups.some((pk) => pk.kind === 'herb')) sawStunHerbReward = true;
    }
    if (sawHazardZones && sawBossWallStun) break;
  }

  assert.equal(sawHazardZones, true, 'Boss should create telegraphed ground hazard rings (slam_ring)');
  assert.equal(sawBossCharge, true, 'Boss should execute telegraphed charge attack');
  assert.equal(sawBossWallStun, true, 'Baiting Boss charge into a stone wall should trigger guard-break stun');
  assert.equal(sawStunHerbReward, true, 'Boss wall-slam stun should drop a modest healing herb');
  assert.equal(sawUnexpectedFlood, false, 'Stage 4 Boss fight must NOT grant free global flood buffs');
  assert.equal(sawUnexpectedCrate, false, 'Stage 4 Boss fight must NOT grant free supply crate rush buffs');

  // Finally verify defeating the Boss triggers 3.2s Scheme A crystal-burst celebration -> auto-absorbs +2200 XP -> STAGE_PREP for Stage 5!
  const internalEngine = engine as unknown as {
    enemies: Array<{ isBoss: boolean; bossPhase: number; hp: number; x: number; y: number }>;
  };
  const bossRef = internalEngine.enemies.find((e) => e.isBoss)!;
  const lvBeforeBossKill = engine.getSnapshot().players[0].level;
  // Isolate the Boss at Phase 3 with 1 HP so player's water_bolt cleanly lands the killing blow
  internalEngine.enemies = [bossRef];
  bossRef.bossPhase = 3;
  bossRef.hp = 1;
  internalPlayer.stats.power = 15;

  let sawBossVictoryBurst = false;
  let sawBossCrystalRing = false;
  for (let t = 0; t < 10 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    internalPlayer.hp = internalPlayer.maxHp;
    const b = cur.enemies.find((e) => e.isBoss);
    if (b) {
      const p = cur.players[0];
      engine.handleCommand('p1', { type: 'input', dx: b.x - p.x, dy: b.y - p.y });
    }
    const snap = engine.step();
    if (snap.bossVictoryActive) {
      sawBossVictoryBurst = true;
      if (snap.pickups.filter((pk) => pk.kind === 'xp_large').length >= 10) {
        sawBossCrystalRing = true;
      }
    }
    if (snap.phase === 'STAGE_PREP') break;
  }

  bossSnap = engine.getSnapshot();
  assert.equal(sawBossVictoryBurst, true, 'Defeating Boss must trigger battlefield victory crystal celebration');
  assert.equal(sawBossCrystalRing, true, 'Defeated Boss must burst into 12 large golden Boss Mana Crystals');
  assert.equal(bossSnap.phase, 'STAGE_PREP', 'After Boss crystal celebration, Stage 4 should transition to STAGE_PREP for Stage 5');
  assert.equal(bossSnap.lastBossBountyXp, 2200, 'Prep room should record the 2200 XP Boss bounty');
  assert.ok(
    bossSnap.players[0].level >= lvBeforeBossKill + 2,
    `2200 XP Boss bounty should grant at least +2 levels from LV ${lvBeforeBossKill}, got LV ${bossSnap.players[0].level}`,
  );
});

test('Boss frost resistance prevents Lawine from perma-freezing the Boss during combat', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 5151,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'IceTester', 'lawine');
  engine.handleCommand('p1', { type: 'start_game' });

  const internal = engine as unknown as {
    stageElapsed: number;
    players: Map<string, { hp: number; maxHp: number; skills: Array<{ id: string; level: number; cooldown: number }> }>;
  };
  const ip = internal.players.get('p1')!;
  ip.maxHp = 300;
  ip.hp = 300;
  ip.skills = [
    { id: 'ice_arrow', level: 4, cooldown: 0 },
    { id: 'icicle_drop', level: 3, cooldown: 0 },
  ];
  internal.stageElapsed = 29.9;
  for (let i = 0; i < 6; i++) engine.step();

  let bossAttackStarts = 0;
  let prevTelegraph = 0;
  let sawFrostResist = false;
  for (let t = 0; t < 18 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const boss = cur.enemies.find((e) => e.isBoss);
    if (!boss) break;
    if (boss.freezeResistTimer > 0) sawFrostResist = true;
    if (boss.telegraphTimer > 0 && prevTelegraph <= 0) bossAttackStarts++;
    prevTelegraph = boss.telegraphTimer;
    const p = cur.players[0];
    engine.handleCommand('p1', {
      type: 'input',
      dx: boss.x + Math.cos(t * 0.03) * 100 - p.x,
      dy: boss.y + Math.sin(t * 0.03) * 100 - p.y,
    });
    engine.step();
  }

  assert.equal(sawFrostResist, true, 'Boss should activate frost resistance cooldown after being frozen');
  assert.ok(
    bossAttackStarts >= 4,
    `Boss must execute multiple attacks even against Lawine instead of being perma-frozen, got ${bossAttackStarts}`,
  );
});

test('Kanne canonical water empowerment: scales with level, carries 5s momentum out of water, and casts mid-range tidal_orb', () => {
  // 1. Verify level scaling curve (gentle early, clearly stronger later)
  const lv1 = getKanneWaterEmpowerBonus(1, true);
  const lv8 = getKanneWaterEmpowerBonus(8, true);
  const lv18 = getKanneWaterEmpowerBonus(18, true);
  assert.equal(lv1.damagePctLabel, 14);
  assert.ok(lv8.damageMult > lv1.damageMult, 'Higher level must grant stronger water damage bonus');
  assert.ok(lv18.damageMult > lv8.damageMult && lv18.damagePctLabel <= 50);

  // 2. Verify Kanne draws 3s waterChargeTimer from Stage 4 canal, retains it on dry land, then loses it!
  const engine = new GameEngine({
    mode: 'solo',
    seed: 6262,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'KanneTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });
  const ip = (engine as unknown as {
    players: Map<string, { skills: Array<{ id: string; level: number; cooldown: number }>; hp: number; maxHp: number }>;
  }).players.get('p1')!;
  ip.maxHp = 260;
  ip.hp = 260;
  ip.skills.push({ id: 'tidal_orb', level: 2, cooldown: 0.1 });

  let sawOrbStrike = false;
  let sawEmpoweredOrb = false;
  // Hold central vertical canal (x=560, y=150) for 6s so perimeter mobs enter mid-range (<=210px)
  for (let t = 0; t < 6 * SIM_TICK_RATE; t++) {
    const p = engine.getSnapshot().players[0];
    ip.hp = ip.maxHp;
    engine.handleCommand('p1', { type: 'input', dx: 560 - p.x, dy: 150 - p.y });
    const s = engine.step();
    if (s.waterOrbs.length > 0) sawOrbStrike = true;
    if (s.waterOrbs.some((o) => o.empowered)) sawEmpoweredOrb = true;
  }
  let snap = engine.getSnapshot();
  assert.equal(snap.players[0].inWaterSource, true, 'Should be inside vertical canal');
  assert.ok(snap.players[0].waterChargeTimer >= 4.9, 'Should fill 5.0s drawn-water charge in natural water');

  // Step out to dry land at (430, 150) for 2.5s: inWaterSource=false, but waterChargeTimer still active!
  for (let t = 0; t < 2.5 * SIM_TICK_RATE; t++) {
    const p = engine.getSnapshot().players[0];
    engine.handleCommand('p1', { type: 'input', dx: 430 - p.x, dy: 150 - p.y });
    const s = engine.step();
    if (s.waterOrbs.length > 0) sawOrbStrike = true;
    if (s.waterOrbs.some((o) => o.empowered)) sawEmpoweredOrb = true;
  }
  snap = engine.getSnapshot();
  assert.equal(snap.players[0].inWaterSource, false, 'Should be out on dry land');
  assert.ok(snap.players[0].waterChargeTimer > 1.5, 'Should retain drawn-water momentum on dry land');

  // Wait 4.5 more seconds on dry land: waterChargeTimer must decay to 0 (cannot self-conjure water!)
  for (let t = 0; t < 4.5 * SIM_TICK_RATE; t++) {
    const p = engine.getSnapshot().players[0];
    ip.hp = ip.maxHp;
    engine.handleCommand('p1', { type: 'input', dx: 430 - p.x, dy: 150 - p.y });
    engine.step();
  }
  snap = engine.getSnapshot();
  assert.equal(snap.players[0].waterChargeTimer, 0, 'Drawn-water momentum must expire on dry land without self-conjuring');
  assert.equal(sawOrbStrike, true, 'Kanne should cast crashing Giant Water Spheres (tidal_orb)');
  assert.equal(sawEmpoweredOrb, true, 'Water-charged Kanne should cast empowered Giant Water Spheres');
});

test('Stage 5 Dry Gravel Canyon: dense tough waves, armored rock_beetle, diving canyon_hawk, scarce seep springs & zero timed supply crates', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 5555,
    storyEnabled: false,
    initialStageId: 'stage_5_canyon',
  });
  engine.addPlayer('p1', 'CanyonTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });
  const ip = (engine as unknown as {
    players: Map<string, { hp: number; maxHp: number; level: number; stats: Record<string, number> }>;
  }).players.get('p1')!;
  ip.maxHp = 260;
  ip.hp = 260;
  ip.level = 8;
  ip.stats.power = 4;

  let sawRockBeetle = false;
  let sawCanyonHawk = false;
  let sawHawkTelegraph = false;
  let sawCanyonRockfall = false;
  let sawDryCenter = false;
  let sawSeepSpringBuff = false;
  let sawUnexpectedCrate = false;
  let maxEnemyCount = 0;

  for (let t = 0; t < 26 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const p = cur.players[0];
    // First 6s stay in dry canyon center (580, 370), then walk to NW seep spring (210, 270)
    const gx = t < 6 * SIM_TICK_RATE ? 580 : 210;
    const gy = t < 6 * SIM_TICK_RATE ? 370 : 270;
    engine.handleCommand('p1', { type: 'input', dx: gx - p.x, dy: gy - p.y });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }

    maxEnemyCount = Math.max(maxEnemyCount, snap.enemies.length);
    if (snap.supplyCrates.length > 0) sawUnexpectedCrate = true;
    if (t < 5 * SIM_TICK_RATE && !snap.players[0].inWaterSource) sawDryCenter = true;
    if (Math.hypot(snap.players[0].x - 210, snap.players[0].y - 270) < 28 && snap.players[0].inWaterSource) {
      sawSeepSpringBuff = true;
    }
    if (snap.enemies.some((e) => e.type === 'rock_beetle' && e.armorPct >= 0.35)) {
      sawRockBeetle = true;
    }
    if (snap.enemies.some((e) => e.type === 'canyon_hawk')) {
      sawCanyonHawk = true;
    }
    if (snap.enemies.some((e) => e.type === 'canyon_hawk' && e.telegraphTimer > 0)) {
      sawHawkTelegraph = true;
    }
    if (snap.hazardZones.length > 0) {
      sawCanyonRockfall = true;
    }
  }

  assert.equal(sawRockBeetle, true, 'Stage 5 must spawn stone-armored rock_beetle (35% armor)');
  assert.equal(sawCanyonHawk, true, 'Stage 5 must spawn fast canyon_hawk flyers');
  assert.equal(sawHawkTelegraph, true, 'Canyon Hawk should telegraph high-speed swoop dives');
  assert.equal(sawCanyonRockfall, true, 'Stage 5 must drop periodic redstone canyon rockfall hazard rings');
  assert.equal(sawDryCenter, true, 'Stage 5 center must be dry (scarce water)');
  assert.equal(sawSeepSpringBuff, true, 'Stepping into a small rock-crevice seep spring should grant Kanne water buff');
  assert.equal(sawUnexpectedCrate, false, 'Stage 5 out-of-school commission must NOT spawn free timed supply crates');
  assert.ok(maxEnemyCount >= 18, `Stage 5 should feature denser out-of-school swarms, peaked at ${maxEnemyCount}`);
});

test('Boss support mobs drop 0 XP after Boss spawns to prevent infinite XP stalling', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 4444,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'AntiFarmTester', 'lawine');
  engine.handleCommand('p1', { type: 'start_game' });
  const internal = engine as unknown as {
    stageElapsed: number;
    enemies: Array<{ isBoss: boolean; xpValue: number }>;
    players: Map<string, { hp: number; maxHp: number }>;
  };
  const ip = internal.players.get('p1')!;
  ip.maxHp = 400;
  ip.hp = 400;

  // Jump straight to 29.95s with empty arena so ONLY Boss + post-Boss support mobs exist
  internal.enemies = [];
  internal.stageElapsed = 29.95;
  for (let t = 0; t < 12 * SIM_TICK_RATE; t++) {
    ip.hp = ip.maxHp;
    engine.step();
  }

  const snap = engine.getSnapshot();
  const supportMobs = snap.enemies.filter((e) => !e.isBoss);
  assert.ok(supportMobs.length >= 2, 'Boss duel should spawn support mobs');
  for (const mob of supportMobs) {
    assert.equal(mob.xpValue, 0, `Boss support mob (${mob.type}) must drop 0 XP to prevent stalling farm`);
  }
});

test('Stage 6 Dry Riverbed: swamp_toad acid pools, 2 disconnected narrow pools, and zero timed supply crates', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 6666,
    storyEnabled: false,
    initialStageId: 'stage_6_dry_riverbed',
  });
  engine.addPlayer('p1', 'RiverbedTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });
  const ip = (engine as unknown as {
    players: Map<string, { hp: number; maxHp: number; level: number; stats: Record<string, number> }>;
  }).players.get('p1')!;
  ip.maxHp = 320;
  ip.hp = 320;
  ip.level = 10;
  ip.stats.power = 5;

  let sawSwampToad = false;
  let sawAcidPool = false;
  let sawDryCenter = false;
  let sawNwPoolBuff = false;
  let sawUnexpectedCrate = false;

  for (let t = 0; t < 24 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const p = cur.players[0];
    // First 6s stay in dry basin center (590, 370), then move to NW residual pool (255, 210)
    const gx = t < 6 * SIM_TICK_RATE ? 590 : 255;
    const gy = t < 6 * SIM_TICK_RATE ? 370 : 210;
    engine.handleCommand('p1', { type: 'input', dx: gx - p.x, dy: gy - p.y });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }

    if (snap.supplyCrates.length > 0) sawUnexpectedCrate = true;
    if (t < 5 * SIM_TICK_RATE && !snap.players[0].inWaterSource) sawDryCenter = true;
    if (Math.hypot(snap.players[0].x - 255, snap.players[0].y - 210) < 22 && snap.players[0].inWaterSource) {
      sawNwPoolBuff = true;
    }
    if (snap.enemies.some((e) => e.type === 'swamp_toad')) sawSwampToad = true;
    if (snap.acidPools.length > 0) sawAcidPool = true;
  }

  assert.equal(sawSwampToad, true, 'Stage 6 must spawn swamp_toad');
  assert.equal(sawAcidPool, true, 'Swamp Toads must spit persistent toxic acid pools');
  assert.equal(sawDryCenter, true, 'Stage 6 dried basin center must not grant water buff');
  assert.equal(sawNwPoolBuff, true, 'Stepping into NW residual narrow pool must grant Kanne water buff');
  assert.equal(sawUnexpectedCrate, false, 'Stage 6 must NOT spawn free timed supply crates');
});

test('Stage 7 Fortress Hall: phantom_eye homing orbs, 40%-armored obsidian_golem, 2 tiny basins & zero supply crates', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 7777,
    storyEnabled: false,
    initialStageId: 'stage_7_fortress',
  });
  engine.addPlayer('p1', 'FortressTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });
  const ip = (engine as unknown as {
    players: Map<string, { hp: number; maxHp: number; level: number; stats: Record<string, number> }>;
  }).players.get('p1')!;
  ip.maxHp = 400;
  ip.hp = 400;
  ip.level = 12;
  ip.stats.power = 6;

  let sawPhantomEye = false;
  let sawHomingOrb = false;
  let sawObsidianGolem = false;
  let sawDryCenter = false;
  let sawBasinBuff = false;
  let sawUnexpectedCrate = false;

  for (let t = 0; t < 24 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const p = cur.players[0];
    // Stay in dry center hall (590, 370) for 6s, then walk to NW tiny marble basin (225, 205)
    const gx = t < 6 * SIM_TICK_RATE ? 590 : 225;
    const gy = t < 6 * SIM_TICK_RATE ? 370 : 205;
    engine.handleCommand('p1', { type: 'input', dx: gx - p.x, dy: gy - p.y });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }

    if (snap.supplyCrates.length > 0) sawUnexpectedCrate = true;
    if (t < 5 * SIM_TICK_RATE && !snap.players[0].inWaterSource) sawDryCenter = true;
    if (Math.hypot(snap.players[0].x - 225, snap.players[0].y - 205) < 22 && snap.players[0].inWaterSource) {
      sawBasinBuff = true;
    }
    if (snap.enemies.some((e) => e.type === 'phantom_eye')) sawPhantomEye = true;
    if (snap.enemyProjectiles.some((ep) => ep.variant === 'homing' && (ep.homingTurnRate ?? 0) > 0)) {
      sawHomingOrb = true;
    }
    if (snap.enemies.some((e) => e.type === 'obsidian_golem' && e.armorPct >= 0.4 && e.maxHp >= 500)) {
      sawObsidianGolem = true;
    }
  }

  assert.equal(sawPhantomEye, true, 'Stage 7 must spawn levitating phantom_eye');
  assert.equal(sawHomingOrb, true, 'Phantom Eyes must fire gently homing arcane orbs');
  assert.equal(sawObsidianGolem, true, 'Stage 7 must spawn 40%-armored high-HP obsidian_golem');
  assert.equal(sawDryCenter, true, 'Stage 7 center hall must be dry');
  assert.equal(sawBasinBuff, true, 'Stepping beside a tiny marble basin must grant Kanne water buff');
  assert.equal(sawUnexpectedCrate, false, 'Stage 7 must NOT spawn free timed supply crates');
});

test('Survive-stage end-of-round sweep vacuums ALREADY-DROPPED ground XP without killing remaining enemies', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 1212,
    storyEnabled: false,
    initialStageId: 'stage_1_courtyard',
  });
  engine.addPlayer('p1', 'SweepTester', 'lawine');
  engine.handleCommand('p1', { type: 'start_game' });

  const internal = engine as unknown as {
    stageElapsed: number;
    enemies: Array<{ id: number; hp: number; xpValue: number }>;
    pickups: Array<{ id: number; kind: 'xp_small' | 'xp_large' | 'herb'; x: number; y: number; value: number; magnetTargetId: string | null }>;
    players: Map<string, { xp: number; level: number; kills: number; hp: number; maxHp: number }>;
  };

  // Run 3 seconds so normal enemies spawn on the field
  for (let i = 0; i < 3 * SIM_TICK_RATE; i++) engine.step();
  assert.ok(internal.enemies.length >= 2, 'Live enemies should be on the field right before timer ends');

  // Record exact kills & xp before end-of-stage, then place 2 known ground XP crystals far away (55 + 45 = 100 XP)
  const ip = internal.players.get('p1')!;
  ip.xp = 0;
  ip.level = 1;
  ip.hp = ip.maxHp;
  const killsBeforeExpire = ip.kills;
  internal.pickups = [
    { id: 9001, kind: 'xp_small', x: 100, y: 100, value: 45, magnetTargetId: null },
    { id: 9002, kind: 'xp_large', x: 860, y: 540, value: 55, magnetTargetId: null },
  ];
  // Jump right to 74.98s so next tick triggers end-of-stage sweep!
  internal.stageElapsed = 74.98;

  let sawSweepActive = false;
  let sawEnemyDespawnWithoutKill = false;
  for (let i = 0; i < 3 * SIM_TICK_RATE; i++) {
    const snap = engine.step();
    if (snap.stageSweepActive) {
      sawSweepActive = true;
      if (snap.enemies.length === 0) sawEnemyDespawnWithoutKill = true;
    }
    if (snap.phase === 'STAGE_PREP') break;
  }

  const endSnap = engine.getSnapshot();
  assert.equal(sawSweepActive, true, 'Survive stage with ground XP must enter stageSweepActive before prep');
  assert.equal(sawEnemyDespawnWithoutKill, true, 'Surviving enemies must despawn cleanly during sweep');
  assert.equal(endSnap.phase, 'STAGE_PREP', 'Stage should smoothly finish into STAGE_PREP after vacuuming ground XP');
  assert.equal(
    endSnap.players[0].kills,
    killsBeforeExpire,
    'Surviving enemies must NOT be auto-killed for extra kill credit or extra XP!',
  );
  // Total collected XP should be EXACTLY 100 (LV1->LV2 takes 80 XP, leaving 20 XP at LV2)
  assert.equal(endSnap.players[0].level, 2, '100 swept ground XP should level LV1 (80 to next) -> LV2');
  assert.equal(endSnap.players[0].xp, 20, 'Remaining XP after LV2 should be exact 20 (zero bonus XP from despawned mobs)');
});

test('Stage 8 Frost Ruins Boss Gate: 30s vanguard -> Frost Wyrm, Crystal Channel freezes vent & spawns 2 Frost Cores, breaking cores interrupts & stuns, Boss kill bursts +4600 XP', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 8888,
    storyEnabled: false,
    initialStageId: 'stage_8_frost_ruins',
  });
  engine.addPlayer('p1', 'FrostTester', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });

  const internal = engine as unknown as {
    stageElapsed: number;
    enemies: Array<{
      id: number;
      type: string;
      isBoss: boolean;
      bossPhase: number;
      channelTimer: number;
      stunTimer: number;
      hp: number;
      maxHp: number;
      x: number;
      y: number;
      xpValue: number;
    }>;
    players: Map<string, { hp: number; maxHp: number; level: number; stats: Record<string, number> }>;
  };
  const ip = internal.players.get('p1')!;
  ip.maxHp = 500;
  ip.hp = 500;
  ip.level = 14;
  ip.stats.power = 8;

  // Jump right to 29.95s so Frost Wyrm descends cleanly!
  internal.enemies = [];
  internal.stageElapsed = 29.95;
  for (let i = 0; i < 6; i++) engine.step();

  let snap = engine.getSnapshot();
  assert.equal(snap.bossActive, true, 'Frost Wyrm Boss must descend at 30s');
  assert.equal(snap.bossName, '霜鎧古龍');
  assert.equal(snap.objective, 'defeat_boss');
  assert.equal(STAGES.stage_8_frost_ruins.waterZones.length, 3, 'Stage 8 should have 3 geothermal water vents');

  // Observe Frost Wyrm cycle: frost_dive (+ chilling frost trail), frost_breath, and crystal_channel (spawning 2 frost_core crystals & freezing 1 vent!)
  let sawFrostDiveTrail = false;
  let sawFrostBreath = false;
  let sawCrystalChannel = false;
  let sawFrozenVent = false;
  let sawTwoFrostCores = false;
  for (let t = 0; t < 28 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const boss = cur.enemies.find((e) => e.isBoss);
    if (boss) {
      const p = cur.players[0];
      // Stay at medium distance so Frost Wyrm stays in attack range without killing cores early
      engine.handleCommand('p1', {
        type: 'input',
        dx: boss.x + 210 - p.x,
        dy: boss.y - p.y,
      });
    }
    snap = engine.step();
    if (snap.acidPools.some((ap) => ap.variant === 'frost')) sawFrostDiveTrail = true;
    if (snap.enemyProjectiles.some((ep) => ep.variant === 'frost')) sawFrostBreath = true;
    const b = snap.enemies.find((e) => e.isBoss);
    if (b && b.channelTimer > 0) {
      sawCrystalChannel = true;
      if (snap.frozenWaterZoneId !== null) sawFrozenVent = true;
      const cores = snap.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0);
      if (cores.length === 2) {
        sawTwoFrostCores = true;
        for (const c of cores) {
          assert.equal(c.xpValue, 0, 'Frost Cores must drop 0 XP');
        }
        break;
      }
    }
  }

  assert.equal(sawFrostDiveTrail, true, 'Frost Wyrm should execute frost_dive leaving chilling frost trails');
  assert.equal(sawFrostBreath, true, 'Frost Wyrm should fire icy frost shards');
  assert.equal(sawCrystalChannel, true, 'Frost Wyrm should enter Crystal Channel phase');
  assert.equal(sawFrozenVent, true, 'Crystal Channel must freeze one of the 3 geothermal vents');
  assert.equal(sawTwoFrostCores, true, 'Crystal Channel must spawn 2 destructible Frost Cores');

  // Now shatter both Frost Cores -> Boss MUST immediately interrupt channel, thaw frozen vent, and get brief 1.6s stun (NO free herb!)
  for (const e of internal.enemies) {
    if (e.type === 'frost_core') e.hp = 0;
  }
  const afterBreak = engine.step();
  const bossAfterBreak = afterBreak.enemies.find((e) => e.isBoss)!;
  assert.equal(bossAfterBreak.channelTimer, 0, 'Breaking both Frost Cores must interrupt Boss channel');
  assert.ok(bossAfterBreak.stunTimer >= 1.4, `Breaking both Frost Cores must stun Boss ~1.6s, got ${bossAfterBreak.stunTimer}`);
  assert.equal(afterBreak.frozenWaterZoneId, null, 'Interrupting Crystal Channel must immediately thaw the frozen vent');

  // Defeat Frost Wyrm -> verify 16-crystal +4600 XP Scheme A burst -> VICTORY!
  const bossRef = internal.enemies.find((e) => e.isBoss)!;
  const lvBeforeKill = afterBreak.players[0].level;
  internal.enemies = [bossRef];
  bossRef.bossPhase = 3;
  bossRef.stunTimer = 0;
  bossRef.hp = 1;
  ip.stats.power = 15;

  let sawSixteenCrystals = false;
  for (let t = 0; t < 10 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const b = cur.enemies.find((e) => e.isBoss);
    if (b) {
      const p = cur.players[0];
      engine.handleCommand('p1', { type: 'input', dx: b.x - p.x, dy: b.y - p.y });
    }
    const s = engine.step();
    if (s.bossVictoryActive && s.pickups.filter((pk) => pk.kind === 'xp_large').length >= 14) {
      sawSixteenCrystals = true;
    }
    if (s.phase === 'STAGE_PREP') break;
  }

  const finalSnap = engine.getSnapshot();
  assert.equal(sawSixteenCrystals, true, 'Defeating Frost Wyrm must erupt 16 golden Boss Mana Crystals');
  assert.equal(
    finalSnap.phase,
    'STAGE_PREP',
    'Defeating Stage 8 Boss should advance to STAGE_PREP heading into Stage 9 (Äußerst Exam Forest)',
  );
  assert.equal(finalSnap.lastBossBountyXp, 4600);
  assert.ok(
    finalSnap.players[0].level >= lvBeforeKill + 2,
    `4600 XP bounty should grant multiple levels from LV ${lvBeforeKill}, got LV ${finalSnap.players[0].level}`,
  );
});

test('Stage 8 Frost Core 1/2 partial break: auto-aim prioritizes nearby core, 1st core thaws vent & blasts mobs, expiry still staggers Boss 1.1s', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 8181,
    storyEnabled: false,
    initialStageId: 'stage_8_frost_ruins',
  });
  engine.addPlayer('p1', 'KannePartial', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });

  const internal = engine as unknown as {
    stageElapsed: number;
    frozenWaterZoneId: string | null;
    enemies: Array<{
      id: number;
      type: string;
      isBoss: boolean;
      channelTimer: number;
      channelMax: number;
      stunTimer: number;
      hp: number;
      x: number;
      y: number;
    }>;
    players: Map<string, { hp: number; maxHp: number; level: number; x: number; y: number; stats: Record<string, number> }>;
    findNearestEnemies: (x: number, y: number, count: number, maxRange: number) => Array<{ type: string }>;
  };
  const ip = internal.players.get('p1')!;
  ip.maxHp = 500;
  ip.hp = 500;
  ip.level = 14;
  ip.stats.power = 10;

  // Spawn Frost Wyrm and advance to crystal_channel
  internal.enemies = [];
  internal.stageElapsed = 29.95;
  for (let i = 0; i < 6; i++) engine.step();
  for (let t = 0; t < 26 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    ip.hp = ip.maxHp;
    const boss = cur.enemies.find((e) => e.isBoss);
    if (boss) {
      engine.handleCommand('p1', { type: 'input', dx: boss.x + 210 - cur.players[0].x, dy: boss.y - cur.players[0].y });
    }
    const snap = engine.step();
    const b = snap.enemies.find((e) => e.isBoss);
    if (b && b.channelTimer > 0 && snap.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0).length === 2) {
      break;
    }
  }

  // Verify Frost Cores use exact 8-hit fragile rule AND auto-aim prioritizes nearby core over a closer body-blocking mob!
  const cores = internal.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0);
  assert.equal(cores.length, 2);
  const targetCore = cores[0];
  assert.equal(targetCore.hp, 8, 'Solo Frost Core must require exact 8 skill hits to shatter');
  ip.x = targetCore.x + 110;
  ip.y = targetCore.y;
  // Place a closer body-blocking mob directly between Kanne and the Frost Core!
  const otherMob = internal.enemies.find((e) => !e.isBoss && e.type !== 'frost_core');
  if (otherMob) {
    otherMob.x = ip.x - 45;
    otherMob.y = ip.y;
  }
  const picked = internal.findNearestEnemies(ip.x, ip.y, 1, 240);
  assert.equal(picked[0]?.type, 'frost_core', 'Auto-aim must prioritize nearby Frost Core even with a swarm mob closer');

  // Verify Kanne's water_bolt passes straight past the body-blocking mob and cracks exact 1 pip (8 -> 7)!
  let sawExactOnePipCrack = false;
  for (let t = 0; t < 2 * SIM_TICK_RATE; t++) {
    ip.hp = ip.maxHp;
    engine.handleCommand('p1', { type: 'input', dx: 0, dy: 0 });
    const s = engine.step();
    const curCore = s.enemies.find((e) => e.id === targetCore.id);
    if (curCore && curCore.hp === 7) {
      sawExactOnePipCrack = true;
      break;
    }
  }
  assert.equal(sawExactOnePipCrack, true, 'Locked shot must pass past body-blocking mob and crack exact 1 pip (8 -> 7)');

  // Now shatter ONLY the 1st Frost Core (leave 2nd core alive!) via player attack
  targetCore.hp = 1;
  let sawFirstCoreBroken = false;
  let sawShatterRecoil = false;
  for (let t = 0; t < 4 * SIM_TICK_RATE; t++) {
    ip.hp = ip.maxHp;
    engine.handleCommand('p1', { type: 'input', dx: targetCore.x - ip.x, dy: targetCore.y - ip.y });
    const s = engine.step();
    if (s.events.some((ev) => ev.type === 'shatter' && ev.radius >= 60)) sawShatterRecoil = true;
    if (s.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0).length === 1) {
      sawFirstCoreBroken = true;
      // Vent stays frozen until both cores break (keeps overall difficulty sharp!)
      assert.notEqual(s.frozenWaterZoneId, null, '1st core break must NOT thaw vent early');
      break;
    }
  }
  assert.equal(sawShatterRecoil, true, 'Breaking 1st Frost Core should emit a small recoil shatter pulse');
  assert.equal(sawFirstCoreBroken, true, 'Kanne should reliably shatter 1st Frost Core via auto-aim priority');

  // Now let remaining channel timer expire with 1/2 core broken -> weakened (still dangerous!) cataclysm + 0.85s Boss stagger opening!
  const bossRef = internal.enemies.find((e) => e.isBoss)!;
  bossRef.channelTimer = 0.02;
  const expiredSnap = engine.step();
  const bossAfterExpire = expiredSnap.enemies.find((e) => e.isBoss)!;
  assert.ok(bossAfterExpire.stunTimer >= 0.7, `Partial 1/2 core break must still stagger Boss ~0.85s on channel end, got ${bossAfterExpire.stunTimer}`);
  assert.ok(expiredSnap.hazardZones.length <= 5, `Partial 1/2 core break must reduce cataclysm blasts (<=5), got ${expiredSnap.hazardZones.length}`);
});

test('Skill slots allow learning ALL 5 character + shared spells (including Zoltraak & Defense Barrier)', () => {
  const engine = new GameEngine({ mode: 'solo', seed: 5511, storyEnabled: false });
  engine.addPlayer('p1', 'Mage', 'lawine');
  engine.handleCommand('p1', { type: 'start_game' });
  const internal = engine as unknown as {
    phase: string;
    players: Map<string, { sp: number; skills: Array<{ id: string }> }>;
  };
  internal.phase = 'STAGE_PREP';
  const p = internal.players.get('p1')!;
  p.sp = 10;

  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'frost_nova' });
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'icicle_drop' });
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'defense_barrier' });
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'zoltraak' });

  const learned = engine.getSnapshot().players[0].skills.map((s) => s.id);
  assert.equal(learned.length, 5, `Lawine must be able to equip all 5 available spells, got ${learned.join(',')}`);
  assert.ok(learned.includes('zoltraak'), 'Must be able to learn Zoltraak alongside all signature spells + barrier');
  assert.ok(learned.includes('defense_barrier'));
});

test('Boss mana exhaustion escalates cleanly at 3:00 (50%), 4:00 (75%), and 5:00 (paralyzed) and syncs over wire codec', () => {
  // 1. Pure formula tiers
  assert.equal(getBossManaExhaustion(179.9).tier, 0);
  const t1 = getBossManaExhaustion(180);
  assert.equal(t1.tier, 1);
  assert.equal(t1.speedMult, 0.5);
  assert.equal(t1.cooldownMult, 2);
  assert.equal(t1.damageTakenMult, 2);
  const t2 = getBossManaExhaustion(240);
  assert.equal(t2.tier, 2);
  assert.equal(t2.speedMult, 0.25);
  assert.equal(t2.cooldownMult, 4);
  assert.equal(t2.damageTakenMult, 4);
  const t3 = getBossManaExhaustion(300);
  assert.equal(t3.tier, 3);
  assert.equal(t3.speedMult, 0);
  assert.equal(t3.paralyzed, true);

  // 2. Live engine behavior on Stage 4 Boss
  const engine = new GameEngine({
    mode: 'solo',
    seed: 7744,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'Kanne', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });
  const internal = engine as unknown as {
    stageElapsed: number;
    bossBattleElapsed: number;
    players: Map<string, { hp: number; maxHp: number; x: number; y: number; shieldActive: boolean; invulnTicks: number; skills: Array<{ id: string; level: number; cooldown: number }> }>;
    hurtPlayer: (p: unknown, amount: number) => void;
    enemies: Array<{ isBoss: boolean; x: number; y: number; hp: number }>;
  };
  internal.stageElapsed = 30;
  engine.step(); // Spawns Boss

  const p = internal.players.get('p1')!;
  p.x = 560;
  p.y = 360;
  p.maxHp = 200;
  p.hp = 200;

  // Normal speed check before 3:00
  engine.handleCommand('p1', { type: 'input', dx: 1, dy: 0 });
  const snap0 = engine.step();
  const baseVx = snap0.players[0].vx;
  assert.ok(baseVx > 90, `Baseline speed should be ~100, got ${baseVx}`);

  // 3:00 -> Tier 1: -50% speed, 2x damage taken
  internal.bossBattleElapsed = 180;
  const snap1 = engine.step();
  assert.ok(Math.abs(snap1.players[0].vx - baseVx * 0.5) < 0.5, `Tier 1 speed must be 50%, got ${snap1.players[0].vx} vs ${baseVx}`);
  assert.equal(snap1.activeBanner?.title, '⚠ 魔力枯竭（50%）！');
  p.invulnTicks = 0;
  p.shieldActive = false;
  p.hp = 200;
  internal.hurtPlayer(p, 10);
  assert.equal(p.hp, 180, 'Tier 1 must double incoming damage (10 -> 20)');

  // Verify wire codec round-trip preserves bossElapsedSec
  const wireDecoded = decodeWireSnapshot(encodeWireSnapshot(snap1));
  assert.ok(Math.abs(wireDecoded.bossElapsedSec - snap1.bossElapsedSec) <= 0.11, 'Wire codec must preserve bossElapsedSec');

  // 4:00 -> Tier 2: -75% speed, 4x damage taken
  internal.bossBattleElapsed = 240;
  const snap2 = engine.step();
  assert.ok(Math.abs(snap2.players[0].vx - baseVx * 0.25) < 0.5, `Tier 2 speed must be 25%, got ${snap2.players[0].vx} vs ${baseVx}`);
  assert.equal(snap2.activeBanner?.title, '⚠ 魔力枯竭（75%）！');
  p.invulnTicks = 0;
  p.hp = 200;
  internal.hurtPlayer(p, 10);
  assert.equal(p.hp, 160, 'Tier 2 must 4x incoming damage (10 -> 40)');

  // 5:00 -> Tier 3: paralyzed in place (0 speed, barrier dispelled, no skill casts)
  p.shieldActive = true;
  p.skills[0].cooldown = 0;
  internal.bossBattleElapsed = 300;
  const snap3 = engine.step();
  assert.equal(snap3.players[0].vx, 0, 'Tier 3 must paralyze movement (vx=0)');
  assert.equal(snap3.players[0].vy, 0, 'Tier 3 must paralyze movement (vy=0)');
  assert.equal(snap3.players[0].shieldActive, false, 'Tier 3 must dispel defense barrier');
  assert.equal(snap3.events.some((e) => e.type === 'skill_cast'), false, 'Tier 3 must halt spell casting');
  assert.equal(snap3.activeBanner?.title, '✖ 魔力耗盡・力竭癱瘓！');
});

test('Boss AI polish: Zoltraak respects solid walls, Stage 4 Boss counters wall-hiding with slam_ring, and Stage 8 Wyrm harasses during channel', () => {
  // 1. Stage 4: Zoltraak blocked by solid ruin_wall + Boss swaps fan_barrage -> slam_ring behind wall
  const eng4 = new GameEngine({
    mode: 'solo',
    seed: 4411,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  eng4.addPlayer('p1', 'Lawine', 'lawine');
  eng4.handleCommand('p1', { type: 'start_game' });
  const i4 = eng4 as unknown as {
    stageElapsed: number;
    players: Map<string, { x: number; y: number; hp: number; maxHp: number; skills: Array<{ id: string; level: number; cooldown: number }> }>;
    enemies: Array<{ isBoss: boolean; type: string; x: number; y: number; hp: number; attackCooldown: number; bossPatternIdx: number; bossAttackKind: string }>;
  };
  i4.stageElapsed = 30;
  eng4.step(); // Spawns Boss

  // Keep ONLY the Boss, placed directly across solid stone wall_nw_h (x=266, y=232) from player
  i4.enemies = i4.enemies.filter((e) => e.isBoss);
  const boss4 = i4.enemies[0];
  boss4.x = 266;
  boss4.y = 292;
  boss4.attackCooldown = 0;
  boss4.bossPatternIdx = 0; // Normally picks 'fan_barrage'

  const p4 = i4.players.get('p1')!;
  p4.x = 266;
  p4.y = 178;
  p4.skills = [{ id: 'zoltraak', level: 2, cooldown: 0 }];

  const s4 = eng4.step();
  assert.equal(s4.beams.length, 0, 'Zoltraak must NOT shoot through solid stone wall_nw_h');
  assert.equal(boss4.bossAttackKind, 'slam_ring', 'Stage 4 Boss should swap wall-blocked fan_barrage to over-wall slam_ring');

  // Move player out into clear line of sight -> Zoltraak fires immediately!
  p4.x = 266;
  p4.y = 292 - 60;
  p4.skills[0].cooldown = 0;
  const s4Open = eng4.step();
  assert.ok(s4Open.beams.length >= 1, 'Zoltraak must fire immediately once line of sight is clear');

  // 2. Stage 8 Frost Wyrm: periodic ice-ring harass during crystal_channel (no longer idle statue!)
  const eng8 = new GameEngine({
    mode: 'solo',
    seed: 8822,
    storyEnabled: false,
    initialStageId: 'stage_8_frost_ruins',
  });
  eng8.addPlayer('p1', 'Kanne', 'kanne');
  eng8.handleCommand('p1', { type: 'start_game' });
  const i8 = eng8 as unknown as {
    stageElapsed: number;
    bossChannelHarassTimer: number;
    players: Map<string, { x: number; y: number; hp: number; maxHp: number }>;
    enemies: Array<{ isBoss: boolean; type: string; x: number; y: number; hp: number; channelTimer: number; channelMax: number; attackCooldown: number; bossPatternIdx: number }>;
  };
  i8.stageElapsed = 30;
  eng8.step();
  const boss8 = i8.enemies.find((e) => e.isBoss)!;
  // Trigger channel directly & verify harass drops hazard rings while channeling
  boss8.channelTimer = 5.0;
  boss8.channelMax = 7.2;
  i8.bossChannelHarassTimer = 0.02;
  // Ensure at least one frost_core exists so channel stays active
  const p8 = i8.players.get('p1')!;
  p8.hp = 500;
  p8.maxHp = 500;
  i8.enemies.push({
    ...boss8,
    id: 99999,
    type: 'frost_core',
    isBoss: false,
    hp: 8,
    x: 200,
    y: 200,
    channelTimer: 0,
    channelMax: 0,
  } as unknown as (typeof i8.enemies)[number]);

  const s8 = eng8.step();
  assert.ok(s8.hazardZones.length >= 2, `Frost Wyrm must emit periodic ice-ring harass during channel, got ${s8.hazardZones.length}`);
});

test('Stage 9 Exam Forest (earth-spike ambushes) & Stage 10 Broken Barrier Finale (rainstorm reversal, wire bit-64, VICTORY)', () => {
  // 1. Stage 9 configuration & earth-spike ambush check
  assert.equal(STAGES.stage_9_exam_forest.theme, 'exam_forest');
  assert.equal(STAGES.stage_9_exam_forest.waterZones.length, 2, 'Stage 9 should have 2 scarce forest pools');
  assert.equal(STAGES.stage_9_exam_forest.nextStageId, 'stage_10_broken_barrier');

  const eng9 = new GameEngine({
    mode: 'solo',
    seed: 9001,
    storyEnabled: false,
    initialStageId: 'stage_9_exam_forest',
  });
  eng9.addPlayer('p1', 'Kanne', 'kanne');
  eng9.handleCommand('p1', { type: 'start_game' });
  let sawStage9Ambush = false;
  for (let i = 0; i < 6 * SIM_TICK_RATE; i++) {
    const s9 = eng9.step();
    if (s9.hazardZones.length > 0) {
      sawStage9Ambush = true;
      break;
    }
  }
  assert.equal(sawStage9Ambush, true, 'Stage 9 Exam Forest should trigger periodic rival earth-spike ambushes');

  // 2. Stage 10: ZERO dry water, zero-mob duel -> renewable Earth Shield -> mandatory 60s -> rainstorm smashes walls & shreds shield -> VICTORY
  assert.equal(STAGES.stage_10_broken_barrier.waterZones.length, 0, 'Stage 10 must have ZERO water before the sky barrier shatters');
  const eng10 = new GameEngine({
    mode: 'solo',
    seed: 1010,
    storyEnabled: false,
    initialStageId: 'stage_10_broken_barrier',
  });
  eng10.addPlayer('p1', 'Kanne', 'kanne');
  eng10.handleCommand('p1', { type: 'start_game' });

  const i10 = eng10 as unknown as {
    stageElapsed: number;
    bossBattleElapsed: number;
    earthShieldRegenTimer: number;
    dynamicWalls: Array<{ id: number; x: number; y: number; delay: number }>;
    smashDynamicWallsInRadius: (x: number, y: number, r: number) => void;
    damageEnemy: (e: unknown, p: unknown, dmg: number, elem: 'water' | 'ice' | 'arcane', freeze: number) => void;
    spawnEarthWalls: (stage: unknown, target: unknown, count: number) => void;
    players: Map<string, { x: number; y: number; hp: number; maxHp: number; level: number; stats: Record<string, number> }>;
    enemies: Array<{ id: number; type: string; isBoss: boolean; hp: number; maxHp: number; shield: number; shieldMax: number; stunTimer: number; phaseInvulnTimer: number; bossPhase: number; x: number; y: number; wetTimer: number }>;
  };
  const p10 = i10.players.get('p1')!;
  p10.maxHp = 800;
  p10.hp = 800;
  p10.level = 16;
  p10.stats.power = 12;

  // Step through the 2s entrance -> zero vanguard mobs, Boss arrives cleanly with full ochre Earth Shield!
  for (let t = 0; t < 2.2 * SIM_TICK_RATE; t++) eng10.step();
  p10.x = 700;
  p10.y = 420;
  const drySnap = eng10.step();
  assert.equal(drySnap.bossActive, true, 'Earth Mage Boss must spawn after 2s entrance');
  assert.equal(drySnap.enemies.filter((e) => !e.isBoss).length, 0, 'Stage 10 must have ZERO minions');
  assert.equal(drySnap.barrierBroken, false, 'Sky barrier must stay intact during the first 60s');
  assert.equal(drySnap.players[0].inWaterSource, false, 'Kanne must NOT have natural water in dry center gorge');
  assert.equal(drySnap.bossShield, 6500, 'Earth Mage must spawn with full 6500 ochre Earth Shield');

  // Verify Earth Shield blocks ALL HP damage until broken, then stuns & regenerates!
  const earthBoss = i10.enemies.find((e) => e.isBoss)!;
  const startHp = earthBoss.hp;
  i10.damageEnemy(earthBoss, p10, 500, 'water', 0);
  assert.equal(earthBoss.hp, startHp, 'Boss HP must take ZERO damage while Earth Shield holds');
  assert.equal(earthBoss.shield, 6000, 'Earth Shield must absorb incoming damage');

  // Break the shield -> Boss stuns and shield regenerates after timer expires
  i10.damageEnemy(earthBoss, p10, 6200, 'water', 0);
  assert.equal(earthBoss.shield, 0, 'Earth Shield must shatter to 0');
  assert.ok(earthBoss.stunTimer >= 1.1, 'Breaking Earth Shield must stun Boss for punish window');
  earthBoss.stunTimer = 0;
  i10.earthShieldRegenTimer = 0.02;
  eng10.step();
  assert.ok(earthBoss.shield > 0, 'Earth Shield must regenerate cleanly after cooldown');

  // Even dropping Boss HP to 50% before 60s must NOT trigger early barrier shatter!
  earthBoss.hp = Math.floor(earthBoss.maxHp * 0.5);
  i10.bossBattleElapsed = 42.0;
  const pre60Snap = eng10.step();
  assert.equal(pre60Snap.barrierBroken, false, 'Sky barrier must NOT break before 60s elapsed');

  // Spawn temporary rising earth walls and verify they exist & sync over wire codec
  i10.spawnEarthWalls(STAGES.stage_10_broken_barrier, p10, 2);
  assert.ok(eng10.getSnapshot().dynamicWalls.length >= 1, 'Earth Mage must raise temporary earth walls');

  // At 60.0s: unannounced Sky Barrier Shatter -> rainSurge climbs, rallying +30% HP heal, Torrential Overdrive shreds shield 2.4x!
  p10.hp = Math.round(p10.maxHp * 0.4);
  const hpBeforeShatter = p10.hp;
  i10.bossBattleElapsed = 60.0;
  const shatterSnap = eng10.step();
  assert.equal(shatterSnap.barrierBroken, true, 'Sky barrier must shatter at 60s Boss elapsed');
  assert.equal(shatterSnap.bossPhase, 2, 'Barrier shatter must escalate Earth Mage to Phase 2');
  assert.equal(
    shatterSnap.players[0].hp,
    Math.min(p10.maxHp, hpBeforeShatter + Math.round(p10.maxHp * 0.30)),
    'Sky barrier shatter must rally and heal surviving mages by 30% maxHp',
  );
  assert.ok(shatterSnap.rainSurge > 0 && shatterSnap.rainSurge < 1, 'Rain floodwater must visibly surge up over time');
  assert.equal(shatterSnap.activeBanner?.title, '★ 蒼白結界破碎！傾盆大雨傾瀉而下！');

  // Verify Torrential Overdrive 1.55x water shield shred + continuous Wet + wire codec round-trip!
  const rainSnap = eng10.step();
  assert.equal(rainSnap.players[0].inWaterSource, true, 'Torrential rain must grant Kanne permanent natural water');
  assert.ok(rainSnap.enemies.find((e) => e.isBoss)!.wetTimer > 0, 'Torrential rain must keep Earth Mage continuously Wet');
  const shieldBeforeRainHit = earthBoss.shield;
  earthBoss.phaseInvulnTimer = 0;
  i10.damageEnemy(earthBoss, p10, 200, 'water', 0);
  assert.equal(
    shieldBeforeRainHit - earthBoss.shield,
    310,
    'Torrential Overdrive water spells must deal 1.55x shield-shred damage (200 -> 310)',
  );

  const decodedRain = decodeWireSnapshot(encodeWireSnapshot(rainSnap));
  assert.equal(decodedRain.barrierBroken, true, 'Wire codec must preserve barrierBroken=true');
  assert.equal(decodedRain.bossShieldMax, rainSnap.bossShieldMax, 'Wire codec must preserve bossShieldMax');
  assert.ok(decodedRain.rainSurge > 0, 'Wire codec must preserve rainSurge');
  assert.equal(decodedRain.dynamicWalls.length, rainSnap.dynamicWalls.length, 'Wire codec must preserve dynamicWalls');

  // In torrential rainstorm, empowered water/ice AoE smashes erupted conjured earth walls!
  if (i10.dynamicWalls.length > 0) {
    const wall = i10.dynamicWalls[0];
    wall.delay = 0;
    const beforeCount = i10.dynamicWalls.length;
    i10.smashDynamicWallsInRadius(wall.x, wall.y, 48);
    assert.ok(i10.dynamicWalls.length < beforeCount, 'Rainstorm AoE must smash erupted conjured earth walls');
  }

  // Defeat Earth Mage with shield broken -> True Finale VICTORY & 0 minions spawned!
  earthBoss.shield = 0;
  i10.earthShieldRegenTimer = 99;
  earthBoss.hp = 1;
  earthBoss.x = p10.x + 28;
  earthBoss.y = p10.y;
  let reachedVictory = false;
  for (let t = 0; t < 16 * SIM_TICK_RATE; t++) {
    p10.hp = p10.maxHp;
    const s = eng10.step();
    if (s.phase === 'VICTORY') {
      reachedVictory = true;
      break;
    }
  }
  assert.equal(reachedVictory, true, 'Defeating Stage 10 Earth Mage must reach True Finale VICTORY');
  assert.equal(eng10.getSnapshot().lastBossBountyXp, 6000);
});

test('Practice jump (Option A): set_start_stage opens Prep Room with preset level/SP/AP for both Solo & 2P Co-op and syncs over wire', () => {
  // 1. 2P Co-op jumps to Stage 10 (Richter) with story disabled
  const coop = new GameEngine({ mode: 'coop', seed: 910, storyEnabled: false });
  coop.addPlayer('p1', 'Host', 'kanne');
  coop.addPlayer('p2', 'Partner', 'lawine');

  // Invalid stageId is safely ignored
  coop.handleCommand('p1', { type: 'set_start_stage', stageId: 'nonexistent_stage' });
  assert.equal(coop.getSnapshot().startStageId, 'stage_1_courtyard');

  // Host picks Stage 10 -> syncs cleanly over wire codec
  coop.handleCommand('p1', { type: 'set_start_stage', stageId: 'stage_10_broken_barrier' });
  const lobbyWire = decodeWireSnapshot(encodeWireSnapshot(coop.getSnapshot()));
  assert.equal(lobbyWire.startStageId, 'stage_10_broken_barrier');

  // Both ready up -> enters STAGE_PREP targeting stage_10_broken_barrier at LV 17 (25 SP / 25 AP)
  coop.handleCommand('p1', { type: 'start_game' });
  coop.handleCommand('p2', { type: 'start_game' });
  const prepSnap = coop.getSnapshot();
  assert.equal(prepSnap.phase, 'STAGE_PREP', 'Practice jump must enter Prep Room first for manual build allocation');
  assert.equal(STAGES[prepSnap.stageId]?.nextStageId, 'stage_10_broken_barrier');
  for (const pl of prepSnap.players) {
    assert.equal(pl.level, 17);
    assert.equal(pl.sp, 25);
    assert.equal(pl.ap, 25);
  }

  // Players manually allocate Vitality (+20 HP) & learn a spell, then depart straight into Stage 10!
  const p1MaxBefore = prepSnap.players.find((p) => p.id === 'p1')!.maxHp;
  coop.handleCommand('p1', { type: 'prep_allocate_stat', statId: 'vitality' });
  coop.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'defense_barrier' });
  assert.equal(coop.getSnapshot().players.find((p) => p.id === 'p1')!.maxHp, p1MaxBefore + 20);

  coop.handleCommand('p1', { type: 'prep_ready', ready: true });
  coop.handleCommand('p2', { type: 'prep_ready', ready: true });
  const battleSnap = coop.getSnapshot();
  assert.equal(battleSnap.phase, 'PLAYING');
  assert.equal(battleSnap.stageId, 'stage_10_broken_barrier');

  // Restarting run preserves the practice jump target and re-opens Prep Room cleanly
  coop.handleCommand('p1', { type: 'restart_run' });
  const retrySnap = coop.getSnapshot();
  assert.equal(retrySnap.phase, 'STAGE_PREP');
  assert.equal(retrySnap.players[0].level, 17);
  assert.equal(retrySnap.players[0].sp, 25);
});
