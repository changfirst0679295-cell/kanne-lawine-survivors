import type { CharacterId, QuickPerkOption, SkillConfig, SkillId } from '../types.js';

export interface SkillUpgradeRequirement {
  spCost: number;
  minPlayerLevel: number;
}

/**
 * Escalating SP cost & character level gate so players cannot rush a MAX Lv.5
 * skill during early Magic School drills — encouraging gradual multi-stage growth.
 */
export const SKILL_UPGRADE_REQUIREMENTS: Record<number, SkillUpgradeRequirement> = {
  1: { spCost: 1, minPlayerLevel: 2 },  // Lv.1 -> Lv.2
  2: { spCost: 2, minPlayerLevel: 4 },  // Lv.2 -> Lv.3
  3: { spCost: 3, minPlayerLevel: 7 },  // Lv.3 -> Lv.4
  4: { spCost: 4, minPlayerLevel: 10 }, // Lv.4 -> Lv.5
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
      { damage: 19, cooldown: 0.72, count: 1, radius: 20, pierce: 1, duration: 3.5, speed: 240, summary: '基礎水彈 + 小水花潮濕' },
      { damage: 23, cooldown: 0.66, count: 1, radius: 24, pierce: 2, duration: 3.8, speed: 250, summary: '穿透 +1、水花範圍與傷害提升' },
      { damage: 28, cooldown: 0.60, count: 2, radius: 28, pierce: 2, duration: 4.0, speed: 260, summary: '雙發水彈、穩定控場濺射' },
      { damage: 34, cooldown: 0.54, count: 2, radius: 32, pierce: 3, duration: 4.4, speed: 270, summary: '高穿透 3 體＋廣域水花' },
      { damage: 43, cooldown: 0.46, count: 3, radius: 38, pierce: 3, duration: 5.0, speed: 285, summary: '三連高壓水彈＋大水花！' },
    ],
  },
  spring_puddle: {
    id: 'spring_puddle',
    name: '湧泉水窪',
    subtitle: '康涅專屬・水系',
    owner: 'kanne',
    element: 'water',
    description: '在附近地面喚出持續水潭，經過的魔物持續受水壓傷害、緩速並潮濕。',
    iconKey: 'spring_puddle',
    levels: [
      { damage: 7, cooldown: 3.4, count: 1, radius: 34, pierce: 0, duration: 5.0, speed: 0, summary: '生成持續 5 秒的湧泉水窪' },
      { damage: 10, cooldown: 3.1, count: 1, radius: 42, pierce: 0, duration: 5.5, speed: 0, summary: '水窪範圍擴大、持續更久' },
      { damage: 13, cooldown: 2.8, count: 2, radius: 44, pierce: 0, duration: 6.0, speed: 0, summary: '同時召喚 2 處湧泉水窪' },
      { damage: 16, cooldown: 2.5, count: 2, radius: 52, pierce: 0, duration: 6.5, speed: 0, summary: '大幅擴大面積與水壓傷害' },
      { damage: 21, cooldown: 2.2, count: 3, radius: 58, pierce: 0, duration: 7.5, speed: 0, summary: '三連大水窪覆蓋全場！' },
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
      { damage: 12, cooldown: 0.45, count: 2, radius: 34, pierce: 99, duration: 3.0, speed: 3.2, summary: '2 顆旋轉水球護身擊退' },
      { damage: 15, cooldown: 0.40, count: 3, radius: 38, pierce: 99, duration: 3.5, speed: 3.6, summary: '水球增至 3 顆、轉速提升' },
      { damage: 19, cooldown: 0.36, count: 4, radius: 42, pierce: 99, duration: 3.8, speed: 4.0, summary: '4 顆水球形成穩定防線' },
      { damage: 24, cooldown: 0.32, count: 5, radius: 46, pierce: 99, duration: 4.2, speed: 4.4, summary: '5 顆高速水球強力壓制' },
      { damage: 30, cooldown: 0.28, count: 6, radius: 52, pierce: 99, duration: 4.5, speed: 5.0, summary: '六星水環絕壁護身！' },
    ],
  },
  ice_arrow: {
    id: 'ice_arrow',
    name: '冰箭・ネプテュア',
    subtitle: '拉比涅專屬・冰系',
    owner: 'lawine',
    element: 'ice',
    description: '自動鎖敵發射貫穿冰箭；命中潮濕或水邊敵人直接凍結並觸發碎冰暴擊！',
    iconKey: 'ice_arrow',
    levels: [
      { damage: 20, cooldown: 0.78, count: 1, radius: 7, pierce: 2, duration: 1.8, speed: 305, summary: '貫穿 2 體的銳利冰箭' },
      { damage: 25, cooldown: 0.72, count: 1, radius: 7, pierce: 3, duration: 2.0, speed: 320, summary: '穿透 +1、傷害與凍結提升' },
      { damage: 30, cooldown: 0.65, count: 2, radius: 8, pierce: 3, duration: 2.2, speed: 335, summary: '雙發冰箭、壓制直線魔物' },
      { damage: 37, cooldown: 0.58, count: 2, radius: 8, pierce: 4, duration: 2.5, speed: 350, summary: '高穿透 4 體、碎冰連發' },
      { damage: 46, cooldown: 0.50, count: 3, radius: 9, pierce: 5, duration: 2.8, speed: 370, summary: '三連極速貫穿冰矢風暴！' },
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
      { damage: 18, cooldown: 3.4, count: 1, radius: 56, pierce: 99, duration: 1.8, speed: 0, summary: '中範圍寒氣爆發與緩速' },
      { damage: 24, cooldown: 3.0, count: 1, radius: 68, pierce: 99, duration: 2.1, speed: 0, summary: '爆發範圍擴大、冷卻縮短' },
      { damage: 31, cooldown: 2.7, count: 1, radius: 80, pierce: 99, duration: 2.4, speed: 0, summary: '極寒脈衝、凍結時長提升' },
      { damage: 39, cooldown: 2.3, count: 1, radius: 94, pierce: 99, duration: 2.7, speed: 0, summary: '大範圍清場寒冰環' },
      { damage: 50, cooldown: 1.9, count: 1, radius: 112, pierce: 99, duration: 3.2, speed: 0, summary: '絕對零度領域爆發！' },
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
      { damage: 30, cooldown: 2.9, count: 1, radius: 30, pierce: 99, duration: 2.0, speed: 0, summary: '鎖定怪群降下 1 根冰柱' },
      { damage: 38, cooldown: 2.6, count: 2, radius: 34, pierce: 99, duration: 2.2, speed: 0, summary: '同時降下 2 根冰柱' },
      { damage: 47, cooldown: 2.3, count: 2, radius: 40, pierce: 99, duration: 2.4, speed: 0, summary: '衝擊範圍與爆發傷害大增' },
      { damage: 58, cooldown: 2.0, count: 3, radius: 44, pierce: 99, duration: 2.6, speed: 0, summary: '3 連冰柱轟炸怪潮' },
      { damage: 72, cooldown: 1.7, count: 4, radius: 50, pierce: 99, duration: 3.0, speed: 0, summary: '4 連巨型冰槍審判！' },
    ],
  },
  zoltraak: {
    id: 'zoltraak',
    name: '一般攻擊魔法',
    subtitle: '魔法學校通用・魔力',
    owner: 'shared',
    element: 'arcane',
    description: '現代魔法基礎「ゾルトラーク」——高精準瞬發魔力光束狙擊最近威脅。',
    iconKey: 'zoltraak',
    levels: [
      { damage: 24, cooldown: 1.9, count: 1, radius: 10, pierce: 1, duration: 0.22, speed: 0, summary: '精準狙擊單體高威脅目標' },
      { damage: 31, cooldown: 1.7, count: 2, radius: 10, pierce: 1, duration: 0.22, speed: 0, summary: '同時鎖定 2 體發射魔力光束' },
      { damage: 39, cooldown: 1.5, count: 2, radius: 12, pierce: 1, duration: 0.24, speed: 0, summary: '威力大幅強化、冷卻縮短' },
      { damage: 48, cooldown: 1.3, count: 3, radius: 12, pierce: 1, duration: 0.24, speed: 0, summary: '三線齊發快速點殺菁英' },
      { damage: 60, cooldown: 1.1, count: 4, radius: 14, pierce: 1, duration: 0.26, speed: 0, summary: '四連極速魔導狙擊！' },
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
      { damage: 16, cooldown: 9.0, count: 1, radius: 46, pierce: 99, duration: 0, speed: 0, summary: '9 秒生成一次防禦護盾＋震退' },
      { damage: 22, cooldown: 7.5, count: 1, radius: 54, pierce: 99, duration: 0, speed: 0, summary: '重整時間縮短至 7.5 秒' },
      { damage: 28, cooldown: 6.2, count: 1, radius: 62, pierce: 99, duration: 0, speed: 0, summary: '反震範圍擴大、反傷提高' },
      { damage: 35, cooldown: 5.0, count: 1, radius: 72, pierce: 99, duration: 0, speed: 0, summary: '高頻結界大幅提高容錯' },
      { damage: 45, cooldown: 3.8, count: 1, radius: 84, pierce: 99, duration: 0, speed: 0, summary: '極速蜂巢防禦陣＋大反震！' },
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
    desc: '本關傷害 +12%',
    stat: 'powerPct',
    value: 0.12,
  },
  {
    id: 'qp_haste',
    name: '快速詠唱',
    desc: '本關冷卻 -8%',
    stat: 'hastePct',
    value: 0.08,
  },
  {
    id: 'qp_speed',
    name: '輕盈步法',
    desc: '本關移速 +9%',
    stat: 'speedPct',
    value: 0.09,
  },
  {
    id: 'qp_area',
    name: '術式擴張',
    desc: '本關技能範圍 +12%',
    stat: 'areaPct',
    value: 0.12,
  },
  {
    id: 'qp_magnet',
    name: '魔力收束',
    desc: '本關拾取範圍 +28%',
    stat: 'magnetPct',
    value: 0.28,
  },
  {
    id: 'qp_heal',
    name: '應急治療',
    desc: '立刻回復 22 HP',
    stat: 'heal',
    value: 22,
  },
];
