import assert from 'node:assert/strict';
import test from 'node:test';
import { GameEngine } from '../engine.js';
import { SIM_TICK_RATE } from '../types.js';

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

  // Run full 75 seconds of Stage 1 tutorial with basic kiting movement
  for (let t = 0; t < 76 * SIM_TICK_RATE; t++) {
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

  // Valid learn: Kanne learns spring_puddle
  engine.handleCommand('p1', { type: 'prep_learn_skill', skillId: 'spring_puddle' });
  assert.equal(engine.getSnapshot().players[0].sp, spBefore - 1);
  assert.equal(engine.getSnapshot().players[0].skills.some((s) => s.id === 'spring_puddle'), true);

  // Escalating upgrade gate: after Stage 1, player must NOT be able to rush skill past Lv.2!
  for (let i = 0; i < 6; i++) {
    engine.handleCommand('p1', { type: 'prep_upgrade_skill', skillId: 'water_bolt' });
  }
  const wbSlot = engine.getSnapshot().players[0].skills.find((s) => s.id === 'water_bolt')!;
  assert.ok(
    wbSlot.level <= 2,
    `After Stage 1 (LV ${engine.getSnapshot().players[0].level}), skill must not rush past Lv.2, got Lv.${wbSlot.level}`,
  );

  // Valid AP allocation: vitality increases maxHp by 12
  const maxHpBefore = engine.getSnapshot().players[0].maxHp;
  engine.handleCommand('p1', { type: 'prep_allocate_stat', statId: 'vitality' });
  assert.equal(engine.getSnapshot().players[0].maxHp, maxHpBefore + 12);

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

  // Run 30s of Stage 2 and verify river water-source buff, supply crate spawn, and dash wolf telegraph!
  let sawRiverBuff = false;
  let sawSupplyCrate = false;
  let sawWolfTelegraph = false;
  for (let t = 0; t < 30 * SIM_TICK_RATE; t++) {
    const s = engine.step();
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

test('Stage 4 Aqueduct Ruins: Crystal Mage ranged bolts and periodic water-gate flood surge', () => {
  const engine = new GameEngine({
    mode: 'solo',
    seed: 4040,
    storyEnabled: false,
    initialStageId: 'stage_4_aqueduct',
  });
  engine.addPlayer('p1', 'GradTester', 'lawine');
  engine.handleCommand('p1', { type: 'start_game' });

  // Move Lawine into the NW stone chamber (away from the cross canals) to test flood surge!
  let sawCrystalBolt = false;
  let sawFloodActive = false;
  let sawFloodWetEnemy = false;

  for (let t = 0; t < 28 * SIM_TICK_RATE; t++) {
    const cur = engine.getSnapshot();
    const p = cur.players[0];
    // Walk to NW stone chamber around (260, 140)
    const dx = 260 - p.x;
    const dy = 140 - p.y;
    engine.handleCommand('p1', { type: 'input', dx, dy });
    const snap = engine.step();

    if (snap.enemyProjectiles.some((ep) => ep.variant === 'crystal')) {
      sawCrystalBolt = true;
    }
    if (snap.floodActive) {
      sawFloodActive = true;
      assert.equal(snap.players[0].inWaterSource, true, 'Flood surge must grant inWaterSource everywhere');
      if (snap.enemies.some((e) => e.wetTimer > 0)) {
        sawFloodWetEnemy = true;
      }
    }
  }

  assert.equal(sawCrystalBolt, true, 'Crystal Mage should cast violet crystal bolts in Stage 4');
  assert.equal(sawFloodActive, true, 'Aqueduct flood surge should activate at firstAtSec=22s');
  assert.equal(sawFloodWetEnemy, true, 'Flood surge should apply Wet status to enemies across chambers');
});
