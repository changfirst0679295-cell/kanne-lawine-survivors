import type { StatConfig, StatId } from '../types.js';

/**
 * Escalating AP cost curve for base stats (Rank 0..14 -> Max 15).
 * Ranks 1-5 cost 1 AP, 6-10 cost 2 AP, 11-15 cost 3 AP (30 AP to max one stat).
 */
export function getStatUpgradeCost(currentRank: number): number {
  if (currentRank < 5) return 1;
  if (currentRank < 10) return 2;
  return 3;
}

export const STATS: Record<StatId, StatConfig> = {
  power: {
    id: 'power',
    name: '魔力強度',
    shortDesc: '提升所有魔法傷害',
    perRankLabel: '傷害 +6%',
    maxRank: 15,
  },
  haste: {
    id: 'haste',
    name: '詠唱速度',
    shortDesc: '縮短技能施放間隔',
    perRankLabel: '冷卻 -4%',
    maxRank: 15,
  },
  area: {
    id: 'area',
    name: '術式範圍',
    shortDesc: '擴大奔流巨球、冰環與爆炸半徑',
    perRankLabel: '範圍 +6%',
    maxRank: 15,
  },
  speed: {
    id: 'speed',
    name: '靈活腳程',
    shortDesc: '提升走位與閃避速度',
    perRankLabel: '移速 +4%',
    maxRank: 15,
  },
  vitality: {
    id: 'vitality',
    name: '強韌體力',
    shortDesc: '增加生命上限並立刻回血',
    perRankLabel: 'HP +12',
    maxRank: 15,
  },
  magnet: {
    id: 'magnet',
    name: '魔力感知',
    shortDesc: '擴大經驗結晶的自動吸取距離',
    perRankLabel: '吸取 +14%',
    maxRank: 15,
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
