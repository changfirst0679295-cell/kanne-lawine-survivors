/**
 * Harmonious retro 16-bit fantasy pixel-art palette tuned to canonical
 * anime colors for Kanne & Lawine (Magic School era).
 */
export const PALETTE = {
  // Outlines & shadow
  outline: '#1a1826',
  shadow: 'rgba(12, 11, 22, 0.42)',

  // Kanne (Ginger-orange twin side-ups, white cold-shoulder top w/ forest-green trim, pale green shorts, silver trident staff)
  kanneHairDark: '#8f3816',
  kanneHair: '#cf6129',
  kanneHairLight: '#f09254',
  kanneWhite: '#f5f8f5',
  kanneWhiteShade: '#cbd6ce',
  kanneGreenDark: '#235930',
  kanneGreen: '#3b8248',
  kanneShorts: '#78ab7c',
  kanneShortsShade: '#538259',
  kanneBoots: '#543728',
  kanneStaff: '#a2aec2',
  kanneStaffLight: '#e0e9f7',
  kanneWaterCore: '#45d4ff',
  kanneWaterLight: '#cff7ff',

  // Lawine (Silver-grey waist-length straight hair, white wide-brimmed sun hat w/ periwinkle ribbon, lavender-blue cardigan + white ruffled blouse)
  lawineHairDark: '#788094',
  lawineHair: '#adb5c7',
  lawineHairLight: '#d8dfed',
  lawineHatWhite: '#f7f9fc',
  lawineHatShade: '#cfd8e8',
  lawineRibbonDark: '#4757b3',
  lawineRibbon: '#6a7de0',
  lawineCardigan: '#9aaaf2',
  lawineCardiganLight: '#becafa',
  lawineCardiganShade: '#6f80cc',
  lawineWhite: '#f7faff',
  lawineWhiteShade: '#d5deed',
  lawineShoe: '#6375cf',
  lawineStaff: '#9eb6d4',
  lawineIceCore: '#9ef2ff',

  // Skin & expressions
  skin: '#ffe0c8',
  skinShade: '#e3b091',
  blush: '#f59898',
  eyeDark: '#241e2e',
  eyeKanne: '#7a3b1e',
  eyeLawine: '#3660ba',
  eyeWhite: '#ffffff',

  // Enemies
  slimeDark: '#197250',
  slimeMid: '#31bf80',
  slimeLight: '#97f5c4',

  golemDark: '#573621',
  golemMid: '#96633c',
  golemLight: '#c99361',
  golemRune: '#ffbf3b',

  birdDark: '#422269',
  birdMid: '#7d4ac2',
  birdLight: '#b985ff',
  birdBeak: '#ffd95e',

  eliteDark: '#2f3548',
  eliteMid: '#56617d',
  eliteLight: '#8e9bb8',
  eliteGold: '#f7c548',
  eliteCore: '#ff5263',

  // Elements & FX
  waterDeep: '#1d7db8',
  waterMid: '#3fc2f5',
  waterBright: '#b5f3ff',
  iceDeep: '#4f88e8',
  iceMid: '#98e2ff',
  iceBright: '#f0fdff',
  arcaneGold: '#ffe999',
  arcaneWhite: '#ffffff',
  herbGreen: '#4be07a',
  herbDark: '#1f7a44',
} as const;
