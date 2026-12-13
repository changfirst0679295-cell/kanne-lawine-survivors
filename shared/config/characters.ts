import type { CharacterConfig, CharacterId } from '../types.js';

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  kanne: {
    id: 'kanne',
    name: '康涅',
    enName: 'Kanne',
    title: '魔法學校・操水學徒',
    element: 'water',
    startingSkill: 'water_bolt',
    passiveName: '水源感應',
    passiveDesc: '靠近噴水池或站在水窪上時，水系冷卻 -14%、範圍 +14%',
    baseHp: 100,
    baseSpeed: 100,
    accentColor: '#4ed4ff',
  },
  lawine: {
    id: 'lawine',
    name: '拉比涅',
    enName: 'Lawine',
    title: '魔法學校・結冰學徒',
    element: 'ice',
    startingSkill: 'ice_arrow',
    passiveName: '絕對冰點',
    passiveDesc: '冰系命中「潮濕」敵人立即凍結，並觸發 +45% 碎冰暴擊',
    baseHp: 112,
    baseSpeed: 93,
    accentColor: '#9aaaf2',
  },
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [
  CHARACTERS.kanne,
  CHARACTERS.lawine,
];
