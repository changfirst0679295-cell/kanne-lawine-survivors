import type { StageConfig } from '../types.js';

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

export const STAGES: Record<string, StageConfig> = {
  stage_1_courtyard: {
    id: 'stage_1_courtyard',
    index: 1,
    name: '魔法學校・庭院演習場',
    subtitle: '教學關 — 基礎走位與魔力實戰',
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
        bannerTitle: 'WAVE 1 — 暖場演習',
        bannerSubtitle: '熟悉走位、中央噴水池與自動施法',
      },
      {
        startSec: 20,
        endSec: 45,
        spawnInterval: 0.85,
        maxEnemies: 38,
        weights: { slime: 5, wood_golem: 4, mana_bird: 3 },
        bannerTitle: 'WAVE 2 — 混編魔物來襲',
        bannerSubtitle: '利用石柱拉扯，注意高速飛鳥！',
      },
      {
        startSec: 45,
        endSec: 75,
        spawnInterval: 0.65,
        maxEnemies: 52,
        weights: { slime: 4, wood_golem: 4, mana_bird: 4 },
        bannerTitle: 'FINAL WAVE — 演習菁英登場！',
        bannerSubtitle: '撐過最後 30 秒即可完成教學關',
        spawnEliteAtSec: 47,
      },
    ],
    introCutsceneId: 'intro_academy',
    clearCutsceneId: 'clear_tutorial',
    nextStageId: 'stage_1_ex',
    tutorialHints: [
      { startSec: 0, endSec: 12, text: '【教學】WASD / 方向鍵移動，魔法會自動詠唱！' },
      { startSec: 12, endSec: 26, text: '【教學】中央噴水池是天然水源：康涅靠近變強，拉比涅可將水邊魔物直接凍結！' },
      { startSec: 26, endSec: 44, text: '【教學】吸取藍色魔力結晶升級！底部跳出戰術增益時可按 1 / 2 / 3 不暫停秒選' },
      { startSec: 44, endSec: 75, text: '【教學】擊倒菁英魔偶會掉大量經驗與回復藥草，撐過計時即可進入整備室配點！' },
    ],
  },
  stage_1_ex: {
    id: 'stage_1_ex',
    index: 2,
    name: '庭院演習場・黃昏加時試煉',
    subtitle: '進階實戰 — 驗證整備室新技能與配點',
    theme: 'courtyard_dusk',
    durationSec: 90,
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
        endSec: 30,
        spawnInterval: 0.72,
        maxEnemies: 46,
        weights: { slime: 4, wood_golem: 4, mana_bird: 4 },
        bannerTitle: '加時試煉 — 新術式實戰測試',
        bannerSubtitle: '用剛剛點好的技能與數值迎戰更密集的魔物潮！',
      },
      {
        startSec: 30,
        endSec: 60,
        spawnInterval: 0.52,
        maxEnemies: 64,
        weights: { slime: 3, wood_golem: 5, mana_bird: 5 },
        bannerTitle: '黃昏魔物潮加速！',
        bannerSubtitle: '小心包圍，善用噴水池與石柱走位',
        spawnEliteAtSec: 36,
      },
      {
        startSec: 60,
        endSec: 90,
        spawnInterval: 0.42,
        maxEnemies: 78,
        weights: { slime: 3, wood_golem: 5, mana_bird: 6 },
        bannerTitle: '最終衝刺 — 雙菁英壓境！',
        bannerSubtitle: '撐過最後 30 秒即完成本次 MVP 試煉！',
        spawnEliteAtSec: 64,
      },
    ],
    clearCutsceneId: 'clear_ex',
    nextStageId: null,
  },
};

export const INITIAL_STAGE_ID = 'stage_1_courtyard';
