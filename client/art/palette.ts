/**
 * Harmonious retro 16-bit fantasy pixel-art palette matched directly to
 * official character design sheets for Kanne & Lawine.
 */
export const PALETTE = {
  // Outlines & shadow
  outline: '#1a1826',
  shadow: 'rgba(12, 11, 22, 0.42)',

  // Kanne (Copper-ginger bob w/ downward flared side pigtails, white cold-shoulder crop top
  // w/ forest-green diamond trim, olive-green shorts + white belt, white thigh-high boots)
  kanneHairDark: '#8c391a',
  kanneHair: '#c75a2b',
  kanneHairLight: '#eb8d50',
  kanneWhite: '#f5f8fa',
  kanneWhiteShade: '#ced7e0',
  kanneGreenDark: '#1f522d',
  kanneGreen: '#317543',
  kanneShorts: '#619642',
  kanneShortsShade: '#426b2a',
  kanneBeltBuckle: '#8f99ad',
  kanneStaff: '#a2aec2',
  kanneStaffLight: '#e0e9f7',
  kanneWaterCore: '#45d4ff',
  kanneWaterLight: '#cff7ff',

  // Lawine (Warm ash-grey long straight hair w/ blunt bangs & side braids, royal-blue capelet
  // w/ white ruffled trim, white laced center blouse, diagonal white belt, flared royal-blue skirt,
  // white lace-up thigh-high boots w/ black toes)
  lawineHairDark: '#736f6c',
  lawineHair: '#a6a19d',
  lawineHairLight: '#ccc7c2',
  lawineBlueDark: '#1a2a6b',
  lawineBlue: '#2b44a1',
  lawineBlueLight: '#4766cf',
  lawineWhite: '#f5f7fc',
  lawineWhiteShade: '#cdd5e6',
  lawineLace: '#495066',
  lawineShoe: '#1e202c',
  lawineStaff: '#9eb6d4',
  lawineIceCore: '#9ef2ff',

  // Skin & expressions
  skin: '#ffe0c9',
  skinShade: '#e3b296',
  blush: '#f59898',
  eyeDark: '#231c29',
  eyeKanne: '#7d381e',
  eyeLawine: '#2c52ad',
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
