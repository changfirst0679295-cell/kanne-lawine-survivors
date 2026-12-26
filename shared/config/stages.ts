import type { RiverPathDef, StageConfig } from '../types.js';

const COURTYARD_OBSTACLES: StageConfig['obstacles'] = [
  { id: 'fountain_core', kind: 'fountain', shape: 'circle', x: 480, y: 320, r: 42 },
  { id: 'pillar_nw', kind: 'pillar', shape: 'rect', x: 220, y: 170, w: 34, h: 38 },
  { id: 'pillar_ne', kind: 'pillar', shape: 'rect', x: 740, y: 170, w: 34, h: 38 },
  { id: 'pillar_sw', kind: 'pillar', shape: 'rect', x: 220, y: 470, w: 34, h: 38 },
  { id: 'pillar_se', kind: 'pillar', shape: 'rect', x: 740, y: 470, w: 34, h: 38 },
  { id: 'crate_w', kind: 'crate', shape: 'rect', x: 112, y: 320, w: 26, h: 24 },
  { id: 'crate_e', kind: 'crate', shape: 'rect', x: 848, y: 320, w: 26, h: 24 },
];

const COURTYARD_WATER_ZONES: StageConfig['waterZones'] = [
  {
    id: 'central_fountain',
    x: 480,
    y: 320,
    buffRadius: 132,
    wetRadius: 96,
  },
];

// Stage 2 & 3: Outdoor Creek Woods (1120x720) — diagonal flowing creek + wooden bridges + trees & mossy boulders
const CREEK_RIVERS: RiverPathDef[] = [
  {
    id: 'back_mountain_creek',
    points: [
      { x: 140, y: 36 },
      { x: 370, y: 220 },
      { x: 560, y: 360 },
      { x: 750, y: 500 },
      { x: 980, y: 684 },
    ],
    halfWidth: 26,
    buffMargin: 42,
    bridges: [
      { x: 405, y: 246, angle: Math.atan2(140, 190) + Math.PI / 2, length: 68, width: 28 },
      { x: 715, y: 474, angle: Math.atan2(140, 190) + Math.PI / 2, length: 68, width: 28 },
    ],
  },
];

const CREEK_WOODS_OBSTACLES: StageConfig['obstacles'] = [
  // North-east grove trees
  { id: 'tree_ne1', kind: 'tree', shape: 'circle', x: 640, y: 155, r: 16 },
  { id: 'tree_ne2', kind: 'tree', shape: 'circle', x: 870, y: 175, r: 16 },
  { id: 'tree_ne3', kind: 'tree', shape: 'circle', x: 950, y: 350, r: 16 },
  // South-west grove trees
  { id: 'tree_sw1', kind: 'tree', shape: 'circle', x: 175, y: 360, r: 16 },
  { id: 'tree_sw2', kind: 'tree', shape: 'circle', x: 255, y: 545, r: 16 },
  { id: 'tree_sw3', kind: 'tree', shape: 'circle', x: 475, y: 565, r: 16 },
  // Mossy boulders creating kiting cover along riverbanks
  { id: 'boulder_n', kind: 'boulder', shape: 'circle', x: 490, y: 145, r: 15 },
  { id: 'boulder_e', kind: 'boulder', shape: 'circle', x: 780, y: 325, r: 15 },
  { id: 'boulder_w', kind: 'boulder', shape: 'circle', x: 340, y: 405, r: 15 },
  { id: 'boulder_s', kind: 'boulder', shape: 'circle', x: 635, y: 585, r: 15 },
];

// Stage 4: Ancient Subterranean Aqueduct Ruins (1120x720) — Tightened water channel, 4 chambers & Graduation Boss!
const AQUEDUCT_RIVERS: RiverPathDef[] = [
  {
    id: 'aqueduct_horizontal',
    points: [
      { x: 36, y: 360 },
      { x: 1084, y: 360 },
    ],
    halfWidth: 20,
    buffMargin: 4, // Must step into the risky narrow stone canal to claim water buff!
    bridges: [
      { x: 280, y: 360, angle: Math.PI / 2, length: 56, width: 32 },
      { x: 840, y: 360, angle: Math.PI / 2, length: 56, width: 32 },
    ],
  },
  {
    id: 'aqueduct_vertical',
    points: [
      { x: 560, y: 36 },
      { x: 560, y: 684 },
    ],
    halfWidth: 20,
    buffMargin: 4,
    bridges: [
      { x: 560, y: 175, angle: 0, length: 56, width: 32 },
      { x: 560, y: 545, angle: 0, length: 56, width: 32 },
    ],
  },
];

const AQUEDUCT_OBSTACLES: StageConfig['obstacles'] = [
  // Horizontal chamber partition walls (widened inner doorways so the 40px Boss never wedges in L-corners)
  { id: 'wall_nw_h', kind: 'ruin_wall', shape: 'rect', x: 266, y: 232, w: 160, h: 28 },
  { id: 'wall_ne_h', kind: 'ruin_wall', shape: 'rect', x: 854, y: 232, w: 160, h: 28 },
  { id: 'wall_sw_h', kind: 'ruin_wall', shape: 'rect', x: 266, y: 488, w: 160, h: 28 },
  { id: 'wall_se_h', kind: 'ruin_wall', shape: 'rect', x: 854, y: 488, w: 160, h: 28 },
  // Vertical chamber partition walls framing the north & south corridors
  { id: 'wall_n_l', kind: 'ruin_wall', shape: 'rect', x: 432, y: 140, w: 28, h: 84 },
  { id: 'wall_n_r', kind: 'ruin_wall', shape: 'rect', x: 688, y: 140, w: 28, h: 84 },
  { id: 'wall_s_l', kind: 'ruin_wall', shape: 'rect', x: 432, y: 580, w: 28, h: 84 },
  { id: 'wall_s_r', kind: 'ruin_wall', shape: 'rect', x: 688, y: 580, w: 28, h: 84 },
  // Four glowing ancient magic braziers marking the central aqueduct crossroads
  { id: 'brazier_nw', kind: 'brazier', shape: 'circle', x: 484, y: 294, r: 13 },
  { id: 'brazier_ne', kind: 'brazier', shape: 'circle', x: 636, y: 294, r: 13 },
  { id: 'brazier_sw', kind: 'brazier', shape: 'circle', x: 484, y: 426, r: 13 },
  { id: 'brazier_se', kind: 'brazier', shape: 'circle', x: 636, y: 426, r: 13 },
];

const CANYON_OBSTACLES: StageConfig['obstacles'] = [
  // Rugged sun-baked sandstone rock ledges creating winding desert canyon passes
  { id: 'c_mesa_nw', kind: 'canyon_rock', shape: 'rect', x: 270, y: 190, w: 150, h: 30 },
  { id: 'c_mesa_ne', kind: 'canyon_rock', shape: 'rect', x: 890, y: 200, w: 156, h: 30 },
  { id: 'c_mesa_sw', kind: 'canyon_rock', shape: 'rect', x: 290, y: 540, w: 150, h: 30 },
  { id: 'c_mesa_se', kind: 'canyon_rock', shape: 'rect', x: 870, y: 530, w: 156, h: 30 },
  { id: 'c_pillar_w', kind: 'canyon_rock', shape: 'rect', x: 420, y: 370, w: 30, h: 120 },
  { id: 'c_pillar_e', kind: 'canyon_rock', shape: 'rect', x: 740, y: 370, w: 30, h: 120 },
  // Scattered canyon boulders for kiting cover
  { id: 'c_boulder_1', kind: 'boulder', shape: 'circle', x: 580, y: 150, r: 17 },
  { id: 'c_boulder_2', kind: 'boulder', shape: 'circle', x: 580, y: 590, r: 17 },
  { id: 'c_boulder_3', kind: 'boulder', shape: 'circle', x: 150, y: 370, r: 16 },
  { id: 'c_boulder_4', kind: 'boulder', shape: 'circle', x: 1010, y: 370, r: 16 },
];

// Scarce, widely separated small rock-crevice seep springs (tests positioning outside school!)
const CANYON_SEEP_SPRINGS = [
  { id: 'canyon_seep_nw', x: 210, y: 270, buffRadius: 40, wetRadius: 32 },
  { id: 'canyon_seep_ne', x: 940, y: 280, buffRadius: 40, wetRadius: 32 },
  { id: 'canyon_seep_s', x: 580, y: 495, buffRadius: 40, wetRadius: 32 },
];

const DRY_RIVERBED_OBSTACLES: StageConfig['obstacles'] = [
  // Eroded stone riverbed ledges flanking the dry central basin & separated shallow pools
  { id: 'rb_ledge_n', kind: 'river_ledge', shape: 'rect', x: 590, y: 185, w: 170, h: 28 },
  { id: 'rb_ledge_s', kind: 'river_ledge', shape: 'rect', x: 590, y: 555, w: 170, h: 28 },
  { id: 'rb_ledge_w', kind: 'river_ledge', shape: 'rect', x: 280, y: 410, w: 30, h: 126 },
  { id: 'rb_ledge_e', kind: 'river_ledge', shape: 'rect', x: 900, y: 330, w: 30, h: 126 },
  // Scattered smooth river boulders
  { id: 'rb_boulder_1', kind: 'boulder', shape: 'circle', x: 430, y: 310, r: 17 },
  { id: 'rb_boulder_2', kind: 'boulder', shape: 'circle', x: 750, y: 430, r: 17 },
  { id: 'rb_boulder_3', kind: 'boulder', shape: 'circle', x: 175, y: 580, r: 16 },
  { id: 'rb_boulder_4', kind: 'boulder', shape: 'circle', x: 1005, y: 165, r: 16 },
];

// Only TWO disconnected, narrow residual pools left in the dried riverbed (strict buffMargin: 4!)
const DRY_RIVERBED_POOLS: RiverPathDef[] = [
  {
    id: 'riverbed_pool_nw',
    points: [
      { x: 165, y: 155 },
      { x: 255, y: 210 },
      { x: 345, y: 245 },
    ],
    halfWidth: 20,
    buffMargin: 4,
    bridges: [],
  },
  {
    id: 'riverbed_pool_se',
    points: [
      { x: 835, y: 500 },
      { x: 925, y: 540 },
      { x: 1015, y: 590 },
    ],
    halfWidth: 20,
    buffMargin: 4,
    bridges: [],
  },
];

const FORTRESS_OBSTACLES: StageConfig['obstacles'] = [
  // Symmetrical grand fortress stone pillar colonnade for blocking homing Phantom Eye orbs!
  { id: 'f_pil_1', kind: 'pillar', shape: 'rect', x: 320, y: 205, w: 34, h: 38 },
  { id: 'f_pil_2', kind: 'pillar', shape: 'rect', x: 590, y: 185, w: 34, h: 38 },
  { id: 'f_pil_3', kind: 'pillar', shape: 'rect', x: 860, y: 205, w: 34, h: 38 },
  { id: 'f_pil_4', kind: 'pillar', shape: 'rect', x: 320, y: 535, w: 34, h: 38 },
  { id: 'f_pil_5', kind: 'pillar', shape: 'rect', x: 590, y: 555, w: 34, h: 38 },
  { id: 'f_pil_6', kind: 'pillar', shape: 'rect', x: 860, y: 535, w: 34, h: 38 },
  { id: 'f_pil_w', kind: 'pillar', shape: 'rect', x: 195, y: 370, w: 34, h: 38 },
  { id: 'f_pil_e', kind: 'pillar', shape: 'rect', x: 985, y: 370, w: 34, h: 38 },
  // Four grand castle wall partitions framing inner tactical sanctuaries
  { id: 'f_wall_w', kind: 'ruin_wall', shape: 'rect', x: 430, y: 370, w: 26, h: 112 },
  { id: 'f_wall_e', kind: 'ruin_wall', shape: 'rect', x: 750, y: 370, w: 26, h: 112 },
  // Four flickering arcane braziers illuminating the dark hall
  { id: 'f_braz_nw', kind: 'brazier', shape: 'circle', x: 445, y: 215, r: 12 },
  { id: 'f_braz_ne', kind: 'brazier', shape: 'circle', x: 735, y: 215, r: 12 },
  { id: 'f_braz_sw', kind: 'brazier', shape: 'circle', x: 445, y: 525, r: 12 },
  { id: 'f_braz_se', kind: 'brazier', shape: 'circle', x: 735, y: 525, r: 12 },
];

// Even scarcer water: ONLY 2 small diagonal marble water basins exposed in open hall quadrants!
const FORTRESS_BASINS = [
  { id: 'fortress_basin_nw', x: 225, y: 205, buffRadius: 34, wetRadius: 27 },
  { id: 'fortress_basin_se', x: 955, y: 535, buffRadius: 34, wetRadius: 27 },
];

const FROST_RUINS_OBSTACLES: StageConfig['obstacles'] = [
  // Four tall crystalline ice pillars providing frost-breath cover in the tighter 1020x660 glacial arena
  { id: 'fr_ice_nw', kind: 'ice_pillar', shape: 'rect', x: 315, y: 200, w: 36, h: 42 },
  { id: 'fr_ice_ne', kind: 'ice_pillar', shape: 'rect', x: 705, y: 200, w: 36, h: 42 },
  { id: 'fr_ice_sw', kind: 'ice_pillar', shape: 'rect', x: 315, y: 460, w: 36, h: 42 },
  { id: 'fr_ice_se', kind: 'ice_pillar', shape: 'rect', x: 705, y: 460, w: 36, h: 42 },
  // Diagonal glacial rock ridges in SW & NE (leaving all 4 cardinal Boss spawn lanes wide open!)
  { id: 'fr_ridge_sw', kind: 'river_ledge', shape: 'rect', x: 200, y: 505, w: 72, h: 22 },
  { id: 'fr_ridge_ne', kind: 'river_ledge', shape: 'rect', x: 820, y: 155, w: 72, h: 22 },
];

// Three balanced geothermal meltwater vents (Boss freezes 1 during Crystal Channel, leaving 2 active!)
const FROST_RUINS_VENTS = [
  { id: 'frost_vent_nw', x: 205, y: 175, buffRadius: 38, wetRadius: 30 },
  { id: 'frost_vent_se', x: 815, y: 485, buffRadius: 38, wetRadius: 30 },
  { id: 'frost_vent_s', x: 510, y: 465, buffRadius: 38, wetRadius: 30 },
];

// Stage 9: First-Class Mage Exam pale-barrier forest (ancient exam trees + moss rocks, scarce ponds under the rainless dome)
const EXAM_FOREST_OBSTACLES: StageConfig['obstacles'] = [
  { id: 'ef_tree_nw', kind: 'tree', shape: 'circle', x: 255, y: 185, r: 22 },
  { id: 'ef_tree_ne', kind: 'tree', shape: 'circle', x: 925, y: 195, r: 22 },
  { id: 'ef_tree_sw', kind: 'tree', shape: 'circle', x: 270, y: 555, r: 22 },
  { id: 'ef_tree_se', kind: 'tree', shape: 'circle', x: 910, y: 545, r: 22 },
  { id: 'ef_tree_w', kind: 'tree', shape: 'circle', x: 170, y: 375, r: 20 },
  { id: 'ef_tree_e', kind: 'tree', shape: 'circle', x: 1010, y: 370, r: 20 },
  { id: 'ef_rock_n', kind: 'boulder', shape: 'circle', x: 590, y: 175, r: 17 },
  { id: 'ef_rock_s', kind: 'boulder', shape: 'circle', x: 590, y: 565, r: 17 },
  { id: 'ef_pillar_nw', kind: 'pillar', shape: 'rect', x: 425, y: 275, w: 30, h: 36 },
  { id: 'ef_pillar_se', kind: 'pillar', shape: 'rect', x: 755, y: 465, w: 30, h: 36 },
];

const EXAM_FOREST_PONDS = [
  { id: 'exam_pond_w', x: 245, y: 370, buffRadius: 36, wetRadius: 28 },
  { id: 'exam_pond_ne', x: 845, y: 255, buffRadius: 34, wetRadius: 26 },
];

// Stage 10: Parched Stone Gorge beneath the sky barrier (turns into a rain-flooded battlefield once the Barrier shatters!)
const BROKEN_BARRIER_OBSTACLES: StageConfig['obstacles'] = [
  // Four rugged stone pillars offering cover from earth volleys while keeping wide Boss sightlines
  { id: 'bb_pillar_nw', kind: 'pillar', shape: 'rect', x: 310, y: 210, w: 34, h: 40 },
  { id: 'bb_pillar_ne', kind: 'pillar', shape: 'rect', x: 750, y: 210, w: 34, h: 40 },
  { id: 'bb_pillar_sw', kind: 'pillar', shape: 'rect', x: 310, y: 470, w: 34, h: 40 },
  { id: 'bb_pillar_se', kind: 'pillar', shape: 'rect', x: 750, y: 470, w: 34, h: 40 },
  // Flanking dry gorge rocks near the western & eastern edges
  { id: 'bb_rock_w', kind: 'canyon_rock', shape: 'rect', x: 165, y: 340, w: 46, h: 52 },
  { id: 'bb_rock_e', kind: 'canyon_rock', shape: 'rect', x: 895, y: 340, w: 46, h: 52 },
];

export const STAGES: Record<string, StageConfig> = {
  stage_1_courtyard: {
    id: 'stage_1_courtyard',
    index: 1,
    name: '魔法學校・庭院演習場',
    subtitle: '午後的基礎實技演習',
    theme: 'courtyard_day',
    durationSec: 75,
    width: 960,
    height: 640,
    wallThickness: 32,
    spawns: [
      { x: 452, y: 406 },
      { x: 508, y: 406 },
    ],
    obstacles: COURTYARD_OBSTACLES,
    waterZones: COURTYARD_WATER_ZONES,
    waves: [
      {
        startSec: 0,
        endSec: 20,
        spawnInterval: 1.15,
        maxEnemies: 24,
        weights: { slime: 10 },
        bannerTitle: '庭院實技課・開始',
        bannerSubtitle: '熟悉移動節奏與中央噴水池的魔力共鳴',
      },
      {
        startSec: 20,
        endSec: 45,
        spawnInterval: 0.85,
        maxEnemies: 38,
        weights: { slime: 5, wood_golem: 4, mana_bird: 3 },
        bannerTitle: '魔偶與魔鳥群現身',
        bannerSubtitle: '留意空中的飛鳥，善用庭院石柱拉開距離',
      },
      {
        startSec: 45,
        endSec: 75,
        spawnInterval: 0.65,
        maxEnemies: 52,
        weights: { slime: 4, wood_golem: 4, mana_bird: 4 },
        bannerTitle: '強化演習魔偶登場！',
        bannerSubtitle: '閃避蓄力魔彈，撐到下課鐘響',
        spawnEliteAtSec: 47,
      },
    ],
    introCutsceneId: 'intro_academy',
    clearCutsceneId: 'clear_tutorial',
    nextStageId: 'stage_2_creek_woods',
    tutorialHints: [
      { startSec: 0, endSec: 12, text: 'WASD / 方向鍵移動，右下小地圖可查看水源、邊界與金色補給箱。' },
      { startSec: 12, endSec: 27, text: '靠近噴水池時康涅能汲取水勢；拉比涅則可將水邊潮濕的魔物直接凍結。' },
      { startSec: 27, endSec: 46, text: '拾取金色補給箱可回復體力並短暫加速；升級時按 1 / 2 / 3 可即時挑選強化。' },
      { startSec: 46, endSec: 75, text: '強化魔偶蓄力後會發射魔彈，撐過剩餘時間即可完成演習。' },
    ],
  },

  stage_2_creek_woods: {
    id: 'stage_2_creek_woods',
    index: 2,
    name: '後山溪畔林地',
    subtitle: '林間溪流與野生魔狼',
    theme: 'creek_woods_day',
    durationSec: 105,
    width: 1120,
    height: 720,
    wallThickness: 36,
    spawns: [
      { x: 525, y: 392 },
      { x: 595, y: 332 },
    ],
    obstacles: CREEK_WOODS_OBSTACLES,
    waterZones: [],
    riverPaths: CREEK_RIVERS,
    waves: [
      {
        startSec: 0,
        endSec: 32,
        spawnInterval: 0.85,
        maxEnemies: 40,
        weights: { slime: 4, mana_bird: 4, dash_wolf: 3 },
        bannerTitle: '後山林地・魔狼出沒',
        bannerSubtitle: '留意魔狼蓄力撲擊的直線路線',
      },
      {
        startSec: 32,
        endSec: 70,
        spawnInterval: 0.64,
        maxEnemies: 56,
        weights: { slime: 3, wood_golem: 4, mana_bird: 4, dash_wolf: 5 },
        bannerTitle: '溪畔魔群包抄',
        bannerSubtitle: '沿著河岸與樹影拉扯走位',
        spawnEliteAtSec: 44,
      },
      {
        startSec: 70,
        endSec: 105,
        spawnInterval: 0.50,
        maxEnemies: 72,
        weights: { wood_golem: 4, mana_bird: 5, dash_wolf: 6 },
        bannerTitle: '最後攻勢・林地魔群暴動！',
        bannerSubtitle: '擋下最後一波攻勢完成野外實習',
        spawnEliteAtSec: 76,
      },
    ],
    introCutsceneId: 'intro_creek_woods',
    clearCutsceneId: 'clear_creek_woods',
    nextStageId: 'stage_2_dusk',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '林間魔狼蓄力後會高速直線突進，往側邊閃避即可躲開。' },
    ],
  },

  stage_2_dusk: {
    id: 'stage_2_dusk',
    index: 3,
    name: '暮色溪谷林地',
    subtitle: '黃昏下的林地魔潮',
    theme: 'creek_woods_dusk',
    durationSec: 90,
    width: 1120,
    height: 720,
    wallThickness: 36,
    spawns: [
      { x: 525, y: 392 },
      { x: 595, y: 332 },
    ],
    obstacles: CREEK_WOODS_OBSTACLES,
    waterZones: [],
    riverPaths: CREEK_RIVERS,
    waves: [
      {
        startSec: 0,
        endSec: 30,
        spawnInterval: 0.58,
        maxEnemies: 56,
        weights: { wood_golem: 4, mana_bird: 5, dash_wolf: 6 },
        bannerTitle: '暮色降臨・溪谷騷動',
        bannerSubtitle: '入夜前的魔物更加躁動',
      },
      {
        startSec: 30,
        endSec: 60,
        spawnInterval: 0.46,
        maxEnemies: 74,
        weights: { wood_golem: 4, mana_bird: 6, dash_wolf: 7 },
        bannerTitle: '暮色狼群大舉來襲！',
        bannerSubtitle: '善用林木巨石遮擋遠程魔彈',
        spawnEliteAtSec: 35,
      },
      {
        startSec: 60,
        endSec: 90,
        spawnInterval: 0.38,
        maxEnemies: 88,
        weights: { wood_golem: 5, mana_bird: 6, dash_wolf: 8 },
        bannerTitle: '入夜前夕・最後死守！',
        bannerSubtitle: '撐過最後的攻勢即可返回校舍',
        spawnEliteAtSec: 63,
      },
    ],
    clearCutsceneId: 'clear_woods_to_grad',
    nextStageId: 'stage_4_aqueduct',
  },

  stage_4_aqueduct: {
    id: 'stage_4_aqueduct',
    index: 4,
    name: '古老地下水道',
    subtitle: '魔法學校畢業實地測驗',
    objective: 'defeat_boss',
    allowTimedSupplyCrates: false,
    boss: {
      type: 'boss_aqueduct',
      name: '古代水道巨獸',
      title: '盤踞地下水道深處的古獸',
      spawnAtSec: 30,
      bountyXp: 2200,
    },
    theme: 'aqueduct_ruins',
    durationSec: 30,
    width: 1120,
    height: 720,
    wallThickness: 36,
    spawns: [
      { x: 520, y: 360 },
      { x: 600, y: 360 },
    ],
    obstacles: AQUEDUCT_OBSTACLES,
    waterZones: [],
    riverPaths: AQUEDUCT_RIVERS,
    // No free timed flood or supply crates in Stage 4 — pure skill & narrow cross-canal positioning!
    waves: [
      {
        startSec: 0,
        endSec: 30,
        spawnInterval: 0.68,
        maxEnemies: 38,
        weights: { wood_golem: 4, dash_wolf: 4, aqueduct_wisp: 5 },
        bannerTitle: '地下水道深處傳來沉重震動……',
        bannerSubtitle: '清開水道怨靈，做好迎戰巨獸的準備',
      },
    ],
    introCutsceneId: 'intro_aqueduct',
    clearCutsceneId: 'clear_aqueduct',
    nextStageId: 'stage_5_canyon',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '引誘古代水道巨獸衝撞石牆，可擊碎水壓護膜並製造破防空檔。' },
    ],
  },

  stage_5_canyon: {
    id: 'stage_5_canyon',
    index: 5,
    name: '北境赤岩峽谷',
    subtitle: '北境邊陲的魔物清剿委託',
    objective: 'survive',
    allowTimedSupplyCrates: false,
    theme: 'canyon_day',
    durationSec: 95,
    width: 1160,
    height: 740,
    wallThickness: 36,
    spawns: [
      { x: 540, y: 370 },
      { x: 620, y: 370 },
    ],
    obstacles: CANYON_OBSTACLES,
    waterZones: CANYON_SEEP_SPRINGS,
    waves: [
      {
        startSec: 0,
        endSec: 30,
        spawnInterval: 0.36,
        maxEnemies: 58,
        weights: { rock_beetle: 8, canyon_hawk: 7, dash_wolf: 6 },
        bannerTitle: '赤岩峽谷・落石與荒原魔群逼近',
        bannerSubtitle: '閃避頭頂赤岩落石與魔鷹遠距俯衝，切勿站樁原地',
        spawnEliteAtSec: 12,
      },
      {
        startSec: 30,
        endSec: 65,
        spawnInterval: 0.30,
        maxEnemies: 76,
        weights: { rock_beetle: 9, canyon_hawk: 8, dash_wolf: 7 },
        bannerTitle: '峽谷重甲大潮・四面合圍！',
        bannerSubtitle: '保持機動走位，切忌被甲蟲群與落石封死退路',
        spawnEliteAtSec: 38,
      },
      {
        startSec: 65,
        endSec: 95,
        spawnInterval: 0.24,
        maxEnemies: 92,
        weights: { rock_beetle: 10, canyon_hawk: 9, dash_wolf: 8 },
        bannerTitle: '最後攻勢・雙菁英突入峽谷！',
        bannerSubtitle: '撐過最後的落岩風沙圍攻完成清剿',
        spawnEliteAtSec: 65,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_canyon',
    clearCutsceneId: 'clear_canyon',
    nextStageId: 'stage_6_dry_riverbed',
    tutorialHints: [
      '峽谷落石會定期砸向腳下紅圈；魔鷹會自遠距高速俯衝，保持移動別站樁！',
    ].map((text) => ({ startSec: 0, endSec: 16, text })),
  },

  stage_6_dry_riverbed: {
    id: 'stage_6_dry_riverbed',
    index: 6,
    name: '枯涸古河床',
    subtitle: '瘴氣瀰漫的協會實地評測',
    objective: 'survive',
    allowTimedSupplyCrates: false,
    theme: 'dry_riverbed',
    durationSec: 105,
    width: 1180,
    height: 740,
    wallThickness: 36,
    spawns: [
      { x: 550, y: 370 },
      { x: 630, y: 370 },
    ],
    obstacles: DRY_RIVERBED_OBSTACLES,
    waterZones: [],
    riverPaths: DRY_RIVERBED_POOLS,
    waves: [
      {
        startSec: 0,
        endSec: 35,
        spawnInterval: 0.44,
        maxEnemies: 62,
        weights: { rock_beetle: 7, swamp_toad: 7, canyon_hawk: 5, wood_golem: 4 },
        bannerTitle: '枯涸古河床・毒霧翻湧',
        bannerSubtitle: '沼澤酸液蛙會噴吐腐蝕毒窪封鎖落腳點',
        spawnEliteAtSec: 26,
      },
      {
        startSec: 35,
        endSec: 72,
        spawnInterval: 0.34,
        maxEnemies: 80,
        weights: { rock_beetle: 8, swamp_toad: 8, canyon_hawk: 6, dash_wolf: 6 },
        bannerTitle: '毒沼圍攻・雙菁英壓境！',
        bannerSubtitle: '切勿原地逗留，善用古河岩壁遮擋彈道',
        spawnEliteAtSec: 46,
        spawnEliteCount: 2,
      },
      {
        startSec: 72,
        endSec: 105,
        spawnInterval: 0.25,
        maxEnemies: 98,
        weights: { rock_beetle: 9, swamp_toad: 8, canyon_hawk: 7, dash_wolf: 7, wood_golem: 3 },
        bannerTitle: '最後時刻・古河床魔潮暴走！',
        bannerSubtitle: '咬緊牙關撐到評測結束',
        spawnEliteAtSec: 76,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_dry_riverbed',
    clearCutsceneId: 'clear_dry_riverbed',
    nextStageId: 'stage_7_fortress',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '沼澤酸液蛙留下的毒窪腐蝕傷害極高，見落點預警立刻轉移。' },
    ],
  },

  stage_7_fortress: {
    id: 'stage_7_fortress',
    index: 7,
    name: '古堡試煉迴廊',
    subtitle: '北境協會古堡的封印大廳',
    objective: 'survive',
    allowTimedSupplyCrates: false,
    theme: 'fortress_hall',
    durationSec: 105,
    width: 1180,
    height: 740,
    wallThickness: 36,
    spawns: [
      { x: 550, y: 370 },
      { x: 630, y: 370 },
    ],
    obstacles: FORTRESS_OBSTACLES,
    waterZones: FORTRESS_BASINS,
    waves: [
      {
        startSec: 0,
        endSec: 35,
        spawnInterval: 0.42,
        maxEnemies: 66,
        weights: { obsidian_golem: 5, phantom_eye: 7, rock_beetle: 5, canyon_hawk: 5 },
        bannerTitle: '封印大廳啟動・魔導守衛甦醒',
        bannerSubtitle: '繞過石柱切斷魔導幻眼的追蹤魔球',
        spawnEliteAtSec: 24,
      },
      {
        startSec: 35,
        endSec: 72,
        spawnInterval: 0.32,
        maxEnemies: 84,
        weights: { obsidian_golem: 6, phantom_eye: 8, swamp_toad: 5, canyon_hawk: 5, dash_wolf: 5 },
        bannerTitle: '古堡陣列過載・雙菁英進場！',
        bannerSubtitle: '躲避追蹤彈幕並小心重甲黑曜魔像合圍',
        spawnEliteAtSec: 44,
        spawnEliteCount: 2,
      },
      {
        startSec: 72,
        endSec: 105,
        spawnInterval: 0.24,
        maxEnemies: 102,
        weights: { obsidian_golem: 7, phantom_eye: 8, rock_beetle: 5, swamp_toad: 5, canyon_hawk: 6, dash_wolf: 6 },
        bannerTitle: '大廳封印將解・最後死守！',
        bannerSubtitle: '撐過高壓魔潮，打開通往冰原深處的大門',
        spawnEliteAtSec: 75,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_fortress',
    clearCutsceneId: 'clear_fortress',
    nextStageId: 'stage_8_frost_ruins',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '魔導幻眼的微追蹤魔球可利用大廳石柱擋毀；黑曜魔像防禦極高。' },
    ],
  },

  stage_8_frost_ruins: {
    id: 'stage_8_frost_ruins',
    index: 8,
    name: '蒼藍冰原遺跡',
    subtitle: '三級魔法使認證・冰原深處',
    objective: 'defeat_boss',
    allowTimedSupplyCrates: false,
    boss: {
      type: 'boss_frost_wyrm',
      name: '霜鎧古龍',
      title: '蒼藍冰原守護古龍',
      spawnAtSec: 30,
      bountyXp: 4600,
    },
    theme: 'frost_ruins',
    durationSec: 30,
    width: 1020,
    height: 660,
    wallThickness: 36,
    spawns: [
      { x: 474, y: 330 },
      { x: 546, y: 330 },
    ],
    obstacles: FROST_RUINS_OBSTACLES,
    waterZones: FROST_RUINS_VENTS,
    waves: [
      {
        startSec: 0,
        endSec: 30,
        spawnInterval: 0.44,
        maxEnemies: 48,
        weights: { obsidian_golem: 5, phantom_eye: 6, canyon_hawk: 6, rock_beetle: 5 },
        bannerTitle: '暴風雪逼近・古龍即將甦醒！',
        bannerSubtitle: '清開冰原魔群，善用冰柱迎接決戰',
      },
    ],
    introCutsceneId: 'intro_frost_ruins',
    clearCutsceneId: 'clear_frost_ruins',
    nextStageId: 'stage_9_exam_forest',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '古龍蓄力時擊碎魔力冰核可削弱或中斷大招；低血量時攻勢將大幅加速。' },
    ],
  },

  stage_9_exam_forest: {
    id: 'stage_9_exam_forest',
    index: 9,
    name: '歐伊薩斯特・結界深林',
    subtitle: '一級魔法使第一次測驗・追擊奪回隕鐵鳥',
    objective: 'survive',
    allowTimedSupplyCrates: false,
    theme: 'exam_forest',
    durationSec: 95,
    width: 1180,
    height: 740,
    wallThickness: 36,
    spawns: [
      { x: 552, y: 370 },
      { x: 628, y: 370 },
    ],
    obstacles: EXAM_FOREST_OBSTACLES,
    waterZones: EXAM_FOREST_PONDS,
    waves: [
      {
        startSec: 0,
        endSec: 32,
        spawnInterval: 0.34,
        maxEnemies: 64,
        weights: { canyon_hawk: 7, dash_wolf: 7, phantom_eye: 6, rock_beetle: 6 },
        bannerTitle: '結界深林・考場魔群與岩刺伏擊！',
        bannerSubtitle: '天幕結界隔絕了雨水——留意腳下地裂伏擊並善用林間淺池',
        spawnEliteAtSec: 16,
      },
      {
        startSec: 32,
        endSec: 65,
        spawnInterval: 0.27,
        maxEnemies: 84,
        weights: { phantom_eye: 8, canyon_hawk: 8, rock_beetle: 7, swamp_toad: 5, dash_wolf: 6 },
        bannerTitle: '敵對追兵合圍・林地猛攻！',
        bannerSubtitle: '高壓魔潮伴隨遠距岩刺襲擊，突破包圍網趕往會合點',
        spawnEliteAtSec: 44,
      },
      {
        startSec: 65,
        endSec: 95,
        spawnInterval: 0.22,
        maxEnemies: 100,
        weights: { obsidian_golem: 5, phantom_eye: 8, canyon_hawk: 8, rock_beetle: 7, dash_wolf: 7 },
        bannerTitle: '深林突圍・最後三十秒！',
        bannerSubtitle: '突破攔截與埋伏，追上搶走隕鐵鳥的敵隊！',
        spawnEliteAtSec: 68,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_exam_forest',
    clearCutsceneId: 'clear_exam_forest',
    nextStageId: 'stage_10_broken_barrier',
    tutorialHints: [
      { startSec: 0, endSec: 16, text: '蒼白結界擋住了所有雨水，林中僅存兩處淺池；留意地裂岩刺紅圈並持續走位。' },
    ],
  },

  stage_10_broken_barrier: {
    id: 'stage_10_broken_barrier',
    index: 10,
    name: '歐伊薩斯特・乾涸石谷',
    subtitle: '一級魔法使第一次測驗・最終對峙',
    objective: 'defeat_boss',
    allowTimedSupplyCrates: false,
    boss: {
      type: 'boss_earth_mage',
      name: '利希塔',
      title: '奉命牽制的大地魔導士',
      spawnAtSec: 2,
      bountyXp: 6000,
    },
    theme: 'broken_barrier',
    durationSec: 2,
    width: 1060,
    height: 680,
    wallThickness: 36,
    spawns: [
      { x: 492, y: 340 },
      { x: 568, y: 340 },
    ],
    obstacles: BROKEN_BARRIER_OBSTACLES,
    waterZones: [],
    waves: [
      {
        startSec: 0,
        endSec: 2,
        spawnInterval: 99,
        maxEnemies: 0,
        weights: {},
        bannerTitle: '乾涸石谷・退路已遭岩壁封鎖！',
        bannerSubtitle: '沒有雜魚干擾——正面迎戰操縱大地防禦的強敵！',
      },
    ],
    introCutsceneId: 'intro_exam_finale',
    clearCutsceneId: 'clear_exam_finale',
    nextStageId: null,
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '利希塔的土黃色大地防護罩會擋下所有傷害——想辦法擊破護盾、善用隆起的岩壁遮擋飛岩並撐下去！' },
    ],
  },
};

export const INITIAL_STAGE_ID = 'stage_1_courtyard';

export interface PracticeStagePreset {
  stageId: string;
  stageNumber: number;
  level: number;
  sp: number;
  ap: number;
}

export const STAGE_ORDER: readonly string[] = [
  'stage_1_courtyard',
  'stage_2_creek_woods',
  'stage_2_dusk',
  'stage_4_aqueduct',
  'stage_5_canyon',
  'stage_6_dry_riverbed',
  'stage_7_fortress',
  'stage_8_frost_ruins',
  'stage_9_exam_forest',
  'stage_10_broken_barrier',
];

export const PRACTICE_STAGE_PRESETS: Record<string, PracticeStagePreset> = {
  stage_1_courtyard: { stageId: 'stage_1_courtyard', stageNumber: 1, level: 1, sp: 0, ap: 0 },
  stage_2_creek_woods: { stageId: 'stage_2_creek_woods', stageNumber: 2, level: 3, sp: 3, ap: 3 },
  stage_2_dusk: { stageId: 'stage_2_dusk', stageNumber: 3, level: 5, sp: 6, ap: 6 },
  stage_4_aqueduct: { stageId: 'stage_4_aqueduct', stageNumber: 4, level: 7, sp: 9, ap: 9 },
  stage_5_canyon: { stageId: 'stage_5_canyon', stageNumber: 5, level: 9, sp: 12, ap: 12 },
  stage_6_dry_riverbed: { stageId: 'stage_6_dry_riverbed', stageNumber: 6, level: 11, sp: 15, ap: 15 },
  stage_7_fortress: { stageId: 'stage_7_fortress', stageNumber: 7, level: 12, sp: 17, ap: 17 },
  stage_8_frost_ruins: { stageId: 'stage_8_frost_ruins', stageNumber: 8, level: 13, sp: 19, ap: 19 },
  stage_9_exam_forest: { stageId: 'stage_9_exam_forest', stageNumber: 9, level: 15, sp: 22, ap: 22 },
  stage_10_broken_barrier: { stageId: 'stage_10_broken_barrier', stageNumber: 10, level: 17, sp: 25, ap: 25 },
};
