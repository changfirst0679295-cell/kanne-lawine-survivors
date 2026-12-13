import type { StatConfig, StatId } from '../types.js';

export const STATS: Record<StatId, StatConfig> = {
  power: {
    id: 'power',
    name: '魔力強度',
    shortDesc: '提升所有魔法傷害',
    perRankLabel: '傷害 +10%',
    maxRank: 10,
  },
  haste: {
    id: 'haste',
    name: '詠唱速度',
    shortDesc: '縮短技能施放間隔',
    perRankLabel: '冷卻 -7%',
    maxRank: 8,
  },
  area: {
    id: 'area',
    name: '術式範圍',
    shortDesc: '擴大水窪、冰環與爆炸半徑',
    perRankLabel: '範圍 +10%',
    maxRank: 8,
  },
  speed: {
    id: 'speed',
    name: '靈活腳程',
    shortDesc: '提升走位與閃避速度',
    perRankLabel: '移速 +6%',
    maxRank: 8,
  },
  vitality: {
    id: 'vitality',
    name: '強韌體力',
    shortDesc: '增加生命上限並立刻回血',
    perRankLabel: 'HP +15',
    maxRank: 10,
  },
  magnet: {
    id: 'magnet',
    name: '魔力感知',
    shortDesc: '擴大經驗結晶的自動吸取距離',
    perRankLabel: '吸取 +22%',
    maxRank: 8,
  },
};

export const STAT_LIST: readonly StatConfig[] = [
  STATS.power,
  STATS.haste,
  STATS.area,
  STATS.speed,
  STATS.vitality,
  STATS.magnet,
];
