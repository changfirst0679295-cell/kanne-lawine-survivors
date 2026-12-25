import type { CharacterConfig, CharacterId } from '../types.js';

export interface WaterEmpowerBonus {
  active: boolean;
  damageMult: number;     // e.g. 1.14 at LV1 -> up to 1.50 late game
  cooldownMult: number;   // e.g. 0.88 at LV1 -> down to 0.76 late game
  areaMult: number;       // e.g. 1.14 at LV1 -> up to 1.30 late game
  armorPierceFrac: number; // Physical water mass ignores 60% of enemy armor reduction
  damagePctLabel: number; // Rounded integer % for HUD display
}

export const KANNE_WATER_CHARGE_DURATION = 5.0;

export interface BossManaExhaustion {
  tier: 0 | 1 | 2 | 3;
  speedMult: number;
  cooldownMult: number;
  damageTakenMult: number;
  paralyzed: boolean;
  nextThresholdSec: number;
}

export const BOSS_MANA_TIER1_SEC = 180; // 3:00 -> 50% depletion (-50% SPD, 2x CD, 2x DMG taken)
export const BOSS_MANA_TIER2_SEC = 240; // 4:00 -> 75% depletion (-75% SPD, 4x CD, 4x DMG taken)
export const BOSS_MANA_TIER3_SEC = 300; // 5:00 -> 100% depleted (paralyzed in place, no casting)

const BOSS_MANA_TIERS: readonly BossManaExhaustion[] = [
  { tier: 0, speedMult: 1, cooldownMult: 1, damageTakenMult: 1, paralyzed: false, nextThresholdSec: BOSS_MANA_TIER1_SEC },
  { tier: 1, speedMult: 0.5, cooldownMult: 2, damageTakenMult: 2, paralyzed: false, nextThresholdSec: BOSS_MANA_TIER2_SEC },
  { tier: 2, speedMult: 0.25, cooldownMult: 4, damageTakenMult: 4, paralyzed: false, nextThresholdSec: BOSS_MANA_TIER3_SEC },
  { tier: 3, speedMult: 0, cooldownMult: 99, damageTakenMult: 4, paralyzed: true, nextThresholdSec: BOSS_MANA_TIER3_SEC },
];

/**
 * Pure zero-allocation lookup for Boss-fight mana exhaustion pacing.
 * Shared across server sim, client co-op prediction, canvas visuals, and HUD.
 */
export function getBossManaExhaustion(bossElapsedSec: number): BossManaExhaustion {
  if (bossElapsedSec >= BOSS_MANA_TIER3_SEC) return BOSS_MANA_TIERS[3];
  if (bossElapsedSec >= BOSS_MANA_TIER2_SEC) return BOSS_MANA_TIERS[2];
  if (bossElapsedSec >= BOSS_MANA_TIER1_SEC) return BOSS_MANA_TIERS[1];
  return BOSS_MANA_TIERS[0];
}

/**
 * Canonical Kanne water-manipulation empowerment:
 * Requires real environmental water (fountain, creek, canal, flood, rain);
 * retained briefly via drawn-water momentum and scales clearly with player level!
 */
export function getKanneWaterEmpowerBonus(level: number, empowered: boolean): WaterEmpowerBonus {
  if (!empowered) {
    return {
      active: false,
      damageMult: 1,
      cooldownMult: 1,
      areaMult: 1,
      armorPierceFrac: 0,
      damagePctLabel: 0,
    };
  }
  const lvAbove = Math.max(0, level - 1);
  const dmgBonus = Math.min(0.5, 0.14 + lvAbove * 0.02);
  const cdReduction = Math.min(0.24, 0.12 + lvAbove * 0.008);
  const areaBonus = Math.min(0.3, 0.14 + lvAbove * 0.01);
  return {
    active: true,
    damageMult: 1 + dmgBonus,
    cooldownMult: 1 - cdReduction,
    areaMult: 1 + areaBonus,
    armorPierceFrac: 0.6,
    damagePctLabel: Math.round(dmgBonus * 100),
  };
}

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  kanne: {
    id: 'kanne',
    name: '康涅',
    enName: 'Kanne',
    title: '魔法學校・操水學徒',
    element: 'water',
    startingSkill: 'water_bolt',
    passiveName: '水源注魔',
    passiveDesc: '無法憑空造水；踏入天然水源可汲取水勢並維持 5 秒，依等級提升水傷（+14%～+50%）、攻速、範圍並附帶實體質量破甲',
    baseHp: 100,
    baseSpeed: 100,
    accentColor: '#4ed4ff',
  },
  lawine: {
    id: 'lawine',
    name: '拉比涅',
    enName: 'Lawine',
    title: '魔法學校・菁英結冰學徒',
    element: 'ice',
    startingSkill: 'ice_arrow',
    passiveName: '菁英魔導・絕對冰點',
    passiveDesc: '個體素質優異（全魔法傷害 +10%）；冰系命中「潮濕」敵人立即凍結並觸發碎冰暴擊（魔物 +45%／頭目 +32%）',
    baseHp: 120,
    baseSpeed: 98,
    accentColor: '#9aaaf2',
  },
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [
  CHARACTERS.kanne,
  CHARACTERS.lawine,
];
