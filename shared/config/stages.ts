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

// Stage 4: Ancient Subterranean Aqueduct Ruins (1120x720) — 4 stone chambers, cross-shaped canals & magic braziers
const AQUEDUCT_RIVERS: RiverPathDef[] = [
  {
    id: 'aqueduct_horizontal',
    points: [
      { x: 36, y: 360 },
      { x: 1084, y: 360 },
    ],
    halfWidth: 21,
    buffMargin: 34,
    bridges: [
      { x: 280, y: 360, angle: Math.PI / 2, length: 58, width: 32 },
      { x: 840, y: 360, angle: Math.PI / 2, length: 58, width: 32 },
    ],
  },
  {
    id: 'aqueduct_vertical',
    points: [
      { x: 560, y: 36 },
      { x: 560, y: 684 },
    ],
    halfWidth: 21,
    buffMargin: 34,
    bridges: [
      { x: 560, y: 175, angle: 0, length: 58, width: 32 },
      { x: 560, y: 545, angle: 0, length: 58, width: 32 },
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
    subtitle: '第 4 關（石室遺跡）— 十字水渠、結晶法師與水閘漲潮',
    theme: 'aqueduct_ruins',
    durationSec: 120,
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
    floodCycle: {
      firstAtSec: 22,
      intervalSec: 34,
      durationSec: 10,
    },
    waves: [
      {
        startSec: 0,
        endSec: 38,
        spawnInterval: 0.78,
        maxEnemies: 50,
        weights: { wood_golem: 4, dash_wolf: 4, crystal_mage: 4 },
        bannerTitle: '畢業考核 WAVE 1 — 遺跡結晶法師現身！',
        bannerSubtitle: '利用石牆轉角擋下紫晶魔彈，善用門道集中收割',
      },
      {
        startSec: 38,
        endSec: 82,
        spawnInterval: 0.56,
        maxEnemies: 68,
        weights: { wood_golem: 4, mana_bird: 4, dash_wolf: 5, crystal_mage: 5 },
        bannerTitle: 'WAVE 2 — 四室包夾與水閘漲潮',
        bannerSubtitle: '趁水閘漲潮 10 秒全圖滿水反攻魔物潮！',
        spawnEliteAtSec: 46,
      },
      {
        startSec: 82,
        endSec: 120,
        spawnInterval: 0.44,
        maxEnemies: 84,
        weights: { wood_golem: 4, mana_bird: 5, dash_wolf: 6, crystal_mage: 6 },
        bannerTitle: 'FINAL WAVE — 畢業考核最終試煉！',
        bannerSubtitle: '撐過最後 38 秒即可通過魔法學校畢業考核！',
        spawnEliteAtSec: 88,
      },
    ],
    introCutsceneId: 'intro_aqueduct',
    clearCutsceneId: 'clear_aqueduct',
    nextStageId: null,
    tutorialHints: [
      { startSec: 0, endSec: 18, text: '【新地圖】四室石牆可擋住結晶法師的紫晶魔彈，門道最適合貫穿與水窪封路！' },
      { startSec: 18, endSec: 36, text: '【新機關】古老水閘每隔一段時間會漲潮 10 秒：全遺跡滿水，水×冰威力全面解放！' },
    ],
  },
};

export const INITIAL_STAGE_ID = 'stage_1_courtyard';
