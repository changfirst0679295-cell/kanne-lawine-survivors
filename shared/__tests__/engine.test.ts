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

test('tutorial stage lifecycle: story toggle, branching cutscene flags, strict SP/AP prep validation', () => {
  const engine = new GameEngine({ mode: 'solo', seed: 777, storyEnabled: true });
  engine.addPlayer('p1', 'Player', 'kanne');
  engine.handleCommand('p1', { type: 'start_game' });

  // Starts in intro cutscene when storyEnabled = true
  assert.equal(engine.getSnapshot().phase, 'CUTSCENE');
  engine.handleCommand('p1', { type: 'cutscene_skip' });
  assert.equal(engine.getSnapshot().phase, 'PLAYING');

  // Run full 75 seconds of Stage 1 tutorial with player moving safely around fountain
  for (let t = 0; t < 76 * SIM_TICK_RATE; t++) {
    const angle = t * 0.03;
    engine.handleCommand('p1', { type: 'input', dx: Math.cos(angle), dy: Math.sin(angle) });
    const snap = engine.step();
    if (snap.players[0].pendingQuickPerks) {
      engine.handleCommand('p1', { type: 'pick_quick_perk', index: 0 });
    }
    if (snap.phase !== 'PLAYING') break;
  }

  // Should transition to clear_tutorial branching cutscene
  let snap = engine.getSnapshot();
  assert.equal(snap.phase, 'CUTSCENE');
  assert.equal(snap.cutscene?.scriptId, 'clear_tutorial');

  // Advance to branching choice node c2
  engine.handleCommand('p1', { type: 'cutscene_advance' });
  snap = engine.getSnapshot();
  assert.equal(snap.cutscene?.nodeId, 'c2');

  // Choose 'bold' branch and verify story flag
  engine.handleCommand('p1', { type: 'cutscene_advance', choiceId: 'bold' });
  snap = engine.getSnapshot();
  assert.equal(snap.storyFlags.tutorial_stance, 'bold');
  assert.equal(snap.cutscene?.nodeId, 'c3_bold');

  // Finish cutscene -> STAGE_PREP
  engine.handleCommand('p1', { type: 'cutscene_skip' });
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

  // Escalating upgrade gate: cannot rush water_bolt to Lv.4+ while player level < 7
  for (let i = 0; i < 5; i++) {
    engine.handleCommand('p1', { type: 'prep_upgrade_skill', skillId: 'water_bolt' });
  }
  const wbSlot = engine.getSnapshot().players[0].skills.find((s) => s.id === 'water_bolt')!;
  assert.ok(wbSlot.level <= 3, `Early player (LV ${engine.getSnapshot().players[0].level}) must not rush skill past Lv.3, got Lv.${wbSlot.level}`);

  // Valid AP allocation: vitality increases maxHp by 15
  const maxHpBefore = engine.getSnapshot().players[0].maxHp;
  engine.handleCommand('p1', { type: 'prep_allocate_stat', statId: 'vitality' });
  assert.equal(engine.getSnapshot().players[0].maxHp, maxHpBefore + 15);

  // Ready -> enters Stage 2 intro cutscene reading `tutorial_stance === 'bold'`!
  engine.handleCommand('p1', { type: 'prep_ready', ready: true });
  snap = engine.getSnapshot();
  assert.equal(snap.stageId, 'stage_2_creek_woods');
  assert.equal(snap.phase, 'CUTSCENE');
  assert.equal(snap.cutscene?.scriptId, 'intro_creek_woods');

  // Advance w1 -> must conditionally jump to w2_bold based on Stage 1 story flag!
  engine.handleCommand('p1', { type: 'cutscene_advance' });
  snap = engine.getSnapshot();
  assert.equal(snap.cutscene?.nodeId, 'w2_bold');

  // Finish Stage 2 intro -> enters Stage 2 Creek Woods gameplay!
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
