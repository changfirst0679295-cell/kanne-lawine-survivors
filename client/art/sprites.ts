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
// KANNE (22x26) — Copper-ginger bob w/ downward flared side pigtails,
// white cold-shoulder crop top + forest-green diamond trim, bare midriff,
// white belt + olive-green shorts, WHITE THIGH-HIGH BOOTS, silver trident
// =========================================================================
const KANNE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  H: PALETTE.kanneHair,
  h: PALETTE.kanneHairLight,
  d: PALETTE.kanneHairDark,
  s: PALETTE.skin,
  S: PALETTE.skinShade,
  p: PALETTE.blush,
  e: PALETTE.eyeKanne,
  w: PALETTE.kanneWhite,
  W: PALETTE.kanneWhiteShade,
  g: PALETTE.kanneGreen,
  G: PALETTE.kanneGreenDark,
  q: PALETTE.kanneShorts,
  Q: PALETTE.kanneShortsShade,
  k: PALETTE.kanneBeltBuckle,
  m: PALETTE.kanneStaff,
  M: PALETTE.kanneStaffLight,
  b: PALETTE.kanneWaterCore,
};

const KANNE_IDLE = [
  '.................o.o.o',
  '.....ooooooo.....MoMoM',
  '...ooHHhhhHHoo...oMMMo',
  '..oHhhHHHHHhhHo...obo.',
  '..oHHHdHHHdHHHo....m..',
  '.oHHHdsssssdHHHo...m..',
  '.oHHdsewswesdHHo...m..',
  '.odHdspssspsdHdo...m..',
  '..ooddsssssddoo....m..',
  '....ooossssoo......m..',
  '...oogwgggwgwoo....m..',
  '..oswwgwggwgwwso...m..',
  '.oWwwWwwggwwWwwWo..m..',
  '.oWw.oWwwwwWo.wWoom...',
  '..oo.oGggggGo.oo.o.m..',
  '.....oossssso......m..',
  '....oowwkwwwoo.....m..',
  '....oqqqqqqqqo.....m..',
  '....oQqqooqqQo.....m..',
  '....oWwooowwWo.....m..',
  '.....os....so......o..',
  '.....ow....wo.........',
  '.....oW....Wo.........',
  '.....ow....wo.........',
  '....oWw....wWo........',
  '....ooo....ooo........',
];

const KANNE_WALK1 = [
  '..................o.o.',
  '.................MoMoM',
  '.....ooooooo.....oMMMo',
  '...ooHHhhhHHoo....obo.',
  '..oHhhHHHHHhhHo....m..',
  '..oHHHdHHHdHHHo....m..',
  '.oHHHdsssssdHHHo...m..',
  '.oHHdsewswesdHHo...m..',
  '.odHdspssspsdHdo...m..',
  '..ooddsssssddoo....m..',
  '...oogwgggwgwoo....m..',
  '..oswwgwggwgwwso...m..',
  '.oWwwWwwggwwWwwWoom...',
  '.oWw.oWwwwwWo.wWoo.m..',
  '..oo.oGggggGo.oo...m..',
  '.....oossssso......m..',
  '....oowwkwwwoo.....m..',
  '....oqqqqqqqqo.....m..',
  '...oQqqo..oqqQo....m..',
  '...oWwo....owWo....o..',
  '...os........so.......',
  '..ow..........wo......',
  '..oW..........Wo......',
  '.oWw..........wWo.....',
  '.ooo..........ooo.....',
  '......................',
];

const KANNE_WALK2 = [
  '.................o.o.o',
  '.................MoMoM',
  '.....ooooooo.....oMMMo',
  '...ooHHhhhHHoo....obo.',
  '..oHhhHHHHHhhHo....m..',
  '..oHHHdHHHdHHHo....m..',
  '.oHHHdsssssdHHHo...m..',
  '.oHHdsewswesdHHo...m..',
  '.odHdspssspsdHdo...m..',
  '..ooddsssssddoo....m..',
  '...oogwgggwgwoo....m..',
  '..oswwgwggwgwwso...m..',
  '.oWwwWwwggwwWwwWo..m..',
  '.oWw.oWwwwwWo.wWoom...',
  '..oo.oGggggGo.oo.o.m..',
  '.....oossssso......m..',
  '....oowwkwwwoo.....m..',
  '....oqqqqqqqqo.....m..',
  '.....oQqooqqo......m..',
  '.....oWwoowWo......m..',
  '......os..so.......o..',
  '.....ow....wo.........',
  '.....oW....Wo.........',
  '.....oWw..wWo.........',
  '.....ooo..ooo.........',
  '......................',
];

// =========================================================================
// LAWINE (22x26) — Warm ash-grey long straight hair w/ blunt bangs & side
// braids, royal cobalt-blue capelet w/ white ruffled trim, white laced front,
// diagonal white belt, flared blue mini-skirt w/ white trim, white lace-up
// thigh-high boots w/ black toes, silver ice-crystal staff
// =========================================================================
const LAWINE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  H: PALETTE.lawineHair,
  h: PALETTE.lawineHairLight,
  d: PALETTE.lawineHairDark,
  s: PALETTE.skin,
  e: PALETTE.eyeLawine,
  B: PALETTE.lawineBlue,
  L: PALETTE.lawineBlueLight,
  D: PALETTE.lawineBlueDark,
  w: PALETTE.lawineWhite,
  W: PALETTE.lawineWhiteShade,
  x: PALETTE.lawineLace,
  k: PALETTE.lawineShoe,
  m: PALETTE.lawineStaff,
  b: PALETTE.lawineIceCore,
  a: '#ffffff',
};

const LAWINE_IDLE = [
  '.....ooooooo.......o..',
  '...ooHHhhhHHoo....obo.',
  '..oHhhHHHHHhhHo...oao.',
  '..oHdHHHHHHHdHo...obo.',
  '..oHdHsssssHdHo....m..',
  '..oHdseswsesdHo....m..',
  '..oHdsssssssdHo....m..',
  '..oHdooowwoooHo....m..',
  '..oHoBBBBBBBBHo....m..',
  '.oHooBLBwBBLBooH...m..',
  '.oHoBBBwxwBBBoHo...m..',
  'oHoowwwwwwwwwwoHo..m..',
  '.oo.oBBwxwBBBo.ooom...',
  '...oBBoBwxBBoBo..o.m..',
  '..oBBowBBBBwBBBo...m..',
  '..oBBoBBwwBBBBBo...m..',
  '.oWBoBBBBBBwBBWWo..m..',
  '.oo.oBBBBBBBBBo.o..m..',
  '...oDBBBBBBBBBDo...m..',
  '...owwwwwwwwwww....o..',
  '....oo.os.so.oo.......',
  '.......ox.xo..........',
  '.......ow.wo..........',
  '.......ox.xo..........',
  '......okk.kko.........',
  '......ooo.ooo.........',
];

const LAWINE_WALK1 = [
  '...................o..',
  '.....ooooooo......obo.',
  '...ooHHhhhHHoo....oao.',
  '..oHhhHHHHHhhHo...obo.',
  '..oHdHHHHHHHdHo....m..',
  '..oHdHsssssHdHo....m..',
  '..oHdseswsesdHo....m..',
  '..oHdsssssssdHo....m..',
  '..oHdooowwoooHo....m..',
  '..oHoBBBBBBBBHo....m..',
  '.oHooBLBwBBLBooH...m..',
  '.oHoBBBwxwBBBoHo...m..',
  'oHoowwwwwwwwwwoHoom...',
  '.oo.oBBwxwBBBo.oo..m..',
  '...oBBoBwxBBoBo....m..',
  '..oBBowBBBBwBBBo...m..',
  '..oBBoBBBBwwBBBo...m..',
  '.oWBoBBBBBBBwBWWo..m..',
  '...oDBBBBBBBBBDo...m..',
  '...owwwwwwwwwww....o..',
  '....ooos...sooo.......',
  '.....ox.....xo........',
  '.....ow.....wo........',
  '....okk.....kko.......',
  '....ooo.....ooo.......',
  '......................',
];

const LAWINE_WALK2 = [
  '...................o..',
  '.....ooooooo......obo.',
  '...ooHHhhhHHoo....oao.',
  '..oHhhHHHHHhhHo...obo.',
  '..oHdHHHHHHHdHo....m..',
  '..oHdHsssssHdHo....m..',
  '..oHdseswsesdHo....m..',
  '..oHdsssssssdHo....m..',
  '..oHdooowwoooHo....m..',
  '..oHoBBBBBBBBHo....m..',
  '.oHooBLBwBBLBooH...m..',
  '.oHoBBBwxwBBBoHo...m..',
  'oHoowwwwwwwwwwoHo..m..',
  '.oo.oBBwxwBBBo.ooom...',
  '...oBBoBwxBBoBo..o.m..',
  '..oBBowBBBBwBBBo...m..',
  '..oBBoBBwwBBBBBo...m..',
  '.oWBoBBBBBBwBBWWo..m..',
  '...oDBBBBBBBBBDo...m..',
  '...owwwwwwwwwww....o..',
  '.....ooos.sooo........',
  '.......ox.xo..........',
  '.......ow.wo..........',
  '.......kk.kk..........',
  '.......oo.oo..........',
  '......................',
];

// =========================================================================
// 40x40 EXPRESSIVE PIXEL PORTRAITS (Matched directly to official sheets!)
// =========================================================================
function buildKannePortrait(mood: PortraitMood): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Portrait background (warm deep academy slate-teal)
  px(0, 0, 40, 40, '#1a2333');
  px(1, 1, 38, 38, '#26394e');

  // Downward-flared A-frame side pigtails (matching sheet 1 exactly!)
  // Left flared pigtail hanging beside cheek to jaw
  px(6, 11, 5, 13, PALETTE.outline);
  px(5, 14, 5, 10, PALETTE.outline);
  px(4, 18, 4, 6, PALETTE.outline);
  px(7, 12, 4, 11, PALETTE.kanneHair);
  px(6, 15, 4, 8, PALETTE.kanneHair);
  px(5, 19, 3, 4, PALETTE.kanneHairDark);
  px(7, 13, 2, 4, PALETTE.kanneHairLight);

  // Right flared pigtail hanging beside cheek to jaw
  px(29, 11, 5, 13, PALETTE.outline);
  px(30, 14, 5, 10, PALETTE.outline);
  px(32, 18, 4, 6, PALETTE.outline);
  px(29, 12, 4, 11, PALETTE.kanneHair);
  px(30, 15, 4, 8, PALETTE.kanneHair);
  px(32, 19, 3, 4, PALETTE.kanneHairDark);
  px(31, 13, 2, 4, PALETTE.kanneHairLight);

  // Main rounded bob crown silhouette
  px(13, 5, 14, 1, PALETTE.outline);
  px(11, 6, 18, 19, PALETTE.outline);
  px(10, 9, 20, 16, PALETTE.outline);
  px(13, 6, 14, 18, PALETTE.kanneHair);
  px(11, 8, 18, 16, PALETTE.kanneHair);
  // Warm ginger hair highlight arc
  px(13, 7, 14, 2, PALETTE.kanneHairLight);
  px(12, 9, 4, 2, PALETTE.kanneHairLight);
  px(24, 9, 4, 2, PALETTE.kanneHairLight);
  // Subtle lower hair shading
  px(11, 21, 3, 4, PALETTE.kanneHairDark);
  px(26, 21, 3, 4, PALETTE.kanneHairDark);

  // Neck & White cold-shoulder top w/ distinctive forest-green diamond collar!
  px(17, 25, 6, 5, PALETTE.skinShade);
  px(18, 25, 4, 4, PALETTE.skin);

  // Shoulders & white top
  px(7, 30, 26, 9, PALETTE.outline);
  px(8, 31, 24, 8, PALETTE.kanneWhite);
  px(8, 37, 24, 2, PALETTE.kanneWhiteShade);
  // Cold-shoulder skin cutouts w/ forest-green edge & little ribbons
  px(8, 31, 5, 4, PALETTE.kanneGreen);
  px(9, 32, 3, 3, PALETTE.skin);
  px(8, 35, 3, 1, PALETTE.kanneGreenDark);
  px(27, 31, 5, 4, PALETTE.kanneGreen);
  px(28, 32, 3, 3, PALETTE.skin);
  px(29, 35, 3, 1, PALETTE.kanneGreenDark);

  // Forest-green neckline & diamond chest cutout!
  px(15, 29, 10, 2, PALETTE.kanneGreenDark);
  px(16, 31, 8, 2, PALETTE.kanneGreen);
  px(17, 33, 6, 2, PALETTE.kanneGreen);
  px(18, 35, 4, 2, PALETTE.kanneGreenDark);
  px(19, 37, 2, 1, PALETTE.kanneGreenDark);
  // Inner skin diamond
  px(17, 30, 6, 2, PALETTE.skin);
  px(18, 32, 4, 2, PALETTE.skin);
  px(19, 34, 2, 1, PALETTE.skin);

  // Face oval
  px(13, 12, 14, 14, PALETTE.skin);
  px(14, 25, 12, 1, PALETTE.skinShade);
  px(15, 26, 10, 1, PALETTE.outline);

  // Center-parted fluffy bangs (exactly like model sheet 1!)
  px(12, 11, 16, 3, PALETTE.kanneHair);
  px(12, 13, 4, 3, PALETTE.kanneHair);
  px(24, 13, 4, 3, PALETTE.kanneHair);
  px(16, 13, 2, 3, PALETTE.kanneHair);
  px(22, 13, 2, 3, PALETTE.kanneHair);
  px(19, 13, 2, 4, PALETTE.kanneHairDark); // central bang tuft
  // Inner side locks curving toward chin
  px(11, 15, 2, 10, PALETTE.kanneHair);
  px(27, 15, 2, 10, PALETTE.kanneHair);
  px(12, 23, 2, 2, PALETTE.kanneHairDark);
  px(26, 23, 2, 2, PALETTE.kanneHairDark);

  // Facial expressions
  if (mood === 'flustered') {
    // Tightly shut wincing > < eyes + panicked open mouth + sweat drop
    px(14, 18, 3, 1, PALETTE.eyeDark);
    px(16, 19, 2, 1, PALETTE.eyeDark);
    px(14, 20, 3, 1, PALETTE.eyeDark);

    px(23, 18, 3, 1, PALETTE.eyeDark);
    px(22, 19, 2, 1, PALETTE.eyeDark);
    px(23, 20, 3, 1, PALETTE.eyeDark);

    px(13, 21, 3, 1, PALETTE.blush);
    px(24, 21, 3, 1, PALETTE.blush);
    px(18, 22, 4, 3, '#d9727b');
    px(18, 22, 4, 1, '#a6444e');
    // Sweat drop
    px(33, 8, 2, 4, '#6ce2ff');
    px(33, 8, 1, 1, '#ffffff');
  } else if (mood === 'smile') {
    // Bright cheerful amber eyes + warm open smile
    px(14, 17, 4, 1, PALETTE.eyeDark);
    px(14, 18, 4, 3, PALETTE.eyeKanne);
    px(15, 18, 2, 2, '#4a1f0e');
    px(15, 18, 1, 1, '#ffffff');

    px(22, 17, 4, 1, PALETTE.eyeDark);
    px(22, 18, 4, 3, PALETTE.eyeKanne);
    px(23, 18, 2, 2, '#4a1f0e');
    px(23, 18, 1, 1, '#ffffff');

    px(13, 21, 2, 1, PALETTE.blush);
    px(25, 21, 2, 1, PALETTE.blush);
    px(18, 23, 4, 1, '#c95f68');
    px(19, 24, 2, 1, '#c95f68');
  } else {
    // Expressive amber eyes
    px(14, 17, 4, 1, PALETTE.eyeDark);
    px(14, 18, 4, 3, PALETTE.eyeKanne);
    px(15, 18, 2, 2, '#4a1f0e');
    px(15, 18, 1, 1, '#ffffff');

    px(22, 17, 4, 1, PALETTE.eyeDark);
    px(22, 18, 4, 3, PALETTE.eyeKanne);
    px(23, 18, 2, 2, '#4a1f0e');
    px(23, 18, 1, 1, '#ffffff');

    if (mood === 'angry') {
      px(14, 15, 3, 1, PALETTE.kanneHairDark);
      px(17, 16, 1, 1, PALETTE.kanneHairDark);
      px(23, 15, 3, 1, PALETTE.kanneHairDark);
      px(22, 16, 1, 1, PALETTE.kanneHairDark);
      px(18, 23, 4, 1, '#b34d55');
    } else {
      px(13, 21, 2, 1, PALETTE.blush);
      px(25, 21, 2, 1, PALETTE.blush);
      px(18, 23, 4, 1, '#c26c6c');
    }
  }

  return c;
}

function buildLawinePortrait(mood: PortraitMood): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Portrait background (refined twilight navy)
  px(0, 0, 40, 40, '#181e33');
  px(1, 1, 38, 38, '#232e4f');

  // Long waist-length warm ash-grey hair flowing straight down behind shoulders!
  px(9, 10, 22, 29, PALETTE.outline);
  px(10, 11, 20, 28, PALETTE.lawineHair);
  px(10, 13, 2, 26, PALETTE.lawineHairDark);
  px(28, 13, 2, 26, PALETTE.lawineHairDark);
  px(12, 12, 2, 26, PALETTE.lawineHairLight);
  px(26, 12, 2, 26, PALETTE.lawineHairLight);

  // Rounded crown of ash-grey hair + side braids pinned back!
  px(13, 4, 14, 1, PALETTE.outline);
  px(11, 5, 18, 10, PALETTE.outline);
  px(10, 8, 20, 8, PALETTE.outline);
  px(13, 5, 14, 9, PALETTE.lawineHair);
  px(11, 7, 18, 8, PALETTE.lawineHair);
  // Subtle light sheen across hair top
  px(13, 6, 14, 2, PALETTE.lawineHairLight);
  px(14, 8, 3, 2, PALETTE.lawineHairLight);
  px(23, 8, 3, 2, PALETTE.lawineHairLight);
  // Braided temple detail on left & right edges
  px(10, 11, 2, 2, PALETTE.lawineHairDark);
  px(11, 13, 2, 2, PALETTE.lawineHairLight);
  px(28, 11, 2, 2, PALETTE.lawineHairDark);
  px(27, 13, 2, 2, PALETTE.lawineHairLight);

  // Neck + Iconic Royal-Blue Capelet w/ Crisp White Trim & White Laced Center Blouse!
  px(17, 25, 6, 4, PALETTE.skinShade);
  px(18, 25, 4, 3, PALETTE.skin);

  // High collar w/ white trim
  px(15, 27, 10, 3, PALETTE.outline);
  px(16, 28, 8, 2, PALETTE.lawineBlue);
  px(16, 27, 8, 1, PALETTE.lawineWhite);

  // Wide royal-blue capelet sweeping over both shoulders!
  px(5, 30, 30, 9, PALETTE.outline);
  px(6, 30, 28, 8, PALETTE.lawineBlue);
  px(8, 30, 6, 3, PALETTE.lawineBlueLight);
  px(26, 30, 6, 3, PALETTE.lawineBlueLight);
  px(6, 34, 4, 3, PALETTE.lawineBlueDark);
  px(30, 34, 4, 3, PALETTE.lawineBlueDark);
  // Crisp white double border & ruffled capelet hem!
  px(6, 36, 28, 1, PALETTE.lawineWhite);
  px(6, 38, 28, 1, PALETTE.lawineWhite);
  for (let rx = 7; rx < 33; rx += 3) {
    px(rx, 37, 2, 1, PALETTE.lawineWhiteShade);
  }
  // White ruffled & laced center panel down front of capelet
  px(17, 29, 6, 10, PALETTE.lawineWhite);
  px(16, 30, 1, 9, PALETTE.lawineWhiteShade);
  px(23, 30, 1, 9, PALETTE.lawineWhiteShade);
  // Fine dark center lacing ticks
  px(18, 31, 4, 1, PALETTE.lawineLace);
  px(18, 34, 4, 1, PALETTE.lawineLace);
  px(18, 37, 4, 1, PALETTE.lawineLace);

  // Face oval
  px(13, 12, 14, 14, PALETTE.skin);
  px(14, 25, 12, 1, PALETTE.skinShade);
  px(15, 26, 10, 1, PALETTE.outline);

  // Signature straight blunt ash-grey bangs across forehead!
  px(12, 10, 16, 5, PALETTE.lawineHair);
  px(13, 10, 14, 1, PALETTE.lawineHairLight);
  px(13, 14, 14, 1, PALETTE.lawineHairDark);
  // Thin vertical bang gaps
  px(16, 13, 1, 2, PALETTE.skin);
  px(23, 13, 1, 2, PALETTE.skin);
  // Cheek-framing straight locks
  px(11, 14, 2, 11, PALETTE.lawineHair);
  px(27, 14, 2, 11, PALETTE.lawineHair);

  // Cool sapphire-blue eyes & expressions
  if (mood === 'angry') {
    // Furrowed sharp brows + intense cool blue stare
    px(14, 16, 4, 1, PALETTE.outline);
    px(16, 17, 2, 1, PALETTE.outline);
    px(22, 16, 4, 1, PALETTE.outline);
    px(22, 17, 2, 1, PALETTE.outline);

    px(14, 18, 4, 3, PALETTE.eyeLawine);
    px(15, 18, 1, 1, '#d6eeff');
    px(22, 18, 4, 3, PALETTE.eyeLawine);
    px(23, 18, 1, 1, '#d6eeff');

    px(18, 23, 4, 1, '#b8535c');
    px(19, 24, 2, 1, '#8c3b42');
  } else if (mood === 'smile') {
    px(14, 17, 4, 1, PALETTE.outline);
    px(22, 17, 4, 1, PALETTE.outline);
    px(14, 18, 4, 3, PALETTE.eyeLawine);
    px(15, 18, 1, 1, '#ffffff');
    px(22, 18, 4, 3, PALETTE.eyeLawine);
    px(23, 18, 1, 1, '#ffffff');

    px(13, 21, 2, 1, PALETTE.blush);
    px(25, 21, 2, 1, PALETTE.blush);
    px(18, 23, 4, 1, '#c4646c');
    px(19, 24, 2, 1, '#c4646c');
  } else if (mood === 'flustered') {
    px(14, 17, 4, 1, PALETTE.outline);
    px(22, 17, 4, 1, PALETTE.outline);
    px(14, 18, 4, 3, PALETTE.eyeLawine);
    px(15, 18, 1, 1, '#ffffff');
    px(22, 18, 4, 3, PALETTE.eyeLawine);
    px(23, 18, 1, 1, '#ffffff');

    px(13, 21, 2, 1, PALETTE.blush);
    px(25, 21, 2, 1, PALETTE.blush);
    px(19, 23, 2, 1, '#b85c66');
    px(32, 11, 2, 4, '#7ae8ff');
  } else {
    // Classic aloof cool gaze from sheet 2!
    px(14, 17, 4, 1, PALETTE.outline);
    px(22, 17, 4, 1, PALETTE.outline);
    px(14, 18, 4, 3, PALETTE.eyeLawine);
    px(15, 18, 1, 1, '#d6eeff');
    px(22, 18, 4, 3, PALETTE.eyeLawine);
    px(23, 18, 1, 1, '#d6eeff');
    px(19, 23, 2, 1, '#b37a7a');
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
    portraitUrls[m] = bakeScaledDataUrl(canvas, 3);
  }

  return {
    right,
    left,
    flashRight,
    flashLeft,
    portraits,
    portraitUrls,
    previewSpriteUrl: bakeScaledDataUrl(right[0], 3),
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
