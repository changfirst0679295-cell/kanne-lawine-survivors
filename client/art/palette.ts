/**
 * Harmonious retro 16-bit fantasy pixel-art palette.
 * Muted stone courtyard grounds keep bright aqua water, crisp frost,
 * and character silhouettes unmistakably readable during dense swarms.
 */
export const PALETTE = {
  // Outlines & shadow
  outline: '#161422',
  shadow: 'rgba(12, 11, 22, 0.42)',

  // Kanne (Warm chestnut short hair, cream cloak, aqua water magic)
  kanneHairDark: '#82321e',
  kanneHair: '#c75a36',
  kanneHairLight: '#ea9464',
  kanneCloak: '#f4ead2',
  kanneCloakShade: '#c7b89c',
  kanneTunic: '#78503e',
  kanneTunicDark: '#4f3227',
  kanneGold: '#f5c758',
  kanneWaterCore: '#45d4ff',
  kanneWaterLight: '#cff7ff',

  // Lawine (Cobalt twin-tails, noble navy & white tunic, ice magic)
  lawineHairDark: '#1f3b85',
  lawineHair: '#3c71db',
  lawineHairLight: '#7db8ff',
  lawineDress: '#273861',
  lawineDressDark: '#17213d',
  lawineWhite: '#eef5ff',
  lawineRibbon: '#7ae8ff',
  lawineStaff: '#a7c0db',
  lawineIceCore: '#9ef2ff',

  // Skin & expressions
  skin: '#ffdcc2',
  skinShade: '#e3ad8f',
  blush: '#f59292',
  eyeDark: '#1b1a2a',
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
