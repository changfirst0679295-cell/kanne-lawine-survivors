import type { CharacterId, EnemyType, PortraitMood, SkillId } from '@shared/types.js';
import { PALETTE } from './palette.js';
import {
  bakePixelMatrix,
  bakeScaledDataUrl,
  bakeWhiteSilhouette,
  flipCanvasHorizontal,
} from './pixelRenderer.js';

export interface CharacterSpriteSet {
  right: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement]; // idle, walk1, walk2
  left: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  flashRight: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  flashLeft: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  portraits: Record<PortraitMood, HTMLCanvasElement>;
  portraitUrls: Record<PortraitMood, string>;
  previewSpriteUrl: string;
}

export interface EnemySpriteSet {
  right: [HTMLCanvasElement, HTMLCanvasElement];
  left: [HTMLCanvasElement, HTMLCanvasElement];
  flashRight: [HTMLCanvasElement, HTMLCanvasElement];
  flashLeft: [HTMLCanvasElement, HTMLCanvasElement];
}

export interface SpriteAtlas {
  characters: Record<CharacterId, CharacterSpriteSet>;
  enemies: Record<EnemyType, EnemySpriteSet>;
  skillIcons: Record<SkillId, HTMLCanvasElement>;
  skillIconUrls: Record<SkillId, string>;
  pickups: {
    xp_small: HTMLCanvasElement;
    xp_large: HTMLCanvasElement;
    herb: HTMLCanvasElement;
  };
}

// =========================================================================
// KANNE (22x24) — Ginger-orange twin side-ups, white cold-shoulder top w/
// forest-green diamond trim, pale green shorts, silver trident-like staff
// =========================================================================
const KANNE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  H: PALETTE.kanneHair,
  h: PALETTE.kanneHairLight,
  d: PALETTE.kanneHairDark,
  s: PALETTE.skin,
  p: PALETTE.blush,
  e: PALETTE.eyeKanne,
  w: PALETTE.kanneWhite,
  W: PALETTE.kanneWhiteShade,
  g: PALETTE.kanneGreen,
  G: PALETTE.kanneGreenDark,
  q: PALETTE.kanneShorts,
  Q: PALETTE.kanneShortsShade,
  k: PALETTE.kanneBoots,
  m: PALETTE.kanneStaff,
  M: PALETTE.kanneStaffLight,
  b: PALETTE.kanneWaterCore,
};

const KANNE_IDLE = [
  '.................o.o.o',
  '......oooooo.....MoMoM',
  '.....oHHhhHHo....oMMMo',
  '.ooo.oHhhHHHHo.oo.obo.',
  'oHHHoHHdHHdHHoHHo..m..',
  'odHHoHdssssdHoHHdo.m..',
  '.oo.oHsewswesHo.oo.m..',
  '....oHspssspsHo....m..',
  '....oHdssssssdHo...m..',
  '.....oodssssdoo....m..',
  '....ooggggggggoo...m..',
  '...ogwwgwggwgwwgo..m..',
  '..oswWwwggggwwWwsom...',
  '..oswWwwwggwwwWwsom...',
  '...ooWwwwwwwwwWoom....',
  '....oowwwwwwwwoo..m...',
  '....ooqqqqqqqqoo..m...',
  '....oQqqqooqqqQo..m...',
  '....oQqqo..oqqQo..m...',
  '.....ooo....ooo...o...',
  '.....os......so.......',
  '.....okk....kko.......',
  '.....okk....kko.......',
  '.....ooo....ooo.......',
];

const KANNE_WALK1 = [
  '..................o.o.',
  '.................MoMoM',
  '......oooooo.....oMMMo',
  '.oo..oHHhhHHo..oo.obo.',
  'oHHHoHhhHHHHHoHHo..m..',
  'odHHoHHdHHdHHoHHdo.m..',
  '.oo.oHdssssdHo.oo..m..',
  '....oHsewswesHo....m..',
  '....oHspssspsHo....m..',
  '.....oHdssssdHo....m..',
  '....ooggggggggoo..m...',
  '...ogwwgwggwgwwgom....',
  '..oswWwwggggwwWwsom...',
  '..oswWwwwggwwwWwso.m..',
  '...ooWwwwwwwwwWoo..m..',
  '....oowwwwwwwwoo...m..',
  '....ooqqqqqqqqoo...m..',
  '....oQqqqooqqqQo...m..',
  '...oQqqo....oqqQo..o..',
  '...ooo........ooo.....',
  '...os..........so.....',
  '..okk..........kko....',
  '..ooo..........kko....',
  '...............ooo....',
];

const KANNE_WALK2 = [
  '.................o.o.o',
  '.................MoMoM',
  '......oooooo.....oMMMo',
  '..oo.oHHhhHHo.oo..obo.',
  '.oHHoHhhHHHHHoHHo..m..',
  '.odHoHHdHHdHHoHdo..m..',
  '..o.oHdssssdHo.o...m..',
  '....oHsewswesHo....m..',
  '....oHspssspsHo....m..',
  '.....oHdssssdHo....m..',
  '....ooggggggggoo...m..',
  '...ogwwgwggwgwwgo..m..',
  '..oswWwwggggwwWwsom...',
  '..oswWwwwggwwwWwsom...',
  '...ooWwwwwwwwwWoom....',
  '....oowwwwwwwwoo..m...',
  '....ooqqqqqqqqoo..m...',
  '.....oQqqooqqQo...m...',
  '.....oqqo..oqqo...m...',
  '......oo....oo....o...',
  '......os....so........',
  '.....okk....kko.......',
  '.....ooo....ooo.......',
  '......................',
];

// =========================================================================
// LAWINE (22x24) — Wide-brimmed white sun hat w/ periwinkle ribbon,
// waist-length straight silver-grey hair, lavender-blue cardigan over white
// ruffled blouse, white skirt & knee-high socks, periwinkle shoes, ice staff
// =========================================================================
const LAWINE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  W: PALETTE.lawineHatWhite,
  S: PALETTE.lawineHatShade,
  r: PALETTE.lawineRibbon,
  R: PALETTE.lawineRibbonDark,
  H: PALETTE.lawineHair,
  h: PALETTE.lawineHairLight,
  d: PALETTE.lawineHairDark,
  s: PALETTE.skin,
  e: PALETTE.eyeLawine,
  w: PALETTE.lawineWhite,
  q: PALETTE.lawineWhiteShade,
  c: PALETTE.lawineCardigan,
  C: PALETTE.lawineCardiganShade,
  L: PALETTE.lawineCardiganLight,
  k: PALETTE.lawineShoe,
  m: PALETTE.lawineStaff,
  b: PALETTE.lawineIceCore,
  a: '#ffffff',
};

const LAWINE_IDLE = [
  '.....oooooooo.........',
  '...ooWWWWWWWWoo....o..',
  '..oWWWWWWWWWWWSo..obo.',
  '.oRRRRrrrrrrrrRRo.oao.',
  'oSSWWWWWWWWWWWWSSoobo.',
  '.ooHhhHHHHHHhhHoo..m..',
  '..oHdHHHHHHHHdHo...m..',
  '..oHdHssssssHdHo...m..',
  '..oHdseswswesdHo...m..',
  '..oHdssssssssdHo...m..',
  '..oHdoLcwwcLoHHo...m..',
  '..oHdoLcwqwcLHoHo..m..',
  '..oHdoCcwwwcCHoHoom...',
  '..oHdoCcwqwcCHoHoo.m..',
  '..odHooCwwwCooHd...m..',
  '..odHoowwwwwwoHd...m..',
  '..odHoqwqqqqwqHd...m..',
  '...oHooqqqqqqoHo...m..',
  '...oo..ow..wo..o...m..',
  '.......ow..wo......o..',
  '.......ow..wo.........',
  '......okk..kko........',
  '......ooo..ooo........',
  '......................',
];

const LAWINE_WALK1 = [
  '......................',
  '.....oooooooo......o..',
  '...ooWWWWWWWWoo...obo.',
  '..oWWWWWWWWWWWSo..oao.',
  '.oRRRRrrrrrrrrRRo.obo.',
  'oSSWWWWWWWWWWWWSSo.m..',
  '.ooHhhHHHHHHhhHoo..m..',
  '..oHdHHHHHHHHdHo...m..',
  '..oHdHssssssHdHo...m..',
  '..oHdseswswesdHo...m..',
  '..oHdssssssssdHo...m..',
  '.oHHdoLcwwcLoHHo...m..',
  '.oHHdoLcwqwcLHoHoom...',
  '.oHHdoCcwwwcCHoHoo.m..',
  '.odHdoCcwqwcCHoH...m..',
  '.odHooCwwwwwCooH...m..',
  '.odHoowwwwwwwwHo...m..',
  '..oHooqwqqqqwqHo...m..',
  '..oo..ow....wo.....o..',
  '.....ow......wo.......',
  '.....ow......wo.......',
  '....okk......kko......',
  '....ooo......ooo......',
  '......................',
];

const LAWINE_WALK2 = [
  '......................',
  '.....oooooooo.........',
  '...ooWWWWWWWWoo....o..',
  '..oWWWWWWWWWWWSo..obo.',
  '.oRRRRrrrrrrrrRRo.oao.',
  'oSSWWWWWWWWWWWWSSoobo.',
  '.ooHhhHHHHHHhhHoo..m..',
  '..oHdHHHHHHHHdHo...m..',
  '..oHdHssssssHdHo...m..',
  '..oHdseswswesdHo...m..',
  '..oHdssssssssdHo...m..',
  '..oHdoLcwwcLoHHo...m..',
  '..oHdoLcwqwcLHoHo..m..',
  '..oHdoCcwwwcCHoHoom...',
  '..oHdoCcwqwcCHoHoo.m..',
  '..odHooCwwwCooHd...m..',
  '..odHoowwwwwwoHd...m..',
  '..odHoqwqqqqwqHd...m..',
  '...oHooqqqqqqoHo...m..',
  '....o..ow..wo..o...o..',
  '.......ow..wo.........',
  '.......kk..kk.........',
  '.......oo..oo.........',
  '......................',
];

// =========================================================================
// 32x32 EXPRESSIVE PIXEL PORTRAITS (Modeled directly after anime designs!)
// =========================================================================
function buildKannePortrait(mood: PortraitMood): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Portrait background (warm teal-slate academy tint)
  px(0, 0, 32, 32, '#1d2738');
  px(1, 1, 30, 30, '#273a4f');

  // Back hair & twin side-ups sticking out left & right!
  // Left twin-tail tuft
  px(2, 13, 5, 6, PALETTE.outline);
  px(3, 14, 4, 4, PALETTE.kanneHair);
  px(2, 12, 3, 2, PALETTE.kanneHairLight);
  px(3, 17, 3, 2, PALETTE.kanneHairDark);
  // Right twin-tail tuft
  px(25, 13, 5, 6, PALETTE.outline);
  px(25, 14, 4, 4, PALETTE.kanneHair);
  px(27, 12, 3, 2, PALETTE.kanneHairLight);
  px(26, 17, 3, 2, PALETTE.kanneHairDark);
  // Small dark hair ties holding side-ups
  px(6, 14, 2, 3, PALETTE.kanneGreenDark);
  px(24, 14, 2, 3, PALETTE.kanneGreenDark);

  // Main rounded crown & side hair silhouette
  px(10, 4, 12, 1, PALETTE.outline);
  px(8, 5, 16, 16, PALETTE.outline);
  px(7, 7, 18, 14, PALETTE.outline);
  px(10, 5, 12, 14, PALETTE.kanneHair);
  px(9, 6, 14, 13, PALETTE.kanneHair);
  px(8, 8, 16, 12, PALETTE.kanneHair);
  // Hair highlight band
  px(10, 6, 12, 2, PALETTE.kanneHairLight);
  px(11, 8, 3, 2, PALETTE.kanneHairLight);
  px(18, 8, 3, 2, PALETTE.kanneHairLight);
  // Side locks framing face
  px(8, 14, 2, 7, PALETTE.kanneHairDark);
  px(22, 14, 2, 7, PALETTE.kanneHairDark);

  // Neck & White cold-shoulder top with iconic forest-green diamond collar!
  px(13, 20, 6, 4, PALETTE.skinShade);
  px(14, 20, 4, 3, PALETTE.skin);
  // White shirt & shoulders
  px(5, 24, 22, 7, PALETTE.outline);
  px(6, 25, 20, 6, PALETTE.kanneWhite);
  px(6, 29, 20, 2, PALETTE.kanneWhiteShade);
  // Cold-shoulder skin cutouts w/ green border
  px(6, 25, 4, 2, PALETTE.kanneGreen);
  px(7, 26, 2, 2, PALETTE.skin);
  px(22, 25, 4, 2, PALETTE.kanneGreen);
  px(23, 26, 2, 2, PALETTE.skin);
  // Forest-green V / diamond chest collar trim
  px(11, 24, 10, 2, PALETTE.kanneGreenDark);
  px(12, 25, 8, 2, PALETTE.kanneGreen);
  px(13, 27, 6, 2, PALETTE.kanneGreen);
  px(14, 29, 4, 1, PALETTE.kanneGreenDark);
  // Diamond skin window inside green trim
  px(14, 26, 4, 2, PALETTE.skin);
  px(15, 25, 2, 1, PALETTE.skin);

  // Face oval
  px(10, 10, 12, 11, PALETTE.skin);
  px(11, 20, 10, 1, PALETTE.skinShade);

  // Blunt parted ginger bangs overlapping forehead
  px(10, 9, 12, 3, PALETTE.kanneHair);
  px(11, 11, 3, 2, PALETTE.kanneHair);
  px(15, 11, 2, 3, PALETTE.kanneHairDark);
  px(18, 11, 3, 2, PALETTE.kanneHair);

  // Eyes, brows, cheeks, mouth by mood
  if (mood === 'flustered') {
    // Tightly shut wincing > < eyes like the anime screenshot + big crying/panicked mouth + sweat drop!
    px(11, 14, 3, 1, PALETTE.eyeDark);
    px(12, 15, 2, 1, PALETTE.eyeDark);
    px(11, 16, 3, 1, PALETTE.eyeDark);

    px(18, 14, 3, 1, PALETTE.eyeDark);
    px(18, 15, 2, 1, PALETTE.eyeDark);
    px(18, 16, 3, 1, PALETTE.eyeDark);

    // Blush & open wailing mouth
    px(10, 17, 2, 1, PALETTE.blush);
    px(20, 17, 2, 1, PALETTE.blush);
    px(14, 17, 4, 3, '#d9777f');
    px(14, 17, 4, 1, '#a6444e');
    // Blue sweat drop
    px(26, 8, 2, 3, '#6ce2ff');
    px(26, 8, 1, 1, '#ffffff');
  } else if (mood === 'smile') {
    // Happy bright curved eyes ^ ^
    px(11, 14, 3, 1, PALETTE.eyeDark);
    px(11, 15, 1, 1, PALETTE.eyeDark);
    px(13, 15, 1, 1, PALETTE.eyeDark);

    px(18, 14, 3, 1, PALETTE.eyeDark);
    px(18, 15, 1, 1, PALETTE.eyeDark);
    px(20, 15, 1, 1, PALETTE.eyeDark);

    px(10, 16, 2, 1, PALETTE.blush);
    px(20, 16, 2, 1, PALETTE.blush);
    // Cheerful smile
    px(14, 18, 4, 2, '#d4666e');
    px(14, 18, 4, 1, '#ffffff');
  } else {
    // Expressive warm amber-brown anime eyes
    px(11, 14, 3, 3, PALETTE.eyeKanne);
    px(11, 14, 1, 1, '#ffffff');
    px(11, 13, 3, 1, PALETTE.eyeDark);

    px(18, 14, 3, 3, PALETTE.eyeKanne);
    px(18, 14, 1, 1, '#ffffff');
    px(18, 13, 3, 1, PALETTE.eyeDark);

    if (mood === 'angry') {
      // Determined angled eyebrows
      px(11, 12, 2, 1, PALETTE.kanneHairDark);
      px(13, 13, 1, 1, PALETTE.kanneHairDark);
      px(19, 12, 2, 1, PALETTE.kanneHairDark);
      px(18, 13, 1, 1, PALETTE.kanneHairDark);
      px(14, 18, 4, 1, '#b04e56');
    } else {
      // Neutral soft blush & gentle mouth
      px(10, 17, 2, 1, PALETTE.blush);
      px(20, 17, 2, 1, PALETTE.blush);
      px(15, 18, 2, 1, '#c46a6a');
    }
  }

  return c;
}

function buildLawinePortrait(mood: PortraitMood): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Portrait background (cool twilight-indigo)
  px(0, 0, 32, 32, '#1a2036');
  px(1, 1, 30, 30, '#252f4d');

  // Long straight silver-grey hair draping behind shoulders!
  px(6, 10, 20, 21, PALETTE.outline);
  px(7, 11, 18, 20, PALETTE.lawineHair);
  px(7, 13, 2, 18, PALETTE.lawineHairDark);
  px(23, 13, 2, 18, PALETTE.lawineHairDark);
  px(9, 12, 2, 18, PALETTE.lawineHairLight);
  px(21, 12, 2, 18, PALETTE.lawineHairLight);

  // Iconic BIG WHITE WIDE-BRIMMED SUN HAT with periwinkle ribbon & bow!
  // Rounded hat dome
  px(11, 2, 10, 1, PALETTE.outline);
  px(9, 3, 14, 5, PALETTE.outline);
  px(11, 3, 10, 5, PALETTE.lawineHatWhite);
  px(10, 4, 12, 4, PALETTE.lawineHatWhite);
  px(12, 3, 8, 2, '#ffffff');
  // Ribbon band across dome + bow on right side
  px(9, 6, 14, 2, PALETTE.lawineRibbon);
  px(21, 5, 4, 4, PALETTE.outline);
  px(22, 6, 2, 2, PALETTE.lawineRibbon);
  px(23, 8, 2, 3, PALETTE.lawineRibbonDark);
  // Wide white hat brim sweeping across top!
  px(2, 7, 28, 4, PALETTE.outline);
  px(3, 8, 26, 2, PALETTE.lawineHatWhite);
  px(4, 9, 24, 1, PALETTE.lawineHatShade);

  // Neck & Periwinkle cardigan over white ruffled blouse!
  px(13, 20, 6, 4, PALETTE.skinShade);
  px(14, 20, 4, 3, PALETTE.skin);
  px(6, 24, 20, 7, PALETTE.outline);
  // Lavender-blue cardigan shoulders & sides
  px(7, 25, 18, 6, PALETTE.lawineCardigan);
  px(7, 25, 4, 2, PALETTE.lawineCardiganLight);
  px(21, 25, 4, 2, PALETTE.lawineCardiganLight);
  px(7, 29, 5, 2, PALETTE.lawineCardiganShade);
  px(20, 29, 5, 2, PALETTE.lawineCardiganShade);
  // White ruffled blouse center panel
  px(12, 24, 8, 7, PALETTE.lawineWhite);
  px(13, 26, 6, 1, PALETTE.lawineWhiteShade);
  px(13, 28, 6, 1, PALETTE.lawineWhiteShade);
  // Cardigan inner hem border
  px(11, 25, 1, 6, PALETTE.lawineCardiganShade);
  px(20, 25, 1, 6, PALETTE.lawineCardiganShade);

  // Face oval
  px(10, 11, 12, 10, PALETTE.skin);
  px(11, 20, 10, 1, PALETTE.skinShade);

  // Signature straight blunt silver-grey bangs right under hat brim!
  px(9, 10, 14, 3, PALETTE.lawineHair);
  px(10, 10, 12, 1, PALETTE.lawineHairDark);
  px(11, 11, 10, 1, PALETTE.lawineHairLight);
  // Side silver-grey hair framing cheeks
  px(9, 12, 2, 11, PALETTE.lawineHair);
  px(21, 12, 2, 11, PALETTE.lawineHair);

  // Cool blue half-lidded / sharp anime eyes & expression
  if (mood === 'angry') {
    // Scowling cool eyebrows + sharp blue gaze
    px(11, 13, 3, 1, PALETTE.outline);
    px(18, 13, 3, 1, PALETTE.outline);
    px(12, 14, 2, 1, PALETTE.outline);
    px(18, 14, 2, 1, PALETTE.outline);

    px(11, 15, 3, 2, PALETTE.eyeLawine);
    px(11, 15, 1, 1, '#c7e8ff');
    px(18, 15, 3, 2, PALETTE.eyeLawine);
    px(18, 15, 1, 1, '#c7e8ff');

    // Irritated scolding mouth
    px(14, 18, 4, 1, '#b8535c');
    px(15, 19, 2, 1, '#8c3b42');
  } else if (mood === 'smile') {
    // Calm confident eyes + proud small smile
    px(11, 14, 3, 1, PALETTE.outline);
    px(18, 14, 3, 1, PALETTE.outline);
    px(11, 15, 3, 2, PALETTE.eyeLawine);
    px(11, 15, 1, 1, '#ffffff');
    px(18, 15, 3, 2, PALETTE.eyeLawine);
    px(18, 15, 1, 1, '#ffffff');

    px(10, 17, 2, 1, PALETTE.blush);
    px(20, 17, 2, 1, PALETTE.blush);
    px(14, 18, 4, 1, '#c7616b');
    px(15, 19, 2, 1, '#c7616b');
  } else if (mood === 'flustered') {
    // Surprised wider blue eyes + soft blush + tiny sweat drop
    px(11, 13, 3, 1, PALETTE.outline);
    px(18, 13, 3, 1, PALETTE.outline);
    px(11, 14, 3, 3, PALETTE.eyeLawine);
    px(11, 14, 1, 1, '#ffffff');
    px(18, 14, 3, 3, PALETTE.eyeLawine);
    px(18, 14, 1, 1, '#ffffff');

    px(10, 17, 2, 1, PALETTE.blush);
    px(20, 17, 2, 1, PALETTE.blush);
    px(15, 18, 2, 1, '#b85c66');
    px(25, 12, 2, 3, '#7ae8ff');
  } else {
    // Iconic deadpan aloof expression from the anime screenshot!
    px(11, 14, 3, 1, PALETTE.outline);
    px(18, 14, 3, 1, PALETTE.outline);
    px(11, 15, 3, 2, PALETTE.eyeLawine);
    px(12, 15, 1, 1, '#c7e8ff');
    px(18, 15, 3, 2, PALETTE.eyeLawine);
    px(19, 15, 1, 1, '#c7e8ff');
    // Tiny flat calm mouth
    px(15, 18, 2, 1, '#ad7878');
  }

  return c;
}

// ============================================================
// ENEMY SPRITES (2 animation frames each)
// ============================================================
const SLIME_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: PALETTE.slimeDark,
  m: PALETTE.slimeMid,
  l: PALETTE.slimeLight,
  w: '#ffffff',
  e: '#0d261c',
};

const SLIME_F1 = [
  '....oooooo....',
  '..oommllmmmo..',
  '.omllwmmmmmdo.',
  '.omlmmmmmmmmo.',
  'ommmmmmmmmmmmo',
  'ommmemmmmemmmo',
  'ommmmmmmmmmmmo',
  'odmmmmmmmmmdmo',
  'oddddddddddddo',
  '.oooooooooooo.',
  '..............',
  '..............',
];

const SLIME_F2 = [
  '..............',
  '..............',
  '...oooooooo...',
  '.oommllllmmmo.',
  'omllwmmmmmmmmo',
  'omlmmmmmmmmmdo',
  'ommmemmmmemmdo',
  'ommmmmmmmmmmmo',
  'odmmmmmmmmmdmo',
  'oddddddddddddo',
  '.oooooooooooo.',
  '..............',
];

const GOLEM_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: PALETTE.golemDark,
  m: PALETTE.golemMid,
  l: PALETTE.golemLight,
  r: PALETTE.golemRune,
  w: '#fff2b2',
};

const GOLEM_F1 = [
  '....oooooooo....',
  '...ollllllllo...',
  '...ommmmmmmmo...',
  '...omdmmmmddo...',
  '...ommmmmmmmo...',
  '..oooooooooooo..',
  '.olmmmmmmmmmmlo.',
  'omlmmmrrrrrmmlmo',
  'omdmmmrwwwrmmdmo',
  'omdmmmrrrrrmmdmo',
  'oddommmmmmmmoddo',
  'ooo.ommmmmmo.ooo',
  '....oddddddo....',
  '....ommoommo....',
  '....ommoommo....',
  '....oddo.oddo...',
  '...ooddo..oddo..',
  '...ooooo..oooo..',
  '................',
  '................',
];

const GOLEM_F2 = [
  '................',
  '....oooooooo....',
  '...ollllllllo...',
  '...ommmmmmmmo...',
  '...omdmmmmddo...',
  '...ommmmmmmmo...',
  '..oooooooooooo..',
  '.olmmmmmmmmmmlo.',
  'omlmmmrrrrrmmlmo',
  'omdmmmrwwwrmmdmo',
  'omdmmmrrrrrmmdmo',
  'oddommmmmmmmoddo',
  'ooo.ommmmmmo.ooo',
  '....oddddddo....',
  '....ommoommo....',
  '...ommo..ommo...',
  '...oddo..oddo...',
  '...oooo..oooo...',
  '................',
  '................',
];

const BIRD_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: PALETTE.birdDark,
  m: PALETTE.birdMid,
  l: PALETTE.birdLight,
  y: PALETTE.birdBeak,
  w: '#ffffff',
};

const BIRD_F1 = [
  '..ooo......ooo..',
  '.olllo....olllo.',
  'ollmmmo..ommmllo',
  'oommmmmoommmmmoo',
  '..oodmmmmmmmoo..',
  '....ommmmmwyo...',
  '...odmmmmmyyyo..',
  '....ooddddooo...',
  '......o..o......',
  '................',
  '................',
  '................',
];

const BIRD_F2 = [
  '................',
  '.....oooooo.....',
  '....ollllllo....',
  '...ommmmmmwyo...',
  '.oommmmmmmmyyyo.',
  'olmmmmmmmmmmoo..',
  'odddoommmmoddo..',
  '.ooo..oooo.ooo..',
  '................',
  '................',
  '................',
  '................',
];

const ELITE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: PALETTE.eliteDark,
  m: PALETTE.eliteMid,
  l: PALETTE.eliteLight,
  g: PALETTE.eliteGold,
  c: PALETTE.eliteCore,
  w: '#fff2f5',
};

const ELITE_F1 = [
  '........oooooooo........',
  '......ooggggggggoo......',
  '.....ogllmmmmmmllgo.....',
  '....ogmmmmmmmmmmmmgo....',
  '....ommmccmmmmccmmmo....',
  '....ommmcwmmmmwcmmmo....',
  '....ommmmmmmmmmmmmmo....',
  '..oooggggggggggggggooo..',
  '.ogllmmmmmmmmmmmmmmllgo.',
  'oglmmmmmmggggggmmmmmmlgo',
  'ogdmmmmmggccccggmmmmmdgo',
  'ogdmmmmmgccwwccgmmmmmdgo',
  'ogdmmmmmggccccggmmmmmdgo',
  'oddommmmmggggggmmmmmoddo',
  'oddo.ommmmmmmmmmmmo.oddo',
  'oooo.oddddddddddddo.oooo',
  '.....oggggggggggggo.....',
  '.....ommmmmmmmmmmmo.....',
  '.....ommmmo..ommmmo.....',
  '.....ommmmo..ommmmo.....',
  '.....oddddo..oddddo.....',
  '....oggdddo..odddggo....',
  '....odddddo..odddddo....',
  '....ooooooo..ooooooo....',
  '........................',
  '........................',
];

const ELITE_F2 = [
  '........................',
  '........oooooooo........',
  '......ooggggggggoo......',
  '.....ogllmmmmmmllgo.....',
  '....ogmmmmmmmmmmmmgo....',
  '....ommmccmmmmccmmmo....',
  '....ommmcwmmmmwcmmmo....',
  '....ommmmmmmmmmmmmmo....',
  '..oooggggggggggggggooo..',
  '.ogllmmmmmmmmmmmmmmllgo.',
  'oglmmmmmmggggggmmmmmmlgo',
  'ogdmmmmmggccccggmmmmmdgo',
  'ogdmmmmmgccwwccgmmmmmdgo',
  'ogdmmmmmggccccggmmmmmdgo',
  'oddommmmmggggggmmmmmoddo',
  'oddo.ommmmmmmmmmmmo.oddo',
  'oooo.oddddddddddddo.oooo',
  '.....oggggggggggggo.....',
  '.....ommmmmmmmmmmmo.....',
  '....ommmmo....ommmmo....',
  '....oddddo....oddddo....',
  '...oggdddo....odddggo...',
  '...odddddo....odddddo...',
  '...ooooooo....ooooooo...',
  '........................',
  '........................',
];

// ============================================================
// PIXEL SKILL ICONS (14x14) & PICKUPS (10x10)
// ============================================================
function bakeSkillIcons(): Record<SkillId, HTMLCanvasElement> {
  const iconColors: Record<string, string> = {
    o: PALETTE.outline,
    W: PALETTE.waterDeep,
    w: PALETTE.waterMid,
    a: PALETTE.waterBright,
    I: PALETTE.iceDeep,
    i: PALETTE.iceMid,
    f: PALETTE.iceBright,
    g: '#ffd866',
    y: '#fff7cc',
    p: '#6ec4ff',
  };

  return {
    water_bolt: bakePixelMatrix(
      [
        '..............',
        '......oo......',
        '.....oWWo.....',
        '....oWwwWo....',
        '...oWwaawWo...',
        '..oWwaaawwWo..',
        '..oWwawwwwWo..',
        '..oWwwwwwwWo..',
        '...oWwwwwWo...',
        '....ooWWoo....',
        '......oo......',
        '..............',
        '..............',
        '..............',
      ],
      iconColors,
    ),
    spring_puddle: bakePixelMatrix(
      [
        '..............',
        '......oo......',
        '.....oaao.....',
        '....oWwaWo....',
        '.....oWWo.....',
        '..............',
        '...oooooooo...',
        '.ooWWwwwwWWoo.',
        'oWWwaaawwwWWwo',
        'oWwwWWwwwwwwwo',
        '.ooWWWWWWWWoo.',
        '...oooooooo...',
        '..............',
        '..............',
      ],
      iconColors,
    ),
    aqua_orbit: bakePixelMatrix(
      [
        '.....oooo.....',
        '....oWaaWo....',
        '....oWwwWo....',
        '..oo.oooo.oo..',
        '.oW.a....a.Wo.',
        'oWao......oaWo',
        'oWwo..aa..owWo',
        'oWwo..aa..owWo',
        'oWao......oaWo',
        '.oW.a....a.Wo.',
        '..oo.oooo.oo..',
        '....oWaaWo....',
        '....oWwwWo....',
        '.....oooo.....',
      ],
      iconColors,
    ),
    ice_arrow: bakePixelMatrix(
      [
        '...........oo.',
        '..........offo',
        '.........ofifo',
        '........ofiIo.',
        '.......ofiIo..',
        '......ofiIo...',
        '.....ofiIo....',
        '....ofiIo.....',
        '...ofiIo......',
        '..ofiIo.......',
        '.oIiIo........',
        '.oIIo.........',
        '..oo..........',
        '..............',
      ],
      iconColors,
    ),
    frost_nova: bakePixelMatrix(
      [
        '......oo......',
        '......fo......',
        '..o...io...o..',
        '...o.oifo.o...',
        '....ofiffo....',
        '..ooifffifoo..',
        'ooiiffffffiioo',
        '..ooifffifoo..',
        '....ofiffo....',
        '...o.oifo.o...',
        '..o...io...o..',
        '......fo......',
        '......oo......',
        '..............',
      ],
      iconColors,
    ),
    icicle_drop: bakePixelMatrix(
      [
        '....oooooo....',
        '...oIiffiIo...',
        '...oIfffiIo...',
        '....oIffiIo...',
        '....oIffiIo...',
        '.....oIfiIo...',
        '.....oIfIo....',
        '......oIfIo...',
        '......oIIo....',
        '.......oIo....',
        '.......oo.....',
        '....oo....oo..',
        '...oiiiooiiio.',
        '..............',
      ],
      iconColors,
    ),
    zoltraak: bakePixelMatrix(
      [
        '..............',
        '.........oooo.',
        '........ogyygo',
        '.......ogyyygo',
        '......ogyygo..',
        '.....ogyygo...',
        '....ogyygo....',
        '...ogyygo.....',
        '..ogyygo......',
        '.ogyygo.......',
        '.ogggo........',
        '..ooo.........',
        '..............',
        '..............',
      ],
      iconColors,
    ),
    defense_barrier: bakePixelMatrix(
      [
        '....oooooo....',
        '...oIppppIo...',
        '..oIpffffpIo..',
        '.oIpfppppfpIo.',
        'oIpfpffffpfpIo',
        'oIpfpfppfpfpIo',
        'oIpfpfppfpfpIo',
        'oIpfpffffpfpIo',
        '.oIpfppppfpIo.',
        '..oIpffffpIo..',
        '...oIppppIo...',
        '....oooooo....',
        '..............',
        '..............',
      ],
      iconColors,
    ),
  };
}

function buildCharacterSpriteSet(
  id: CharacterId,
  frames: [string[], string[], string[]],
  colorMap: Record<string, string>,
): CharacterSpriteSet {
  const right = frames.map((f) => bakePixelMatrix(f, colorMap)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const left = right.map((c) => flipCanvasHorizontal(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const flashRight = right.map((c) => bakeWhiteSilhouette(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const flashLeft = left.map((c) => bakeWhiteSilhouette(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];

  const moods: PortraitMood[] = ['neutral', 'angry', 'flustered', 'smile'];
  const portraits = {} as Record<PortraitMood, HTMLCanvasElement>;
  const portraitUrls = {} as Record<PortraitMood, string>;
  for (const m of moods) {
    const canvas = id === 'kanne' ? buildKannePortrait(m) : buildLawinePortrait(m);
    portraits[m] = canvas;
    portraitUrls[m] = bakeScaledDataUrl(canvas, 4);
  }

  return {
    right,
    left,
    flashRight,
    flashLeft,
    portraits,
    portraitUrls,
    previewSpriteUrl: bakeScaledDataUrl(right[0], 4),
  };
}

function buildEnemySpriteSet(
  frames: [string[], string[]],
  colorMap: Record<string, string>,
): EnemySpriteSet {
  const right = frames.map((f) => bakePixelMatrix(f, colorMap)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const left = right.map((c) => flipCanvasHorizontal(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const flashRight = right.map((c) => bakeWhiteSilhouette(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  const flashLeft = left.map((c) => bakeWhiteSilhouette(c)) as [
    HTMLCanvasElement,
    HTMLCanvasElement,
  ];
  return { right, left, flashRight, flashLeft };
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const skillIcons = bakeSkillIcons();
  const skillIconUrls = {} as Record<SkillId, string>;
  for (const [id, canvas] of Object.entries(skillIcons) as Array<[SkillId, HTMLCanvasElement]>) {
    skillIconUrls[id] = bakeScaledDataUrl(canvas, 3);
  }

  const pickupColors: Record<string, string> = {
    o: PALETTE.outline,
    b: '#2d9cf0',
    l: '#9bf0ff',
    w: '#ffffff',
    g: '#f5b83d',
    y: '#fff4a8',
    h: PALETTE.herbGreen,
    d: PALETTE.herbDark,
  };

  cachedAtlas = {
    characters: {
      kanne: buildCharacterSpriteSet('kanne', [KANNE_IDLE, KANNE_WALK1, KANNE_WALK2], KANNE_COLORS),
      lawine: buildCharacterSpriteSet(
        'lawine',
        [LAWINE_IDLE, LAWINE_WALK1, LAWINE_WALK2],
        LAWINE_COLORS,
      ),
    },
    enemies: {
      slime: buildEnemySpriteSet([SLIME_F1, SLIME_F2], SLIME_COLORS),
      wood_golem: buildEnemySpriteSet([GOLEM_F1, GOLEM_F2], GOLEM_COLORS),
      mana_bird: buildEnemySpriteSet([BIRD_F1, BIRD_F2], BIRD_COLORS),
      elite_golem: buildEnemySpriteSet([ELITE_F1, ELITE_F2], ELITE_COLORS),
    },
    skillIcons,
    skillIconUrls,
    pickups: {
      xp_small: bakePixelMatrix(
        [
          '....oo....',
          '...olwo...',
          '..olbbbo..',
          '..obbbbo..',
          '...obbo...',
          '....oo....',
        ],
        pickupColors,
      ),
      xp_large: bakePixelMatrix(
        [
          '....oo....',
          '...oywo...',
          '..oyggyo..',
          '.oygggggo.',
          '.oggggggo.',
          '..oggggo..',
          '...oggo...',
          '....oo....',
        ],
        pickupColors,
      ),
      herb: bakePixelMatrix(
        [
          '...oo.oo..',
          '..ohwohho.',
          '..ohhhhdo.',
          '.ohhdhhdo.',
          '..ooddoo..',
          '....od....',
          '...odd....',
          '....oo....',
        ],
        pickupColors,
      ),
    },
  };

  return cachedAtlas;
}
