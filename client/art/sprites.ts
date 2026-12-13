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

// ============================================================
// KANNE (18x22) — Warm copper short bob, cream cloak, aqua staff
// ============================================================
const KANNE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  H: PALETTE.kanneHair,
  h: PALETTE.kanneHairLight,
  d: PALETTE.kanneHairDark,
  s: PALETTE.skin,
  p: PALETTE.blush,
  e: PALETTE.eyeDark,
  w: PALETTE.eyeWhite,
  c: PALETTE.kanneCloak,
  C: PALETTE.kanneCloakShade,
  t: PALETTE.kanneTunic,
  k: PALETTE.kanneTunicDark,
  g: PALETTE.kanneGold,
  m: '#996038',
  b: PALETTE.kanneWaterCore,
  a: PALETTE.kanneWaterLight,
};

const KANNE_IDLE = [
  '.....oooooo.......',
  '....oHHhhHHo......',
  '...oHhhHHHHHo...o.',
  '..oHHHHdHHdHHo.obo',
  '..oHHdssssdHHo.oao',
  '..oHdseswsesHo.obo',
  '..oHdspssspsHo..o.',
  '...oHdssssdHo..om.',
  '...oocggggcoo..om.',
  '..occccggcccco.om.',
  '..ocCccccccCcoom..',
  '..oCCccccccCcom...',
  '...ooottttooo.m...',
  '...oottttttoo.m...',
  '...ootttttto..m...',
  '....otttttto..m...',
  '....oottttoo..m...',
  '....ook..koo......',
  '....ook..koo......',
  '....okk..kko......',
  '....ooo..ooo......',
  '..................',
];

const KANNE_WALK1 = [
  '..................',
  '.....oooooo.......',
  '....oHHhhHHo....o.',
  '...oHhhHHHHHo..obo',
  '..oHHHHdHHdHHo.oao',
  '..oHHdssssdHHo.obo',
  '..oHdseswsesHo..o.',
  '..oHdspssspsHo.om.',
  '...oHdssssdHo..om.',
  '...oocggggcoo..om.',
  '..occccggccccoom..',
  '..ocCccccccCcom...',
  '..oCCccccccCco.m..',
  '...ooottttooo..m..',
  '...oottttttoo..m..',
  '....otttttto...m..',
  '....oottttoo......',
  '...ook....koo.....',
  '..okk......koo....',
  '..ooo......kko....',
  '...........ooo....',
  '..................',
];

const KANNE_WALK2 = [
  '..................',
  '.....oooooo.......',
  '....oHHhhHHo......',
  '...oHhhHHHHHo...o.',
  '..oHHHHdHHdHHo.obo',
  '..oHHdssssdHHo.oao',
  '..oHdseswsesHo.obo',
  '..oHdspssspsHo..o.',
  '...oHdssssdHo..om.',
  '...oocggggcoo..om.',
  '..occccggcccco.om.',
  '..ocCccccccCcoom..',
  '..oCCccccccCcom...',
  '...ooottttooo.m...',
  '...oottttttoo.m...',
  '....otttttto..m...',
  '....oottttoo......',
  '.....ookkoo.......',
  '....ook..kko......',
  '....okk..ooo......',
  '....ooo...........',
  '..................',
];

// ============================================================
// LAWINE (18x22) — Cobalt twin-tails, noble navy dress, frost staff
// ============================================================
const LAWINE_COLORS: Record<string, string> = {
  o: PALETTE.outline,
  H: PALETTE.lawineHair,
  h: PALETTE.lawineHairLight,
  d: PALETTE.lawineHairDark,
  s: PALETTE.skin,
  p: PALETTE.blush,
  e: '#182b6e',
  w: PALETTE.lawineWhite,
  c: PALETTE.lawineDress,
  C: PALETTE.lawineDressDark,
  r: PALETTE.lawineRibbon,
  m: PALETTE.lawineStaff,
  b: PALETTE.lawineIceCore,
  a: '#ffffff',
  k: '#1a233d',
};

const LAWINE_IDLE = [
  '.....oooooo.......',
  '....oHHhhHHo....o.',
  '..roHhhHHHHHor.obo',
  '.oHoHHHdHHdHHoHoao',
  '.oHooHdssssdHoHobo',
  '.oHoHdseswsesHoHo.',
  '.ododHssssssHdodom',
  '.od.oHdssssdHo.dom',
  '.oH..oowrrwoo..Hom',
  '.oH.ocwwrrwwco.Hom',
  '.od.oCccrrccCcoHm.',
  '..o.oCccccccCcom..',
  '....ooCccccCoo.m..',
  '...oCccccccccCo.m.',
  '...oCccccccccCo.m.',
  '...oCCccccccCCo.m.',
  '....ooCCCCCCoo....',
  '.....ook..koo.....',
  '.....ook..koo.....',
  '.....okk..kko.....',
  '.....ooo..ooo.....',
  '..................',
];

const LAWINE_WALK1 = [
  '..................',
  '.....oooooo.....o.',
  '....oHHhhHHo...obo',
  '..roHhhHHHHHor.oao',
  '.oHoHHHdHHdHHoHobo',
  '.oHooHdssssdHoHo..',
  '.oHoHdseswsesHoHom',
  '.ododHssssssHdodom',
  'od..oHdssssdHo..dm',
  'oH...oowrrwoo...Hm',
  'od..ocwwrrwwco..Hm',
  '.o..oCccrrccCcom..',
  '....oCccccccCcom..',
  '...ooCccccccCoo.m.',
  '...oCccccccccCo.m.',
  '...oCCccccccCCo.m.',
  '....ooCCCCCCoo....',
  '....ook....koo....',
  '...okk......koo...',
  '...ooo......kko...',
  '............ooo...',
  '..................',
];

const LAWINE_WALK2 = [
  '..................',
  '.....oooooo.......',
  '....oHHhhHHo....o.',
  '..roHhhHHHHHor.obo',
  '.oHoHHHdHHdHHoHoao',
  '.oHooHdssssdHoHobo',
  '.oHoHdseswsesHoHo.',
  '.ododHssssssHdodom',
  '..d.oHdssssdHo.dom',
  '..H..oowrrwoo..Hom',
  '..d.ocwwrrwwco.Hom',
  '....oCccrrccCcom..',
  '....oCccccccCcom..',
  '...ooCccccccCoo.m.',
  '...oCccccccccCo.m.',
  '...oCCccccccCCo.m.',
  '....ooCCCCCCoo....',
  '......ookkoo......',
  '.....ook..kko.....',
  '.....okk..ooo.....',
  '.....ooo..........',
  '..................',
];

// ============================================================
// PIXEL PORTRAITS (24x24) x 4 MOODS EACH
// ============================================================
function buildKannePortrait(mood: PortraitMood): HTMLCanvasElement {
  const colors: Record<string, string> = {
    B: '#222b40',
    G: '#2c3d59',
    o: PALETTE.outline,
    H: PALETTE.kanneHair,
    h: PALETTE.kanneHairLight,
    d: PALETTE.kanneHairDark,
    s: PALETTE.skin,
    S: PALETTE.skinShade,
    p: PALETTE.blush,
    e: '#3b241d',
    w: '#ffffff',
    c: PALETTE.kanneCloak,
    C: PALETTE.kanneCloakShade,
    g: PALETTE.kanneGold,
    q: '#6ce2ff', // sweat drop
    m: '#c45858', // mouth
  };

  const browRow =
    mood === 'angry'
      ? 'BGooHHdsdssssdsdHHooGGGB'
      : mood === 'flustered'
        ? 'BGooHHdssssssssdHHooGqGB'
        : 'BGooHHdssssssssdHHooGGGB';

  const eyeRow1 =
    mood === 'smile'
      ? 'BGooHdsddssssddsHHooGGGB'
      : 'BGooHdsewsssswesHHooGGGB';

  const eyeRow2 =
    mood === 'smile'
      ? 'BGooHdsdssssssdsHHooGGGB'
      : 'BGooHdseesssseesHHooGGGB';

  const cheekRow =
    mood === 'flustered'
      ? 'BGooHdsppssssppsHHooGqGB'
      : mood === 'smile'
        ? 'BGooHdsppssssppsHHooGGGB'
        : 'BGooHdspsssssspsHHooGGGB';

  const mouthRow =
    mood === 'smile'
      ? 'BGGooHdsssmmmssdHooGGGGB'
      : mood === 'angry'
        ? 'BGGooHdsssSmSssdHooGGGGB'
        : mood === 'flustered'
          ? 'BGGooHdssssmmssdHooGGGGB'
          : 'BGGooHdssssSSssdHooGGGGB';

  const rows = [
    'BBBBBBBBBBBBBBBBBBBBBBBB',
    'BGGGGGGGGGGGGGGGGGGGGGGB',
    'BGGGGGGooooooooooGGGGGGB',
    'BGGGGooHHhhhhhhHHooGGGGB',
    'BGGGooHhhHHHHHHhhHooGGGB',
    'BGGooHHHHHHhhHHHHHHooGGB',
    'BGGooHHdHHHddHHHdHHooGGB',
    'BGGooHHdHdssssdHdHHooGGB',
    browRow,
    eyeRow1,
    eyeRow2,
    cheekRow,
    mouthRow,
    'BGGGooHdssssssssdHooGGGB',
    'BGGGGooHddSSSSddHooGGGGB',
    'BGGGGGoooossssooooGGGGGB',
    'BGGGGoooccggggccoooGGGGB',
    'BGGGocccccggggcccccoGGGB',
    'BGGocCccccggggccccCcoGGB',
    'BGGocCccccccccccccCcoGGB',
    'BGoCCccccccccccccccCCoGB',
    'BGoCCccccccccccccccCCoGB',
    'BGooooooooooooooooooooGB',
    'BBBBBBBBBBBBBBBBBBBBBBBB',
  ];

  return bakePixelMatrix(rows, colors);
}

function buildLawinePortrait(mood: PortraitMood): HTMLCanvasElement {
  const colors: Record<string, string> = {
    B: '#1c243b',
    G: '#243252',
    o: PALETTE.outline,
    H: PALETTE.lawineHair,
    h: PALETTE.lawineHairLight,
    d: PALETTE.lawineHairDark,
    s: PALETTE.skin,
    S: PALETTE.skinShade,
    p: PALETTE.blush,
    e: '#182b6e',
    w: '#ffffff',
    c: PALETTE.lawineDress,
    C: PALETTE.lawineDressDark,
    r: PALETTE.lawineRibbon,
    q: '#7ae8ff',
    m: '#c45858',
  };

  const browRow =
    mood === 'angry'
      ? 'BGoHoHdssddddssdHoHoGGGB'
      : mood === 'flustered'
        ? 'BGoHoHdssssssssdHoHoGqGB'
        : 'BGoHoHdssssssssdHoHoGGGB';

  const eyeRow1 = 'BGoHoHdsewsssswesdHoHoGB';

  const eyeRow2 =
    mood === 'angry'
      ? 'BGoHoHdseesssseesdHoHoGB'
      : 'BGoHoHdseesssseesdHoHoGB';

  const cheekRow =
    mood === 'flustered'
      ? 'BGoHoHdsppssssppsdHoHoGB'
      : mood === 'smile'
        ? 'BGoHoHdspsssssspsdHoHoGB'
        : 'BGoHoHdssssssssssdHoHoGB';

  const mouthRow =
    mood === 'smile'
      ? 'BGoHoHdsssmmmssdHoHoGGGB'
      : mood === 'angry'
        ? 'BGoHoHdssssmmssdHoHoGGGB'
        : mood === 'flustered'
          ? 'BGoHoHdssssSmssdHoHoGGGB'
          : 'BGoHoHdssssSSssdHoHoGGGB';

  const rows = [
    'BBBBBBBBBBBBBBBBBBBBBBBB',
    'BGGGGGGGGGGGGGGGGGGGGGGB',
    'BGGGGGGooooooooooGGGGGGB',
    'BGGGGooHHhhhhhhHHooGGGGB',
    'BGGroHhhHHHHHHHHhhHorGGB',
    'BGorHHHHHHhhhhHHHHHHroGB',
    'BGoHoHHdHHHddHHHdHHoHoGB',
    'BGoHoHHdHdssssdHdHHoHoGB',
    browRow,
    eyeRow1,
    eyeRow2,
    cheekRow,
    mouthRow,
    'BGodoHdssssssssssdHodoGB',
    'BGodoHddSSSSSSSSddHodoGB',
    'BGodoGoooossssooooGodoGB',
    'BGodGooowwrrrrwwwooGdoGB',
    'BGoHGoccwwwrrwwwccoGHoGB',
    'BGodGoCCcwwrrwwcCCoGdoGB',
    'BGGooCCCccccccccCCCoGGGB',
    'BGooCCCccccccccccCCCoGGB',
    'BGooCCCccccccccccCCCoGGB',
    'BGooooooooooooooooooooGB',
    'BBBBBBBBBBBBBBBBBBBBBBBB',
  ];

  return bakePixelMatrix(rows, colors);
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
        '.....oaaO.....'.toLowerCase(),
        '....oWwaWo....',
        '.....oWWo.....',
        '..............',
        '...oooooooo...',
        '.ooWWwwwwWWoo.',
        'oWWwaaawwwWWwo',
        'oWwwWWwwwwwwwO'.replace('O', 'o'),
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
          '..ohwohhO.'.replace('O', 'o'),
          '..ohhhhdO.'.replace('O', 'o'),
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
