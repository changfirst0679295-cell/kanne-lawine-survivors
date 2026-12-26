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
  guestPortraits: {
    richter: string;
    frieren: string;
  };
  enemies: Record<EnemyType, EnemySpriteSet>;
  skillIcons: Record<SkillId, HTMLCanvasElement>;
  skillIconUrls: Record<SkillId, string>;
  pickups: {
    xp_small: HTMLCanvasElement;
    xp_large: HTMLCanvasElement;
    herb: HTMLCanvasElement;
    supply_crate: HTMLCanvasElement;
  };
}

// =========================================================================
// KANNE (24x26) — Distinct twin side pigtails (clear top ties & wide flared
// bunches), white cold-shoulder crop top + forest-green diamond trim, bare
// midriff, white belt + olive-green shorts, WHITE THIGH-HIGH BOOTS, trident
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
  '...................o.o.o',
  '.......ooooo.......MoMoM',
  '...oo.oHhhhHo.oo...oMMMo',
  '..oHhoHHHHHHHoHhO...obo.'.replace('O', 'o'),
  '..oHdoHHdHdHHodHo....m..',
  '.oHHdoHdsssdHodHHo...m..',
  '.oHHdoHsewseHodHHo...m..',
  'oHHHd.ospspso.dHHHo..m..',
  'odddo..odssdo..odddo.m..',
  '.ooo...oossoo...ooo..m..',
  '.....oogwggwgoo......m..',
  '....oswwgwggwwso.....m..',
  '...oWwwWwwggWwwWo....m..',
  '...oWw.oWwwWo.wWo...om..',
  '....oo.oGggGo.oo...o.m..',
  '.......osssso........m..',
  '......oowkwwwo.......m..',
  '......oqqqqqqo.......m..',
  '......oQqqoqQo.......m..',
  '......oWwoowWo.......m..',
  '.......os..so........o..',
  '.......ow..wo...........',
  '.......oW..Wo...........',
  '.......ow..wo...........',
  '......oWw..wWo..........',
  '......ooo..ooo..........',
];

const KANNE_WALK1 = [
  '....................o.o.',
  '...................MoMoM',
  '.......ooooo.......oMMMo',
  '..ooo.oHhhhHo.ooo...obo.',
  '.oHHhoHHHHHHHoHHho...m..',
  '.oHHdoHHdHdHHodHHo...m..',
  'oHHHdoHdsssdHodHHHo..m..',
  'oHHHd.oHsewseHodHHo..m..',
  'odddo..ospspso.odddo.m..',
  '.ooo....odssdo..ooo..m..',
  '.....oogwggwgoo......m..',
  '....oswwgwggwwso....om..',
  '...oWwwWwwggWwwWo..o.m..',
  '...oWw.oWwwWo.wWo....m..',
  '....oo.oGggGo.oo.....m..',
  '.......osssso........m..',
  '......oowkwwwo.......m..',
  '......oqqqqqqo.......m..',
  '.....oQqqooqqQo......m..',
  '.....oWwo..owWo......o..',
  '.....os......so.........',
  '....ow........wo........',
  '....oW........Wo........',
  '...oWw........wWo.......',
  '...ooo........ooo.......',
  '........................',
];

const KANNE_WALK2 = [
  '...................o.o.o',
  '...................MoMoM',
  '.......ooooo.......oMMMo',
  '...oo.oHhhhHo.oo....obo.',
  '..oHhoHHHHHHHoHho....m..',
  '..oHdoHHdHdHHodHo....m..',
  '.oHHdoHdsssdHodHHo...m..',
  '.oHHdoHsewseHodHHo...m..',
  'oHHHd.ospspso.dHHHo..m..',
  '.oddo..odssdo..oddo..m..',
  '.....oogwggwgoo......m..',
  '....oswwgwggwwso.....m..',
  '...oWwwWwwggWwwWo....m..',
  '...oWw.oWwwWo.wWo...om..',
  '....oo.oGggGo.oo...o.m..',
  '.......osssso........m..',
  '......oowkwwwo.......m..',
  '......oqqqqqqo.......m..',
  '.......oQqqQo........m..',
  '.......oWwwWo........m..',
  '........osso.........o..',
  '.......ow..wo...........',
  '.......oW..Wo...........',
  '.......oWw.wWo..........',
  '.......ooo.ooo..........',
  '........................',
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

  // Clearly separated, puffy downward-flared twin side pigtails (matching sheet 1!)
  // Left pigtail: distinct pinched top arch + wide A-frame flare + feathered tips
  px(6, 7, 4, 2, PALETTE.outline);
  px(5, 9, 6, 15, PALETTE.outline);
  px(3, 13, 7, 12, PALETTE.outline);
  px(2, 18, 6, 7, PALETTE.outline);
  px(6, 8, 3, 15, PALETTE.kanneHair);
  px(5, 10, 5, 13, PALETTE.kanneHair);
  px(4, 14, 5, 9, PALETTE.kanneHair);
  px(3, 19, 4, 4, PALETTE.kanneHairDark);
  px(6, 9, 2, 5, PALETTE.kanneHairLight);
  px(4, 23, 2, 2, PALETTE.kanneHairDark); // feathery lower tip
  // Crisp dark parting crease + tie notch between crown and left pigtail
  px(10, 8, 1, 16, PALETTE.outline);
  px(9, 9, 2, 2, PALETTE.kanneHairDark);

  // Right pigtail: distinct pinched top arch + wide A-frame flare + feathered tips
  px(30, 7, 4, 2, PALETTE.outline);
  px(29, 9, 6, 15, PALETTE.outline);
  px(30, 13, 7, 12, PALETTE.outline);
  px(32, 18, 6, 7, PALETTE.outline);
  px(31, 8, 3, 15, PALETTE.kanneHair);
  px(30, 10, 5, 13, PALETTE.kanneHair);
  px(31, 14, 5, 9, PALETTE.kanneHair);
  px(33, 19, 4, 4, PALETTE.kanneHairDark);
  px(32, 9, 2, 5, PALETTE.kanneHairLight);
  px(34, 23, 2, 2, PALETTE.kanneHairDark); // feathery lower tip
  // Crisp dark parting crease + tie notch between crown and right pigtail
  px(29, 8, 1, 16, PALETTE.outline);
  px(29, 9, 2, 2, PALETTE.kanneHairDark);

  // Main rounded central crown silhouette (kept compact so side pigtails clearly pop out!)
  px(14, 5, 12, 1, PALETTE.outline);
  px(12, 6, 16, 19, PALETTE.outline);
  px(11, 8, 18, 17, PALETTE.outline);
  px(14, 6, 12, 18, PALETTE.kanneHair);
  px(12, 8, 16, 16, PALETTE.kanneHair);
  // Warm ginger hair highlight arc
  px(14, 7, 12, 2, PALETTE.kanneHairLight);
  px(13, 9, 3, 2, PALETTE.kanneHairLight);
  px(24, 9, 3, 2, PALETTE.kanneHairLight);
  // Subtle lower hair shading
  px(12, 21, 2, 4, PALETTE.kanneHairDark);
  px(26, 21, 2, 4, PALETTE.kanneHairDark);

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
    // Sweat drop cleanly above right pigtail
    px(35, 4, 2, 4, '#6ce2ff');
    px(35, 4, 1, 1, '#ffffff');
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

const WOLF_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#2c3245',
  m: '#505b78',
  l: '#8a96b5',
  w: '#d5ddf0',
  r: '#ff4f5e',
  y: '#ffd566',
};

const WOLF_F1 = [
  '............oo.oo...',
  '...........oloolo...',
  '.ooo......olmmmlo...',
  'olllo....ommmmmwro..',
  'ollmmmooommmmmmmyoo.',
  '.oommmmmmmmmmmmmmmmo',
  '..oodmmmmmmllmmmmddo',
  '....ommmmmmmmmmmmoo.',
  '....odddmmmmmmddoo..',
  '....omdo..oooo.omdo.',
  '...omdo.........omdo',
  '..oodo...........odo',
  '..ooo.............oo',
  '....................',
  '....................',
];

const WOLF_F2 = [
  '....................',
  '............oo.oo...',
  '..ooo......oloolo...',
  '.olllo....olmmmlo...',
  '.ollmmooommmmmmwro..',
  '..oommmmmmmmmmmmyoo.',
  '...odmmmmmmllmmmmddo',
  '....ommmmmmmmmmmmoo.',
  '....odddmmmmmmddoo..',
  '.....omdo....omdo...',
  '......omdo..omdo....',
  '.......odo..odo.....',
  '.......oo....oo.....',
  '....................',
  '....................',
];

const WISP_COLORS: Record<string, string> = {
  o: '#101b2e',
  d: '#1f4f6b',
  m: '#42a5c9',
  l: '#8bf0ff',
  p: '#8e7aff',
  k: '#0a1220',
  w: '#e8ffff',
};

const WISP_F1 = [
  '......oooo......',
  '....oolllloo....',
  '...ollmmmmllo...',
  '..olmmppppmmlo..',
  '..ommpkkkkpmmo..',
  '.olmpkwkkwkpmmo.',
  '.ommpklkkklpmmo.',
  '.ommpkkppkkpmmo.',
  '.ommppppppppmdo.',
  'l.ommmllllmmmo.l',
  '..odmmmmmmmmddo.',
  '..odmmdmmmdmdo..',
  '...odmddddmdo...',
  '...oodddddoo....',
  '....odmdddo.....',
  '....oodmdo......',
  '.....oddo.......',
  '......oo..l.....',
  '.....l..........',
  '................',
];

const WISP_F2 = [
  '................',
  '......oooo......',
  '....oolllloo....',
  '...ollmmmmllo...',
  '..olmmppppmmlo..',
  '..ommpkkkkpmmo..',
  '.olmpkwkkwkpmmo.',
  '.ommpklkkklpmmo.',
  'l.ommpkkppkkpmol',
  '..ommppppppppdo.',
  '..ommmllllmmmo..',
  '..odmmmmmmmmddo.',
  '...odmmdmmmdmdo.',
  '....odmddddmdo..',
  '.....oodddddoo..',
  '......odmdddo...',
  '.......oodmdo...',
  '....l...oddo....',
  '.........oo..l..',
  '................',
];

const BOSS_AQUEDUCT_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#20283b',
  m: '#394763',
  l: '#63769c',
  v: '#3b7d5e', // ancient aqueduct moss
  g: '#c9933b', // weathered bronze water-gate trim
  y: '#ffe37a', // gilded crest highlight
  r: '#ff475a', // fierce boss eyes
  c: '#26a9e0', // hydro core deep
  a: '#78eeff', // hydro core bright
  w: '#f0fdff', // white-hot hydro glint
};

const BOSS_AQUEDUCT_F1 = [
  '....ooo..................ooo....',
  '...ogyyo................oyygo...',
  '..ogyygo....oooooooo....ogyygo..',
  '..ogggo..ooolllvvlllooo..ogggo..',
  '...oggoooommmmmmmmmmmmooooggo...',
  '....oooomlmmmmggggmmmmlmoooo....',
  '.....oommmmmgddddddgmmmmmoo.....',
  '.....ommmmgddrrddrrddgmmmmo.....',
  '.....ommmmgddrddddrddgmmmmo.....',
  '....oommmmgddddyyddddgmmmmoo....',
  '..oogglmmmmggggggggggmmmmlggoo..',
  '.ogylmmmmmmmdggggggdmmmmmmmlggo.',
  'ogyllmmvvmmgddccccddgmmvvmmllggo',
  'ogmlmmmmmmgdcacaaacacgmmmmmmlmgo',
  'ogdmmmmmmgdcaawwwwaacdgmmmmmmdgo',
  'ogdmmmmmmgdcaawwwwaacdgmmmmmmdgo',
  'ogdmmgmmmgdcacaaacacdgmmmgmmmdgo',
  'oddomgmmmmggddccccddggmmmmgmoddo',
  'oddomdmmmmmggggggggggmmmmmdmoddo',
  'oddooommmmmmmvvvvvvmmmmmmmoooddo',
  'oggo..oddddddddddddddddddo..oggo',
  'ommo..ogggggmmmmmmmmgggggo..ommo',
  'ommo..ommmmmmdggggdmmmmmmo..ommo',
  'oddo..ommmmmmmddddmmmmmmmo..oddo',
  'oooo..ommmmmmmo..ommmmmmmo..oooo',
  '......ommmmmmmo..ommmmmmmo......',
  '......odmmmmmdo..odmmmmmdo......',
  '......odddddmdo..odmdddddo......',
  '.....oggddddmdo..odmddddggo.....',
  '.....oygddddddo..oddddddgyo.....',
  '.....oddddddddo..oddddddddo.....',
  '.....oooooooooo..oooooooooo.....',
  '................................',
  '................................',
];

const BOSS_AQUEDUCT_F2 = [
  '................................',
  '....ooo..................ooo....',
  '...ogyyo................oyygo...',
  '..ogyygo....oooooooo....ogyygo..',
  '..ogggo..ooolllvvlllooo..ogggo..',
  '...oggoooommmmmmmmmmmmooooggo...',
  '....oooomlmmmmggggmmmmlmoooo....',
  '.....oommmmmgddddddgmmmmmoo.....',
  '.....ommmmgddryddyrddgmmmmo.....',
  '.....ommmmgddrrddrrddgmmmmo.....',
  '....oommmmgddddyyddddgmmmmoo....',
  '..oogglmmmmggggggggggmmmmlggoo..',
  '.ogylmmmmmmmdggggggdmmmmmmmlggo.',
  'ogyllmmvvmmgddcaaaddgmmvvmmllggo',
  'ogmlmmmmmmgdcawaaawacgmmmmmmlmgo',
  'ogdmmmmmmgdcawwwwwwacdgmmmmmmdgo',
  'ogdmmmmmmgdcawwwwwwacdgmmmmmmdgo',
  'ogdmmgmmmgdcawaaawacdgmmmgmmmdgo',
  'oddomgmmmmggddcaaaddggmmmmgmoddo',
  'oddomdmmmmmggggggggggmmmmmdmoddo',
  'oggooommmmmmmvvvvvvmmmmmmmoooggo',
  'ommo..oddddddddddddddddddo..ommo',
  'ommo..ogggggmmmmmmmmgggggo..ommo',
  'oddo..ommmmmmdggggdmmmmmmo..oddo',
  'oooo..ommmmmmmddddmmmmmmmo..oooo',
  '.....ommmmmmmo....ommmmmmmo.....',
  '.....odmmmmmdo....odmmmmmdo.....',
  '.....odddddmdo....odmdddddo.....',
  '....oggddddmdo....odmddddggo....',
  '....oygddddddo....oddddddgyo....',
  '....oddddddddo....oddddddddo....',
  '....oooooooooo....oooooooooo....',
  '................................',
  '................................',
];

const FROST_CORE_COLORS: Record<string, string> = {
  o: '#0c182e',
  d: '#194f8a',
  m: '#3899e0',
  l: '#94ebff',
  w: '#f2ffff',
  g: '#e8b948', // arcane golden core collar
  y: '#fff4a8',
};

const FROST_CORE_F1 = [
  '........oo........',
  '.......olwo.......',
  '......olwwlo......',
  '.....ollwwmlo.....',
  '....ollmwwmmlo....',
  '...ollmmwwmmdlo...',
  '..ooolmmwwmmdooo..',
  '.ogyoolmwwmdooygo.',
  '.ogoolmmwwmmdoogo.',
  '..o.olmmwwmmdo.o..',
  '....olmmwwmmdo....',
  '....olmwwwwmdo....',
  '....olmmwwmmdo....',
  '....odmmwwmmdo....',
  '.....odmwwmdo.....',
  '.....odmwwddo.....',
  '......odmddo......',
  '.......oddo.......',
  '........oo........',
  '......oy..yo......',
  '........oo........',
  '..................',
];

const FROST_CORE_F2 = [
  '..................',
  '........oo........',
  '.......owwo.......',
  '......olwwwo......',
  '.....ollwwmlo.....',
  '....ollwwwwmlo....',
  '...ollmwwwwmdlo...',
  '..ooolmwwwwmdooo..',
  '.oyyoolwwwwdooyyo.',
  '.ogyolmmwwmmdoygo.',
  '..o.olmmwwmmdo.o..',
  '....olmmwwmmdo....',
  '....olmmwwmmdo....',
  '....odmmwwmmdo....',
  '.....odmwwmdo.....',
  '.....odmwwddo.....',
  '......odmddo......',
  '.......oddo.......',
  '........oo........',
  '.....oy....yo.....',
  '..................',
  '..................',
];

const BOSS_EARTH_MAGE_COLORS: Record<string, string> = {
  o: '#14111a', // crisp dark outline
  h: '#4a352a', // dark chestnut hair
  H: '#6b4d3c', // hair highlight
  s: '#f0c8a8', // pale stoic skin
  c: '#2a2430', // dark charcoal mage coat
  m: '#443a4d', // coat mid-fold
  l: '#6c5d78', // coat lapel highlight
  g: '#c78936', // bronze/ochre earth trim
  y: '#ffd978', // glowing amber earth rune
  w: '#fff5d1', // bright rune glint
  r: '#7d6352', // floating stone shard dark
  R: '#b8987e', // floating stone shard light
  t: '#5c3c24', // staff wood
};

const BOSS_EARTH_MAGE_F1 = [
  '.............oooo...........',
  '...........oohHHhoo.........',
  '..........ohHHhhHHho........',
  '..ooo.....ohhsssshoo.....oo.',
  '.oRRro....ohossssoho....otwo',
  '.orRro.....oossssoo.....otyo',
  '..ooo.....oocgggcoo......oto',
  '.........occmlllmcco.....oto',
  '........occmlyylmcco....ooto',
  '.......occcmmggmmccco...oto.',
  '......occcmmccccmmccco..oto.',
  '..oo..occmmccccccmmcco..oto.',
  '.oRro.occmccgyygccmmco..oto.',
  '.orro.occmccgyygccmmco..oto.',
  '..oo..ocmmccccccccmmco..oto.',
  '......ocmccccggccccmco..oto.',
  '......ocmcccgyygcccmco..oto.',
  '......ocmccccggccccmco..oto.',
  '.....ocmmccccccccccmmco.oto.',
  '.....ocmccccccccccccmco.oto.',
  '....ocmccccco..occcccmco.oo.',
  '....ocmcccco....occccmco....',
  '....ooccccoo....ooccccoo....',
  '.....ooggoo......ooggoo.....',
  '.....ooccoo......ooccoo.....',
  '......oooo........oooo......',
];

const BOSS_EARTH_MAGE_F2 = [
  '.............oooo...........',
  '...........oohHHhoo.........',
  '..........ohHHhhHHho........',
  '..........ohhsssshoo....ooo.',
  '..ooo.....ohossssoho...oRyyo',
  '.oRRro.....oossssoo....orwto',
  '.orRro....oocgggcoo......oto',
  '..ooo....occmlllmcco.....oto',
  '........occmlyylmcco....ooto',
  '.......occcmmggmmccco...oto.',
  '..oo..occcmmccccmmccco..oto.',
  '.oRro.occmmccccccmmcco..oto.',
  '.orro.occmccgyygccmmco..oto.',
  '..oo..occmccgyygccmmco..oto.',
  '......ocmmccccccccmmco..oto.',
  '......ocmccccggccccmco..oto.',
  '......ocmcccgyygcccmco..oto.',
  '.....ocmmccccggccccmmco.oto.',
  '.....ocmccccccccccccmco.oto.',
  '....ocmccccco..occcccmco.oo.',
  '....ocmcccco....occccmco....',
  '....ooccccoo....ooccccoo....',
  '.....ooggoo......ooggoo.....',
  '.....ooccoo......ooccoo.....',
  '......oooo........oooo......',
  '............................',
];

const BOSS_FROST_WYRM_COLORS: Record<string, string> = {
  o: '#0b1426', // deep midnight outline
  d: '#1b3861', // deep glacial scale
  m: '#376da3', // frost armor plate
  l: '#7ec8f2', // icy crystal ridge
  i: '#c7f4ff', // bright frost spike / wing membrane
  w: '#f4ffff', // pure diamond glare
  c: '#1bc4e8', // glacial mana core
  a: '#7cfaff', // bright mana aura
  g: '#e6b84c', // ancient dragon crown / golden iris
  y: '#fff28c', // radiant eye glint
  k: '#101a2e', // dark jaw shadow
};

const BOSS_FROST_WYRM_F1 = [
  '..oo..........oo....oo..........oo..',
  '.oiwo........oiwo..owio........owio.',
  'oiiwo...ooo..olwo..owlo..ooo...owiio',
  'oiliwo.oiiwo..ooollooo..owiio.owilio',
  'olmliwooimliooolllllloooilmioowilmlo',
  'odmmlioommmllolmmggmmlollmmmooilmmdo',
  'odmmmloommmmmmmkggggkmmmmmmmoomlmmdo',
  '.odmmmooommmmkyykddkyykmmmmooommmdo.',
  '.odmmmloommmmkgkkddkkgkmmmmoomlmmdo.',
  '..odmmmooommmmmkllllkmmmmmooommmdo..',
  '..oodmmo..oommllwwwwllmmoollmmmdoo..',
  '...oimmo.oolmmmdccccdmmmloo.ommio...',
  '....oo..olmmmdccawwaccdmmmlo..oo....',
  '.......olmmmmdcawwwwacdmmmmlo.......',
  '......olmmllmdcawwwwacdmllmmlo......',
  '.....olmmillmdccawwaccdmllimmlo.....',
  '.....ommmillmmdccccccdmmllimmmo.....',
  '.....odmmlllmmmdccccdmmmlllmmdo.....',
  '.....oodmmmmmmmmllllmmmmmmmmdoo.....',
  '......odddddmmmmmmmmmmmmdddddo......',
  '.....oommllmmddmmmmmmddmmllmmmo.....',
  '....oimmmllmmmdmmmmmmmdmmllmmmio....',
  '....oimmdooommmmmmmmmmmmooodmmio....',
  '....oiiwo..odmmmmmmmmmdo...owiio....',
  '....oooo...odmmmdoodmmmdo..oooo.....',
  '...........odmmmdoodmmmdo...........',
  '..........olmmmmdoodmmmmlo..........',
  '..........olmmddo..oddmmlo..........',
  '.........oiiwddo....oddwiio.........',
  '.........oiiddo......oddiio.........',
  '.........ooooo........ooooo.........',
  '....................................',
  '....................................',
  '....................................',
];

const BOSS_FROST_WYRM_F2 = [
  '....................................',
  '....oo........oo....oo........oo....',
  '...oiwo......oiwo..owio......owio...',
  '..oiiwo.ooo..olwo..owlo..ooo.owiio..',
  '.oiliwooiiwo..ooollooo..owiioowilio.',
  '.olmliooimliooolllllloooilmiooilmlo.',
  'odmmlioommmllolmmggmmlollmmmooilmmdo',
  'odmmmloommmmmmmkggggkmmmmmmmoomlmmdo',
  'odmmmmooommmmkyykddkyykmmmmooommmmdo',
  '.odmmmloommmmkykkddkkykmmmmoomlmmdo.',
  '.oodmmmooommmmmkllllkmmmmmooommmmdoo',
  '..oodmmo..oommllwwwwllmmoollmmmdoo..',
  '...oimmo.oolmmmdcaaacdmmmloo.ommio..',
  '....oo..olmmmdcawwwwacdmmmlo..oo....',
  '.......olmmmmdcwwwwwwcdmmmmlo.......',
  '......olmmllmdcwwwwwwcdmllmmlo......',
  '.....olmmillmdcawwwwacdmllimmlo.....',
  '.....ommmillmmdcaaaaacmmllimmmo.....',
  '.....odmmlllmmmdccccdmmmlllmmdo.....',
  '.....oodmmmmmmmmllllmmmmmmmmdoo.....',
  '......odddddmmmmmmmmmmmmdddddo......',
  '....oommllmmmddmmmmmmddmmmllmmmo....',
  '...oimmmllmmmmdmmmmmmmdmmmllmmmio...',
  '...oimmdo.oommmmmmmmmmmmoo.odmmio...',
  '...oiiwo...odmmmmmmmmmdo....owiio...',
  '...oooo....odmmmdoodmmmdo...oooo....',
  '..........olmmmmdoodmmmmlo..........',
  '.........olmmmmmdoodmmmmmlo.........',
  '.........oiiwmddo..oddmwiio.........',
  '.........oiiwddo....oddwiio.........',
  '.........oooooo......oooooo.........',
  '....................................',
  '....................................',
  '....................................',
];

const BEETLE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#40342e', // deep rocky under-shell
  m: '#735c4e', // heavy stone carapace
  l: '#a88c74', // sunlit sandstone ridge
  g: '#e6b85c', // mineral gold shell plates
  r: '#ff6e42', // fierce amber eyes
  w: '#fff2cc',
};

const BEETLE_F1 = [
  '.....oooooooo.......',
  '...oolllllllloo.....',
  '..olllggmmgglllo..oo',
  '.ollmmgmmmmgmmlo.ogo',
  '.omdmmggggggmmdoogo.',
  'omddmmmmmmmmmmddooo.',
  'omdmmmmllllmmmddroo.',
  'omdmmmmmmmmmmmddwro.',
  'odddmmmmmmmmmmdddoo.',
  'oddddddddddddddddo..',
  '.oooooooooooooooo...',
  '..oo..oo..oo..oo....',
  '.odo.odo..odo.odo...',
  '.oo...oo...oo..oo...',
  '....................',
  '....................',
];

const BEETLE_F2 = [
  '....................',
  '.....oooooooo.......',
  '...oolllllllloo.....',
  '..olllggmmgglllo..oo',
  '.ollmmgmmmmgmmlo.ogo',
  '.omdmmggggggmmdoogo.',
  'omddmmmmmmmmmmddooo.',
  'omdmmmmllllmmmddroo.',
  'omdmmmmmmmmmmmddwro.',
  'odddmmmmmmmmmmdddoo.',
  'oddddddddddddddddo..',
  '.oooooooooooooooo...',
  '...oo..oo..oo..oo...',
  '...odo.odo.odo.odo..',
  '...oo...oo..oo..oo..',
  '....................',
];

const HAWK_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#592e1e', // dark russet pinion
  m: '#9e5332', // canyon copper plumage
  l: '#d98c4a', // golden wing highlight
  c: '#f2d9b1', // pale crest/chest
  y: '#ffd24d', // hooked golden beak
  r: '#ff3b4f', // sharp predator eye
};

const HAWK_F1 = [
  '..ooo........ooo..',
  '.ollmo......omllo.',
  'ollmmmo....ommmllo',
  'odmmmmmo..ommmmmdo',
  '.oodmmmmoommmmdoo.',
  '...oodmmmmmmcmo...',
  '.....ommmmmcro....',
  '....odmmmmccyyo...',
  '.....oodddooyyo...',
  '.......o..o..o....',
  '..................',
  '..................',
  '..................',
  '..................',
];

const HAWK_F2 = [
  '..................',
  '......oooooo......',
  '....oollmmlloo....',
  '...ommmmmmmcro....',
  '..oommmmmmccyyo...',
  '.ollmmmmmmmooyyo..',
  'ollmmmdoommmo.o...',
  'odddoo..odddo.....',
  '.oo......ooo......',
  '..................',
  '..................',
  '..................',
  '..................',
  '..................',
];

const TOAD_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#1b3d2c', // deep bog green
  m: '#2e6b45', // swamp toad skin
  l: '#52a362', // mottled highlight
  p: '#7d389e', // toxic venom gland purple
  g: '#99ff4d', // glowing lime acid bubble
  y: '#ffe852', // sharp yellow eye
};

const TOAD_F1 = [
  '.....ooo..ooo.....',
  '....oyyoooooyyo...',
  '...ommmmoommmmo...',
  '..olmmppggppmmlo..',
  '.olmmgpggggpgmmlo.',
  '.ommmppppppppmmmo.',
  'omddmmmmmmmmmmddmo',
  'omdmmmmllllmmmmdmo',
  'odddmmggggggmmdddo',
  '.odddmmmmmmmmdddo.',
  '..ooddddddddddoo..',
  '.oomdo......odmoo.',
  'odddo........odddo',
  '.ooo..........ooo.',
  '..................',
];

const TOAD_F2 = [
  '..................',
  '.....ooo..ooo.....',
  '....oyyoooooyyo...',
  '...ommmmoommmmo...',
  '..olmmppggppmmlo..',
  '.olmmgpggggpgmmlo.',
  '.ommmppppppppmmmo.',
  'omddmmmmmmmmmmddmo',
  'omdmmggggggggmmdmo',
  'odddmggllllggmdddo',
  '.odddmggggggmdddo.',
  '..ooddddddddddoo..',
  '..omdo......odmo..',
  '..ooo........ooo..',
  '..................',
];

const EYE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#331d52', // deep arcane wing violet
  m: '#6d3bb5', // bright sentinel purple
  l: '#c28aff', // glowing rune edge
  g: '#f0c451', // gilded frame trim
  w: '#f4f0ff', // sclera white
  r: '#ff3b6b', // piercing magenta-red iris
  k: '#1a0a1f', // sharp pupil
};

const EYE_F1 = [
  'oo....oooo....oo',
  'olo..oggggo..olo',
  'omloogwwwwgoolmo',
  '.omogwwrrwwgomo.',
  '.odogwrkkrwgodo.',
  '..oogwrkkrwgoo..',
  '..oogwwrrwwgoo..',
  '...oogwwwwgoo...',
  '....ooggggoo....',
  '.....oommoo.....',
  '....oll..llo....',
  '...oo......oo...',
  '................',
  '................',
  '................',
  '................',
];

const EYE_F2 = [
  '................',
  '......oooo......',
  '.....oggggo.....',
  'oo..ogwwwwgo..oo',
  'olmogwwrrwwgomlo',
  'omdogwrkkrwgodmo',
  '.ooogwrkkrwgooo.',
  '...ogwwrrwwgo...',
  '...oogwwwwgoo...',
  '....ooggggoo....',
  '.....oommoo.....',
  '......oloo......',
  '.......oo.......',
  '................',
  '................',
  '................',
];

const OBSIDIAN_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  d: '#181426', // obsidian shadow
  m: '#2f2947', // dark obsidian stone
  l: '#574d7d', // beveled obsidian edge
  g: '#d9a84a', // gilded trim
  p: '#b45cff', // glowing violet rune fissure
  w: '#f2d9ff', // bright arcane core
};

const OBSIDIAN_F1 = [
  '......oooooooooo......',
  '....oogllllllllgoo....',
  '....ogmmmmmmmmmmgo....',
  '....ommmppmmppmmmo....',
  '....ommmwpmmpwmmmo....',
  '....ommmmmmmmmmmmo....',
  '..oooggggggggggggooo..',
  '.ogllmmmmmmmmmmmmllgo.',
  'oglmmmmmggppppggmmmlgo',
  'ogdmmmmgpwwwwwwpgmmmdo',
  'ogdmmmmgppwwwwppgmmmdo',
  'ogdmmmmmggppppggmmmdgo',
  'oddommmmmggggggmmmoddo',
  'oddo.ommmmmmmmmmo.oddo',
  'oooo.oddddddddddo.oooo',
  '.....oggggggggggo.....',
  '.....ommmmmmmmmmo.....',
  '.....ommmmo.ommmo.....',
  '.....ommmmo.ommmo.....',
  '.....oddddo.odddo.....',
  '....oggdddo.oddggo....',
  '....odddddo.oddddo....',
  '....ooooooo.oooooo....',
  '......................',
];

const OBSIDIAN_F2 = [
  '......................',
  '......oooooooooo......',
  '....oogllllllllgoo....',
  '....ogmmmmmmmmmmgo....',
  '....ommmppmmppmmmo....',
  '....ommmwpmmpwmmmo....',
  '....ommmmmmmmmmmmo....',
  '..oooggggggggggggooo..',
  '.ogllmmmmmmmmmmmmllgo.',
  'oglmmmmmggppppggmmmlgo',
  'ogdmmmmgpwwwwwwpgmmmdo',
  'ogdmmmmgppwwwwppgmmmdo',
  'ogdmmmmmggppppggmmmdgo',
  'oddommmmmggggggmmmoddo',
  'oddo.ommmmmmmmmmo.oddo',
  'oooo.oddddddddddo.oooo',
  '.....oggggggggggo.....',
  '....ommmmo...ommmo....',
  '....oddddo...odddo....',
  '...oggdddo...oddggo...',
  '...odddddo...oddddo...',
  '...ooooooo...oooooo...',
  '......................',
  '......................',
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
    tidal_orb: bakePixelMatrix(
      [
        '....oooooo....',
        '..ooWWWWWWoo..',
        '.oWWwwaawwWWo.',
        'oWWwaaWWaawWWo',
        'oWwaawwwwaawWo',
        'oWwawwwwwwawWo',
        'oWWwwwwwwwwWWo',
        'oWWWWwwwwWWWWo',
        '.oWWWWWWWWWWo.',
        '..ooWWWWWWoo..',
        '....oooooo....',
        '.oo..oooo..oo.',
        'oaaaoWWWWoaaao',
        '..oo..oo..oo..',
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
  const animePortraitPath = `./assets/portraits/${id}.png`;
  for (const m of moods) {
    const canvas = id === 'kanne' ? buildKannePortrait(m) : buildLawinePortrait(m);
    portraits[m] = canvas;
    portraitUrls[m] = animePortraitPath;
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
    guestPortraits: {
      richter: './assets/portraits/richter.png',
      frieren: './assets/portraits/frieren.png',
    },
    enemies: {
      slime: buildEnemySpriteSet([SLIME_F1, SLIME_F2], SLIME_COLORS),
      wood_golem: buildEnemySpriteSet([GOLEM_F1, GOLEM_F2], GOLEM_COLORS),
      mana_bird: buildEnemySpriteSet([BIRD_F1, BIRD_F2], BIRD_COLORS),
      dash_wolf: buildEnemySpriteSet([WOLF_F1, WOLF_F2], WOLF_COLORS),
      aqueduct_wisp: buildEnemySpriteSet([WISP_F1, WISP_F2], WISP_COLORS),
      rock_beetle: buildEnemySpriteSet([BEETLE_F1, BEETLE_F2], BEETLE_COLORS),
      canyon_hawk: buildEnemySpriteSet([HAWK_F1, HAWK_F2], HAWK_COLORS),
      swamp_toad: buildEnemySpriteSet([TOAD_F1, TOAD_F2], TOAD_COLORS),
      phantom_eye: buildEnemySpriteSet([EYE_F1, EYE_F2], EYE_COLORS),
      obsidian_golem: buildEnemySpriteSet([OBSIDIAN_F1, OBSIDIAN_F2], OBSIDIAN_COLORS),
      frost_core: buildEnemySpriteSet([FROST_CORE_F1, FROST_CORE_F2], FROST_CORE_COLORS),
      elite_golem: buildEnemySpriteSet([ELITE_F1, ELITE_F2], ELITE_COLORS),
      boss_aqueduct: buildEnemySpriteSet([BOSS_AQUEDUCT_F1, BOSS_AQUEDUCT_F2], BOSS_AQUEDUCT_COLORS),
      boss_frost_wyrm: buildEnemySpriteSet([BOSS_FROST_WYRM_F1, BOSS_FROST_WYRM_F2], BOSS_FROST_WYRM_COLORS),
      boss_earth_mage: buildEnemySpriteSet([BOSS_EARTH_MAGE_F1, BOSS_EARTH_MAGE_F2], BOSS_EARTH_MAGE_COLORS),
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
      supply_crate: bakePixelMatrix(
        [
          '.oooooooooooo.',
          'oggyyyyyyyyggo',
          'ogmmmmmmmmmmgo',
          'ogmoolllloomgo',
          'ogmolwwwwlomgo',
          'oggyyyyyyyyggo',
          'oooooooooooooo',
          'ogmmmmggmmmmgo',
          'ogmmmgyygmmmgo',
          'ogmmmmggmmmmgo',
          'ogmmmmmmmmmmgo',
          'oggyyyyyyyyggo',
          '.oooooooooooo.',
          '..............',
        ],
        {
          o: PALETTE.outline,
          g: '#e8a832',
          y: '#fff099',
          m: '#7d4d2c',
          l: '#4cd4ff',
          w: '#e8fcff',
        },
      ),
    },
  };

  return cachedAtlas;
}
