import type { CharacterId, QuickPerkOption, SkillConfig, SkillId } from '../types.js';

export interface SkillUpgradeRequirement {
  spCost: number;
  minPlayerLevel: number;
}

/**
 * Long-term escalating SP cost & player level gate (Lv.1 -> Lv.8).
 * Prevents maxing skills in early school drills and mirrors the gradual growth
 * from Magic School student toward First-Class Mage Exam readiness.
 */
export const SKILL_UPGRADE_REQUIREMENTS: Record<number, SkillUpgradeRequirement> = {
  1: { spCost: 1, minPlayerLevel: 3 },  // Lv.1 -> Lv.2
  2: { spCost: 2, minPlayerLevel: 5 },  // Lv.2 -> Lv.3
  3: { spCost: 2, minPlayerLevel: 7 },  // Lv.3 -> Lv.4
  4: { spCost: 3, minPlayerLevel: 10 }, // Lv.4 -> Lv.5
  5: { spCost: 3, minPlayerLevel: 13 }, // Lv.5 -> Lv.6
  6: { spCost: 4, minPlayerLevel: 16 }, // Lv.6 -> Lv.7
  7: { spCost: 5, minPlayerLevel: 20 }, // Lv.7 -> Lv.8
};

export function getSkillUpgradeRequirement(currentLevel: number): SkillUpgradeRequirement | null {
  return SKILL_UPGRADE_REQUIREMENTS[currentLevel] ?? null;
}

export const SKILLS: Record<SkillId, SkillConfig> = {
  water_bolt: {
    id: 'water_bolt',
    name: '水彈波',
    subtitle: '康涅專屬・水系',
    owner: 'kanne',
    element: 'water',
    description: '朝最近魔物發射水球，命中炸開水花造成濺射並附加「潮濕」狀態。',
    iconKey: 'water_bolt',
    levels: [
      { damage: 18, cooldown: 0.74, count: 1, radius: 19, pierce: 1, duration: 3.4, speed: 240, summary: '基礎水彈＋小水花潮濕' },
      { damage: 22, cooldown: 0.70, count: 1, radius: 22, pierce: 2, duration: 3.6, speed: 248, summary: '穿透 +1、水花微幅擴大' },
      { damage: 26, cooldown: 0.65, count: 2, radius: 24, pierce: 2, duration: 3.8, speed: 256, summary: '雙發水彈、穩定濺射控場' },
      { damage: 31, cooldown: 0.60, count: 2, radius: 28, pierce: 2, duration: 4.0, speed: 264, summary: '傷害與水花半徑強化' },
      { damage: 36, cooldown: 0.55, count: 2, radius: 32, pierce: 3, duration: 4.2, speed: 272, summary: '穿透增至 3 體、冷卻縮短' },
      { damage: 42, cooldown: 0.50, count: 3, radius: 35, pierce: 3, duration: 4.5, speed: 280, summary: '三連水彈齊發壓制怪群' },
      { damage: 49, cooldown: 0.46, count: 3, radius: 40, pierce: 4, duration: 4.8, speed: 290, summary: '高壓四穿透激流水彈' },
      { damage: 58, cooldown: 0.40, count: 4, radius: 46, pierce: 4, duration: 5.2, speed: 305, summary: '四連奔流高壓水彈奧義！' },
    ],
  },
  tidal_orb: {
    id: 'tidal_orb',
    name: '奔流巨球',
    subtitle: '康涅專屬・水系',
    owner: 'kanne',
    element: 'water',
    description: '將引導的水流聚成巨型高壓水球自空中壓潰砸落，造成範圍重擊、擊退與潮濕；汲取水源時體積膨脹並無視部分護甲！',
    iconKey: 'tidal_orb',
    levels: [
      { damage: 22, cooldown: 3.4, count: 1, radius: 32, pierce: 99, duration: 4.5, speed: 0, summary: '凝聚 1 顆高壓水球砸擊並擊退魔物' },
      { damage: 28, cooldown: 3.2, count: 1, radius: 36, pierce: 99, duration: 4.8, speed: 0, summary: '砸擊傷害與衝擊半徑提升' },
      { damage: 34, cooldown: 3.0, count: 2, radius: 38, pierce: 99, duration: 5.0, speed: 0, summary: '連續凝出 2 顆奔流巨球壓潰敵群' },
      { damage: 41, cooldown: 2.8, count: 2, radius: 42, pierce: 99, duration: 5.2, speed: 0, summary: '雙球重壓擴大範圍與擊退力道' },
      { damage: 49, cooldown: 2.55, count: 2, radius: 46, pierce: 99, duration: 5.5, speed: 0, summary: '高壓巨球轟炸並掛上長效潮濕' },
      { damage: 58, cooldown: 2.35, count: 3, radius: 50, pierce: 99, duration: 5.8, speed: 0, summary: '3 連奔流巨球覆蓋大範圍戰場' },
      { damage: 69, cooldown: 2.15, count: 3, radius: 54, pierce: 99, duration: 6.0, speed: 0, summary: '三連怒濤巨球粉碎敵方陣型' },
      { damage: 82, cooldown: 1.9, count: 4, radius: 60, pierce: 99, duration: 6.4, speed: 0, summary: '四連怒濤巨球天降壓潰奧義！' },
    ],
  },
  aqua_orbit: {
    id: 'aqua_orbit',
    name: '護身水環',
    subtitle: '康涅專屬・水系',
    owner: 'kanne',
    element: 'water',
    description: '水球環繞自身旋轉，擊退貼身魔物並附帶「潮濕」狀態。',
    iconKey: 'aqua_orbit',
    levels: [
      { damage: 10, cooldown: 0.48, count: 2, radius: 32, pierce: 99, duration: 3.0, speed: 3.1, summary: '2 顆旋轉水球護身擊退' },
      { damage: 13, cooldown: 0.45, count: 2, radius: 36, pierce: 99, duration: 3.2, speed: 3.4, summary: '環繞半徑與傷害提升' },
      { damage: 16, cooldown: 0.42, count: 3, radius: 38, pierce: 99, duration: 3.5, speed: 3.7, summary: '水球增至 3 顆穩定防身' },
      { damage: 20, cooldown: 0.38, count: 3, radius: 42, pierce: 99, duration: 3.8, speed: 4.0, summary: '轉速加快、擊退傷害提高' },
      { damage: 24, cooldown: 0.35, count: 4, radius: 45, pierce: 99, duration: 4.0, speed: 4.3, summary: '4 顆高速水球緊密護體' },
      { damage: 29, cooldown: 0.32, count: 5, radius: 48, pierce: 99, duration: 4.3, speed: 4.6, summary: '5 顆連環水球強力反壓' },
      { damage: 35, cooldown: 0.29, count: 5, radius: 52, pierce: 99, duration: 4.6, speed: 4.9, summary: '高速大環徑激流水壁' },
      { damage: 42, cooldown: 0.25, count: 6, radius: 56, pierce: 99, duration: 5.0, speed: 5.3, summary: '六星奔流絕壁水環奧義！' },
    ],
  },
  ice_arrow: {
    id: 'ice_arrow',
    name: '貫穿冰箭',
    subtitle: '拉比涅專屬・冰系',
    owner: 'lawine',
    element: 'ice',
    description: '自動鎖敵發射高速貫穿冰箭；命中潮濕或水邊敵人直接凍結並觸發碎冰暴擊！',
    iconKey: 'ice_arrow',
    levels: [
      { damage: 19, cooldown: 0.80, count: 1, radius: 7, pierce: 2, duration: 1.7, speed: 300, summary: '貫穿 2 體的銳利冰箭' },
      { damage: 23, cooldown: 0.75, count: 1, radius: 7, pierce: 3, duration: 1.9, speed: 312, summary: '穿透增至 3 體、傷害提升' },
      { damage: 27, cooldown: 0.70, count: 2, radius: 8, pierce: 3, duration: 2.1, speed: 325, summary: '雙發貫穿冰箭壓制直線' },
      { damage: 33, cooldown: 0.65, count: 2, radius: 8, pierce: 4, duration: 2.3, speed: 336, summary: '高穿透 4 體、凍結更久' },
      { damage: 39, cooldown: 0.60, count: 2, radius: 8, pierce: 5, duration: 2.5, speed: 348, summary: '五體貫穿疾速連射' },
      { damage: 46, cooldown: 0.55, count: 3, radius: 9, pierce: 5, duration: 2.7, speed: 360, summary: '三連發扇形貫穿冰矢' },
      { damage: 54, cooldown: 0.50, count: 3, radius: 9, pierce: 6, duration: 2.9, speed: 372, summary: '六體貫穿極寒狙擊' },
      { damage: 64, cooldown: 0.44, count: 4, radius: 10, pierce: 7, duration: 3.2, speed: 390, summary: '四連極速貫穿冰矢風暴！' },
    ],
  },
  frost_nova: {
    id: 'frost_nova',
    name: '冰霜新星',
    subtitle: '拉比涅專屬・冰系',
    owner: 'lawine',
    element: 'ice',
    description: '定期以自身為中心展開寒氣環，緩速周圍並把潮濕魔物直接冰封碎裂。',
    iconKey: 'frost_nova',
    levels: [
      { damage: 16, cooldown: 3.6, count: 1, radius: 52, pierce: 99, duration: 1.6, speed: 0, summary: '基礎範圍寒氣爆發與緩速' },
      { damage: 21, cooldown: 3.3, count: 1, radius: 60, pierce: 99, duration: 1.8, speed: 0, summary: '寒環擴大、冷卻微幅縮短' },
      { damage: 27, cooldown: 3.0, count: 1, radius: 68, pierce: 99, duration: 2.0, speed: 0, summary: '爆發傷害與凍結時間提升' },
      { damage: 33, cooldown: 2.8, count: 1, radius: 78, pierce: 99, duration: 2.2, speed: 0, summary: '大範圍極寒脈衝控場' },
      { damage: 40, cooldown: 2.5, count: 1, radius: 88, pierce: 99, duration: 2.4, speed: 0, summary: '廣域清場冰霜衝擊' },
      { damage: 48, cooldown: 2.3, count: 1, radius: 98, pierce: 99, duration: 2.7, speed: 0, summary: '高頻極凍環壓制近戰潮' },
      { damage: 57, cooldown: 2.0, count: 1, radius: 110, pierce: 99, duration: 3.0, speed: 0, summary: '超大範圍寒冰領域爆裂' },
      { damage: 68, cooldown: 1.75, count: 1, radius: 124, pierce: 99, duration: 3.4, speed: 0, summary: '絕對零度領域爆發奧義！' },
    ],
  },
  icicle_drop: {
    id: 'icicle_drop',
    name: '天降冰柱',
    subtitle: '拉比涅專屬・冰系',
    owner: 'lawine',
    element: 'ice',
    description: '鎖定魔物密集處降下巨大冰柱造成高爆範圍傷，擊中潮濕目標觸發碎冰擴散。',
    iconKey: 'icicle_drop',
    levels: [
      { damage: 26, cooldown: 3.1, count: 1, radius: 28, pierce: 99, duration: 1.8, speed: 0, summary: '鎖定怪群降下 1 根冰柱' },
      { damage: 33, cooldown: 2.9, count: 1, radius: 32, pierce: 99, duration: 2.0, speed: 0, summary: '衝擊半徑與爆發傷害提升' },
      { damage: 40, cooldown: 2.7, count: 2, radius: 34, pierce: 99, duration: 2.2, speed: 0, summary: '同時降下 2 根高爆冰柱' },
      { damage: 48, cooldown: 2.5, count: 2, radius: 38, pierce: 99, duration: 2.4, speed: 0, summary: '雙冰柱範圍與威力強化' },
      { damage: 58, cooldown: 2.2, count: 3, radius: 42, pierce: 99, duration: 2.6, speed: 0, summary: '3 連冰柱轟炸怪潮' },
      { damage: 69, cooldown: 2.0, count: 3, radius: 46, pierce: 99, duration: 2.8, speed: 0, summary: '高頻巨型冰柱連擊' },
      { damage: 82, cooldown: 1.8, count: 4, radius: 50, pierce: 99, duration: 3.0, speed: 0, summary: '4 連冰槍審判清場' },
      { damage: 98, cooldown: 1.55, count: 5, radius: 56, pierce: 99, duration: 3.4, speed: 0, summary: '五連雪崩巨型冰柱奧義！' },
    ],
  },
  zoltraak: {
    id: 'zoltraak',
    name: '一般攻擊魔法',
    subtitle: '魔法學校通用・魔力',
    owner: 'shared',
    element: 'arcane',
    description: '魔法學校必學的現代基礎攻擊術式——高精準瞬發魔力光束狙擊最近威脅。',
    iconKey: 'zoltraak',
    levels: [
      { damage: 22, cooldown: 2.0, count: 1, radius: 10, pierce: 1, duration: 0.22, speed: 0, summary: '精準狙擊單體高威脅目標' },
      { damage: 28, cooldown: 1.85, count: 1, radius: 10, pierce: 1, duration: 0.22, speed: 0, summary: '光束威力與射速小幅提升' },
      { damage: 34, cooldown: 1.70, count: 2, radius: 11, pierce: 1, duration: 0.23, speed: 0, summary: '同時鎖定 2 體發射魔力光束' },
      { damage: 42, cooldown: 1.55, count: 2, radius: 12, pierce: 1, duration: 0.24, speed: 0, summary: '雙線高輸出點殺菁英' },
      { damage: 50, cooldown: 1.40, count: 3, radius: 12, pierce: 1, duration: 0.24, speed: 0, summary: '三線齊發快速收割威脅' },
      { damage: 60, cooldown: 1.25, count: 3, radius: 13, pierce: 1, duration: 0.25, speed: 0, summary: '高速魔導連射狙擊' },
      { damage: 72, cooldown: 1.12, count: 4, radius: 14, pierce: 1, duration: 0.26, speed: 0, summary: '四線齊發精準掃蕩' },
      { damage: 86, cooldown: 0.98, count: 5, radius: 15, pierce: 1, duration: 0.28, speed: 0, summary: '五連瞬發魔導光束奧義！' },
    ],
  },
  defense_barrier: {
    id: 'defense_barrier',
    name: '防禦魔法陣',
    subtitle: '魔法學校通用・結界',
    owner: 'shared',
    element: 'arcane',
    description: '展開六角蜂巢防禦結界，自動抵擋一次傷害並震飛周圍魔物。',
    iconKey: 'defense_barrier',
    levels: [
      { damage: 14, cooldown: 10.0, count: 1, radius: 44, pierce: 99, duration: 0, speed: 0, summary: '10 秒重整一次防禦護盾＋震退' },
      { damage: 19, cooldown: 9.0, count: 1, radius: 50, pierce: 99, duration: 0, speed: 0, summary: '重整時間縮短至 9 秒' },
      { damage: 24, cooldown: 8.0, count: 1, radius: 56, pierce: 99, duration: 0, speed: 0, summary: '反震範圍與威力提升' },
      { damage: 30, cooldown: 7.0, count: 1, radius: 62, pierce: 99, duration: 0, speed: 0, summary: '穩定 7 秒護盾大幅增容錯' },
      { damage: 37, cooldown: 6.0, count: 1, radius: 68, pierce: 99, duration: 0, speed: 0, summary: '強效六角結界＋廣域擊退' },
      { damage: 45, cooldown: 5.2, count: 1, radius: 76, pierce: 99, duration: 0, speed: 0, summary: '高頻結界重整與高反傷' },
      { damage: 54, cooldown: 4.4, count: 1, radius: 84, pierce: 99, duration: 0, speed: 0, summary: '極速蜂巢護盾穩如磐石' },
      { damage: 66, cooldown: 3.6, count: 1, radius: 94, pierce: 99, duration: 0, speed: 0, summary: '3.6 秒完美防禦魔法陣奧義！' },
    ],
  },
};

export const SKILL_LIST: readonly SkillConfig[] = Object.values(SKILLS);

export function getLearnableSkillsForCharacter(characterId: CharacterId): SkillConfig[] {
  return SKILL_LIST.filter((s) => s.owner === characterId || s.owner === 'shared');
}

export const QUICK_PERK_POOL: readonly QuickPerkOption[] = [
  {
    id: 'qp_power',
    name: '魔力增幅',
    desc: '本關傷害 +10%',
    stat: 'powerPct',
    value: 0.1,
  },
  {
    id: 'qp_haste',
    name: '快速詠唱',
    desc: '本關冷卻 -7%',
    stat: 'hastePct',
    value: 0.07,
  },
  {
    id: 'qp_speed',
    name: '輕盈步法',
    desc: '本關移速 +8%',
    stat: 'speedPct',
    value: 0.08,
  },
  {
    id: 'qp_area',
    name: '術式擴張',
    desc: '本關技能範圍 +10%',
    stat: 'areaPct',
    value: 0.1,
  },
  {
    id: 'qp_magnet',
    name: '魔力收束',
    desc: '本關拾取範圍 +25%',
    stat: 'magnetPct',
    value: 0.25,
  },
  {
    id: 'qp_heal',
    name: '應急治療',
    desc: '立刻回復 20 HP',
    stat: 'heal',
    value: 20,
  },
];
