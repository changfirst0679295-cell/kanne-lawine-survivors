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
  // Horizontal chamber partition walls (leaving wide outer gates & central aqueduct entrances)
  { id: 'wall_nw_h', kind: 'ruin_wall', shape: 'rect', x: 280, y: 232, w: 176, h: 28 },
  { id: 'wall_ne_h', kind: 'ruin_wall', shape: 'rect', x: 840, y: 232, w: 176, h: 28 },
  { id: 'wall_sw_h', kind: 'ruin_wall', shape: 'rect', x: 280, y: 488, w: 176, h: 28 },
  { id: 'wall_se_h', kind: 'ruin_wall', shape: 'rect', x: 840, y: 488, w: 176, h: 28 },
  // Vertical chamber partition walls framing the north & south corridors
  { id: 'wall_n_l', kind: 'ruin_wall', shape: 'rect', x: 432, y: 152, w: 28, h: 96 },
  { id: 'wall_n_r', kind: 'ruin_wall', shape: 'rect', x: 688, y: 152, w: 28, h: 96 },
  { id: 'wall_s_l', kind: 'ruin_wall', shape: 'rect', x: 432, y: 568, w: 28, h: 96 },
  { id: 'wall_s_r', kind: 'ruin_wall', shape: 'rect', x: 688, y: 568, w: 28, h: 96 },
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
  // Four tall crystalline ice pillars providing frost-breath cover in the open glacial arena
  { id: 'fr_ice_nw', kind: 'ice_pillar', shape: 'rect', x: 350, y: 225, w: 36, h: 42 },
  { id: 'fr_ice_ne', kind: 'ice_pillar', shape: 'rect', x: 830, y: 225, w: 36, h: 42 },
  { id: 'fr_ice_sw', kind: 'ice_pillar', shape: 'rect', x: 350, y: 515, w: 36, h: 42 },
  { id: 'fr_ice_se', kind: 'ice_pillar', shape: 'rect', x: 830, y: 515, w: 36, h: 42 },
  // Diagonal glacial rock ridges in NE & SW (leaving all 4 cardinal Boss spawn lanes wide open!)
  { id: 'fr_ridge_sw', kind: 'river_ledge', shape: 'rect', x: 210, y: 525, w: 76, h: 24 },
  { id: 'fr_ridge_ne', kind: 'river_ledge', shape: 'rect', x: 970, y: 215, w: 76, h: 24 },
];

// Only 2 small geothermal meltwater vents; Boss freezes one solid during Crystal Channel!
const FROST_RUINS_VENTS = [
  { id: 'frost_vent_nw', x: 235, y: 195, buffRadius: 36, wetRadius: 29 },
  { id: 'frost_vent_se', x: 945, y: 545, buffRadius: 36, wetRadius: 29 },
];

export const STAGES: Record<string, StageConfig> = {
  stage_1_courtyard: {
    id: 'stage_1_courtyard',
    index: 1,
    name: '魔法學校・庭院演習場',
    subtitle: '第 1 關（教學）— 校內基礎實技與水源感應',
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
        bannerTitle: 'WAVE 1 — 校內暖場演習',
        bannerSubtitle: '熟悉走位、中央噴水池與自動詠唱',
      },
      {
        startSec: 20,
        endSec: 45,
        spawnInterval: 0.85,
        maxEnemies: 38,
        weights: { slime: 5, wood_golem: 4, mana_bird: 3 },
        bannerTitle: 'WAVE 2 — 混編魔物登場',
        bannerSubtitle: '飛鳥會越過噴水池！善用石柱與小地圖走位',
      },
      {
        startSec: 45,
        endSec: 75,
        spawnInterval: 0.65,
        maxEnemies: 52,
        weights: { slime: 4, wood_golem: 4, mana_bird: 4 },
        bannerTitle: 'FINAL WAVE — 演習菁英魔偶登場！',
        bannerSubtitle: '閃避紅色蓄力魔彈，撐滿 01:15 即過關',
        spawnEliteAtSec: 47,
      },
    ],
    introCutsceneId: 'intro_academy',
    clearCutsceneId: 'clear_tutorial',
    nextStageId: 'stage_2_creek_woods',
    tutorialHints: [
      { startSec: 0, endSec: 12, text: '【教學】WASD / 方向鍵移動，右下小地圖可查看水源、邊界與金色補給箱！' },
      { startSec: 12, endSec: 27, text: '【教學】中央噴水池是天然水源：康涅靠近變強，拉比涅可將水邊魔物直接凍結！' },
      { startSec: 27, endSec: 46, text: '【教學】場上會定時出現「金色補給箱」提供回血與加速，升級時按 1 / 2 / 3 不暫停秒選！' },
      { startSec: 46, endSec: 75, text: '【教學】菁英魔偶閃紅光後會發射魔彈，走位閃躲並撐過倒數即可前往野外實習！' },
    ],
  },

  stage_2_creek_woods: {
    id: 'stage_2_creek_woods',
    index: 2,
    name: '魔法學校・後山溪畔林地',
    subtitle: '第 2 關（野外實習）— 斜穿溪流與林間突進魔狼',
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
        bannerTitle: '野外實習 WAVE 1 — 林間魔狼出沒！',
        bannerSubtitle: '整條斜穿溪流皆為天然水源！注意魔狼紅色衝鋒線',
      },
      {
        startSec: 32,
        endSec: 70,
        spawnInterval: 0.64,
        maxEnemies: 56,
        weights: { slime: 3, wood_golem: 4, mana_bird: 4, dash_wolf: 5 },
        bannerTitle: '野外實習 WAVE 2 — 溪畔包抄魔物潮',
        bannerSubtitle: '利用河道讓魔物潮濕，並爭奪金色演習補給箱',
        spawnEliteAtSec: 44,
      },
      {
        startSec: 70,
        endSec: 105,
        spawnInterval: 0.50,
        maxEnemies: 72,
        weights: { wood_golem: 4, mana_bird: 5, dash_wolf: 6 },
        bannerTitle: 'FINAL WAVE — 後山實習高壓考驗！',
        bannerSubtitle: '雙線閃避衝鋒與魔彈，撐過最後 35 秒！',
        spawnEliteAtSec: 76,
      },
    ],
    introCutsceneId: 'intro_creek_woods',
    clearCutsceneId: 'clear_creek_woods',
    nextStageId: 'stage_2_dusk',
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '【新地圖】斜穿林地的溪流整條都是水源區！魔物涉水即潮濕，拉比涅可沿河連環冰封！' },
      { startSec: 18, endSec: 38, text: '【新魔物】林間魔狼會拉出紅色預警線後直線突進，往側邊閃開即可輕鬆躲過！' },
    ],
  },

  stage_2_dusk: {
    id: 'stage_2_dusk',
    index: 3,
    name: '後山溪畔・黃昏野外總測驗',
    subtitle: '第 3 關（進階總驗收）— 黃昏林地魔潮壓境',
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
        bannerTitle: '黃昏總測驗 WAVE 1 — 實習收官戰',
        bannerSubtitle: '檢驗整備室高階術式與數值構築！',
      },
      {
        startSec: 30,
        endSec: 60,
        spawnInterval: 0.46,
        maxEnemies: 74,
        weights: { wood_golem: 4, mana_bird: 6, dash_wolf: 7 },
        bannerTitle: '暮色魔狼群大舉來襲！',
        bannerSubtitle: '善用大樹巨石擋魔彈、沿著溪流風箏拉打',
        spawnEliteAtSec: 35,
      },
      {
        startSec: 60,
        endSec: 90,
        spawnInterval: 0.38,
        maxEnemies: 88,
        weights: { wood_golem: 5, mana_bird: 6, dash_wolf: 8 },
        bannerTitle: 'FINAL 30s — 野外實習終極衝刺！',
        bannerSubtitle: '撐到計時歸零即通過野外實習篇章！',
        spawnEliteAtSec: 63,
      },
    ],
    clearCutsceneId: 'clear_woods_to_grad',
    nextStageId: 'stage_4_aqueduct',
  },

  stage_4_aqueduct: {
    id: 'stage_4_aqueduct',
    index: 4,
    name: '畢業考核・古老地下水道',
    subtitle: '第 4 關（BOSS 關）— 清完前哨後擊倒古代水道巨獸！',
    objective: 'defeat_boss',
    allowTimedSupplyCrates: false,
    boss: {
      type: 'boss_aqueduct',
      name: '古代水道巨獸',
      title: '水閘守護者・畢業考核 BOSS',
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
        spawnInterval: 0.88,
        maxEnemies: 32,
        weights: { wood_golem: 4, dash_wolf: 4, aqueduct_wisp: 5 },
        bannerTitle: '畢業考核前哨戰 — 30 秒後 BOSS 降臨！',
        bannerSubtitle: '水道幽靈會緩慢穿牆！地面魔物會繞牆包抄，小心站位',
      },
    ],
    introCutsceneId: 'intro_aqueduct',
    clearCutsceneId: 'clear_aqueduct',
    nextStageId: 'stage_5_canyon',
    tutorialHints: [
      { startSec: 0, endSec: 15, text: '【BOSS 關】30 秒前哨戰後「古代水道巨獸」降臨！擊倒牠即可獲得大量討伐經驗並畢業！' },
      { startSec: 15, endSec: 30, text: '【破防技巧】引誘 BOSS 直線衝撞石牆可擊碎水壓護膜、令其暈眩 1.8 秒並承受 +45% 破防傷害！' },
    ],
  },

  stage_5_canyon: {
    id: 'stage_5_canyon',
    index: 5,
    name: '五級實戰・乾涸礫石峽谷',
    subtitle: '第 5 關（五級魔法使歷練）— 邊境高壓重甲魔潮、僅存 3 處岩縫滲水！',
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
        spawnInterval: 0.50,
        maxEnemies: 54,
        weights: { rock_beetle: 7, canyon_hawk: 5, wood_golem: 5, dash_wolf: 4 },
        bannerTitle: '第 5 關 — 五級邊境清剿・乾涸峽谷',
        bannerSubtitle: '正式校外實戰！魔物血量與傷害全面躍升，岩殼甲蟲自帶 35% 石甲！',
        spawnEliteAtSec: 22,
      },
      {
        startSec: 30,
        endSec: 65,
        spawnInterval: 0.38,
        maxEnemies: 72,
        weights: { rock_beetle: 8, canyon_hawk: 6, dash_wolf: 6, wood_golem: 4 },
        bannerTitle: '峽谷重甲大潮 — 四面壓境！',
        bannerSubtitle: '全圖僅 3 處小岩縫滲水點，切忌被甲蟲牆圍死！',
        spawnEliteAtSec: 44,
      },
      {
        startSec: 65,
        endSec: 95,
        spawnInterval: 0.28,
        maxEnemies: 90,
        weights: { rock_beetle: 9, canyon_hawk: 7, dash_wolf: 7, wood_golem: 4 },
        bannerTitle: 'FINAL 30s — 雙菁英重甲包圍網！',
        bannerSubtitle: '兩隻強化魔偶同時突入，撐過倒數完成五級邊境任務！',
        spawnEliteAtSec: 68,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_canyon',
    clearCutsceneId: 'clear_canyon',
    nextStageId: 'stage_6_dry_riverbed',
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '【五級實戰】校外魔物血量與傷害大幅提升、且無免費補給箱；小地圖僅 3 處藍點可借水。' },
      { startSec: 18, endSec: 36, text: '【高危威脅】岩殼甲蟲有 35% 硬甲減傷；峽谷魔鷹會紅線高速俯衝，注意保留閃避路線！' },
    ],
  },

  stage_6_dry_riverbed: {
    id: 'stage_6_dry_riverbed',
    index: 6,
    name: '四級晉升試煉・枯涸古河床',
    subtitle: '第 6 關（四級晉升考核）— 極端高壓毒沼魔潮與僅剩 2 處窄淺灘！',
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
        bannerTitle: '第 6 關 — 四級晉升試煉・枯涸古河床',
        bannerSubtitle: '僅剩西北／東南 2 處窄淺灘！沼澤酸液蛙將持續吐毒封鎖地形！',
        spawnEliteAtSec: 26,
      },
      {
        startSec: 35,
        endSec: 72,
        spawnInterval: 0.34,
        maxEnemies: 80,
        weights: { rock_beetle: 8, swamp_toad: 8, canyon_hawk: 6, dash_wolf: 6 },
        bannerTitle: '毒沼重甲大包圍 — 禁止原地站樁！',
        bannerSubtitle: '酸液腐蝕傷害加劇、雙菁英壓境，善用古河岩壁切斷彈道！',
        spawnEliteAtSec: 46,
        spawnEliteCount: 2,
      },
      {
        startSec: 72,
        endSec: 105,
        spawnInterval: 0.25,
        maxEnemies: 98,
        weights: { rock_beetle: 9, swamp_toad: 8, canyon_hawk: 7, dash_wolf: 7, wood_golem: 3 },
        bannerTitle: 'FINAL 33s — 四級晉升最終死守！',
        bannerSubtitle: '高強度魔潮全面暴走，撐過最後倒數晉升四級魔法使！',
        spawnEliteAtSec: 76,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_dry_riverbed',
    clearCutsceneId: 'clear_dry_riverbed',
    nextStageId: 'stage_7_fortress',
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '【四級試煉】僅西北與東南各殘留一條窄淺灘；魔物血量 3.8x、傷害 1.4x，隨時拉開距離！' },
      { startSec: 18, endSec: 36, text: '【酸液封位】沼澤酸液蛙會密集噴吐持續毒窪，踩進去扣血極快，見綠圈預警立刻轉移！' },
    ],
  },

  stage_7_fortress: {
    id: 'stage_7_fortress',
    index: 7,
    name: '三級前哨・古堡試煉迴廊',
    subtitle: '第 7 關（三級認證初試）— 魔導幻眼追蹤球、40% 重甲黑曜魔像與極稀少水盆！',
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
        bannerTitle: '第 7 關 — 三級認證前哨・古堡試煉迴廊',
        bannerSubtitle: '魔導幻眼會發射慢速微追蹤魔球，善用石柱擋掉！黑曜魔像自帶 40% 重甲！',
        spawnEliteAtSec: 24,
      },
      {
        startSec: 35,
        endSec: 72,
        spawnInterval: 0.32,
        maxEnemies: 84,
        weights: { obsidian_golem: 6, phantom_eye: 8, swamp_toad: 5, canyon_hawk: 5, dash_wolf: 5 },
        bannerTitle: '古堡陣列啟動 — 幻眼彈幕與雙菁英壓境！',
        bannerSubtitle: '全場僅對角 2 座極小石盆水井，切斷追蹤球同時小心毒窪與重甲圍堵！',
        spawnEliteAtSec: 44,
        spawnEliteCount: 2,
      },
      {
        startSec: 72,
        endSec: 105,
        spawnInterval: 0.24,
        maxEnemies: 102,
        weights: { obsidian_golem: 7, phantom_eye: 8, rock_beetle: 5, swamp_toad: 5, canyon_hawk: 6, dash_wolf: 6 },
        bannerTitle: 'FINAL 33s — 三級前哨最終考驗！',
        bannerSubtitle: '撐過高壓魔潮，直面第 8 關「三級魔法使認證 BOSS」！',
        spawnEliteAtSec: 75,
        spawnEliteCount: 2,
      },
    ],
    introCutsceneId: 'intro_fortress',
    clearCutsceneId: 'clear_fortress',
    nextStageId: 'stage_8_frost_ruins',
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '【三級初試】全場僅剩西北／東南 2 座極小石盆水井（小地圖藍點）；魔物血量 4.5x、傷害 1.55x！' },
      { startSec: 18, endSec: 38, text: '【新魔物】魔導幻眼發射紫金微追蹤球，繞過石柱即可撞毀消彈；黑曜魔像有 40% 重甲！' },
    ],
  },

  stage_8_frost_ruins: {
    id: 'stage_8_frost_ruins',
    index: 8,
    name: '三級魔法使認證・蒼藍冰原遺跡',
    subtitle: '第 8 關（三級認證 BOSS 關）— 清完高壓前哨後擊倒「霜鎧古龍」取得三級資格！',
    objective: 'defeat_boss',
    allowTimedSupplyCrates: false,
    boss: {
      type: 'boss_frost_wyrm',
      name: '霜鎧古龍',
      title: '極寒試煉古獸・三級魔法使認證 BOSS',
      spawnAtSec: 30,
      bountyXp: 4600,
    },
    theme: 'frost_ruins',
    durationSec: 30,
    width: 1180,
    height: 740,
    wallThickness: 36,
    spawns: [
      { x: 550, y: 370 },
      { x: 630, y: 370 },
    ],
    obstacles: FROST_RUINS_OBSTACLES,
    waterZones: FROST_RUINS_VENTS,
    waves: [
      {
        startSec: 0,
        endSec: 30,
        spawnInterval: 0.48,
        maxEnemies: 44,
        weights: { obsidian_golem: 5, phantom_eye: 6, canyon_hawk: 5, rock_beetle: 5 },
        bannerTitle: '三級認證前哨戰 — 30 秒後「霜鎧古龍」降臨！',
        bannerSubtitle: '利用 4 根古代冰柱遮蔽彈幕！全圖僅 2 處地熱裂冰活水口！',
      },
    ],
    introCutsceneId: 'intro_frost_ruins',
    clearCutsceneId: 'clear_frost_ruins',
    nextStageId: null,
    tutorialHints: [
      { startSec: 0, endSec: 15, text: '【三級 BOSS 關】30 秒前哨清場後「霜鎧古龍」降臨！擊倒牠即可正式晉升三級魔法使！' },
      { startSec: 15, endSec: 30, text: '【核心破防】古龍蓄力寒潮大招時會召喚 2 顆「魔力冰核」並凍封一處活水——限時打碎雙核即可斷招破防！' },
    ],
  },
};

export const INITIAL_STAGE_ID = 'stage_1_courtyard';
