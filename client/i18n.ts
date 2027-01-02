import { CHARACTERS } from '../shared/config/characters.js';
import { CUTSCENES } from '../shared/config/cutscenes.js';
import { QUICK_PERK_POOL, SKILLS } from '../shared/config/skills.js';
import { STAGES } from '../shared/config/stages.js';
import { STATS } from '../shared/config/stats.js';
import type { CharacterId, SkillId, StatId } from '../shared/types.js';

export type Locale = 'zh-TW' | 'en';

export const LOCALE_STORAGE_KEY = 'kl_locale';

type LocaleListener = (locale: Locale) => void;

const listeners = new Set<LocaleListener>();

function loadInitialLocale(): Locale {
  if (typeof localStorage === 'undefined') return 'zh-TW';
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh-TW') return saved;
  } catch {
    // ignore storage restrictions
  }
  return 'zh-TW';
}

let currentLocale: Locale = loadInitialLocale();

export function getLocale(): Locale {
  return currentLocale;
}

export function applyDocumentLocale(locale: Locale = currentLocale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale === 'en' ? 'en' : 'zh-Hant';
  document.title =
    locale === 'en'
      ? 'Kanne × Lawine: Arcane Trials — Retro Pixel Survivors'
      : '康涅 × 拉比涅：魔導試煉 — 復古像素倖存者';
}

export function setLocale(locale: Locale): void {
  if (locale === currentLocale) return;
  currentLocale = locale;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore storage restrictions
    }
  }
  applyDocumentLocale(locale);
  for (const fn of listeners) {
    fn(locale);
  }
}

export function toggleLocale(): Locale {
  const next: Locale = currentLocale === 'zh-TW' ? 'en' : 'zh-TW';
  setLocale(next);
  return next;
}

export function onLocaleChange(listener: LocaleListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function renderLangToggleButton(id: string, compact = false): string {
  const isZh = currentLocale === 'zh-TW';
  const label = compact
    ? `<span class="${isZh ? 'lang-active' : 'lang-muted'}">繁</span><span class="lang-sep">/</span><span class="${!isZh ? 'lang-active' : 'lang-muted'}">EN</span>`
    : `<span class="${isZh ? 'lang-active' : 'lang-muted'}">繁中</span><span class="lang-sep">/</span><span class="${!isZh ? 'lang-active' : 'lang-muted'}">EN</span>`;
  const aria = isZh ? 'Switch language to English' : '切換語言為繁體中文';
  return `<button class="pixel-btn tiny-btn lang-toggle-btn ${compact ? 'compact' : ''}" id="${id}" type="button" title="${aria}" aria-label="${aria}">${label}</button>`;
}

// ============================================================================
// ENGLISH LOCALIZATION TABLES (100% coverage tested in client/__tests__/i18n.test.ts)
// ============================================================================

export interface LocalizedCharacter {
  name: string;
  secondaryName: string;
  title: string;
  passiveName: string;
  passiveDesc: string;
}

export const EN_CHARACTERS: Record<CharacterId, LocalizedCharacter> = {
  kanne: {
    name: 'Kanne',
    secondaryName: '康涅',
    title: 'Magic School · Water-Control Apprentice',
    passiveName: 'Water-Drawn Surge',
    passiveDesc:
      'Cannot conjure water from nothing; stepping into natural water draws its flow for 5s, scaling Water DMG (+14%–+50%), cast speed, area, and physical mass armor pierce by level',
  },
  lawine: {
    name: 'Lawine',
    secondaryName: '拉比涅',
    title: 'Magic School · Elite Ice Apprentice',
    passiveName: 'Elite Prodigy · Absolute Frost',
    passiveDesc:
      'Superior raw talent (+10% all spell DMG); Ice spells hitting Wet foes instantly Freeze them and trigger Shatter Crits (+45% vs Monsters / +32% vs Bosses)',
  },
};

export interface LocalizedSkill {
  name: string;
  subtitle: string;
  description: string;
  levelSummaries: readonly string[];
}

export const EN_SKILLS: Record<SkillId, LocalizedSkill> = {
  water_bolt: {
    name: 'Water Bolt',
    subtitle: 'Kanne Exclusive · Water',
    description:
      'Launches a water orb at the nearest monster, bursting into a splash on impact that inflicts Wet.',
    levelSummaries: [
      'Basic water bolt + small Wet splash',
      '+1 pierce & slightly wider splash',
      'Twin water bolts for steady splash control',
      'Higher damage and wider splash radius',
      'Pierce increased to 3, faster cooldown',
      'Triple water-bolt volley to suppress swarms',
      'High-pressure 4-pierce torrent bolts',
      'Quad-torrent high-pressure mastery!',
    ],
  },
  tidal_orb: {
    name: 'Tidal Orb',
    subtitle: 'Kanne Exclusive · Water',
    description:
      'Condenses a pressurized water sphere overhead at mid-close range and slams it down for heavy damage, knockback, and Wet; expands and pierces armor when Water-Empowered.',
    levelSummaries: [
      'Condenses 1 water orb nearby for heavy Wet slam',
      'Slightly higher slam damage and impact radius',
      'Stronger surge impact with shorter cooldown',
      'High-pressure slam with longer Wet duration',
      'Unlocks 2 consecutive Tidal Orbs',
      'Wider impact radius and twin-orb damage boost',
      'Heavy twin-wave slam for steady crowd breaking',
      'Triple-surge sky-crushing deluge mastery!',
    ],
  },
  aqua_orbit: {
    name: 'Aqua Orbit',
    subtitle: 'Kanne Exclusive · Water',
    description:
      'Water orbs whirl around you, knocking back close-range monsters and applying Wet.',
    levelSummaries: [
      '2 orbiting water orbs for close defense',
      'Wider orbit radius and higher damage',
      '3 water orbs for reliable self-defense',
      'Faster rotation and stronger knockback hits',
      '4 high-speed orbs forming a tight guard',
      '5 chained orbs pushing swarms back',
      'Wide, high-speed torrent barrier ring',
      'Six-orb rushing wall of water mastery!',
    ],
  },
  ice_arrow: {
    name: 'Piercing Ice Arrow',
    subtitle: 'Lawine Exclusive · Ice',
    description:
      'Auto-targets foes with high-speed piercing ice arrows; hitting Wet or waterside monsters Freezes and triggers Shatter Crits!',
    levelSummaries: [
      'Sharp ice arrow piercing 2 monsters',
      'Pierce increased to 3 with higher damage',
      'Twin piercing arrows to clear lines',
      '4-pierce arrows with longer Freeze duration',
      'Rapid 5-pierce volley shots',
      'Triple fan of piercing ice arrows',
      '6-pierce sub-zero sniping volleys',
      'Quad hyper-velocity ice arrow storm!',
    ],
  },
  frost_nova: {
    name: 'Frost Nova',
    subtitle: 'Lawine Exclusive · Ice',
    description:
      'Periodically unleashes a ring of biting frost around you, chilling nearby foes and shattering Wet monsters on contact.',
    levelSummaries: [
      'Basic frost burst that chills nearby foes',
      'Wider frost ring and slightly faster cooldown',
      'Higher burst damage and longer Freeze',
      'Wide sub-zero pulse for crowd control',
      'Broad wave-clearing frost shockwave',
      'Rapid deep-freeze ring against melee swarms',
      'Massive frost-domain detonation',
      'Absolute-zero domain burst mastery!',
    ],
  },
  icicle_drop: {
    name: 'Icicle Drop',
    subtitle: 'Lawine Exclusive · Ice',
    description:
      'Drops massive icicles onto dense clusters for high burst AoE damage; hitting Wet foes triggers spreading ice shatters.',
    levelSummaries: [
      'Drops 1 icicle onto monster clusters',
      'Wider impact radius and higher burst damage',
      'Drops 2 high-impact icicles at once',
      'Stronger twin icicles with wider blast',
      'Triple icicle bombardment on swarms',
      'Rapid giant icicle strikes',
      'Quad glacial spear judgment',
      'Five-pillar avalanche icicle mastery!',
    ],
  },
  zoltraak: {
    name: 'Zoltraak',
    subtitle: 'Magic School Standard · Arcane',
    description:
      'Standard offensive magic taught at every magic school — fires pinpoint instant mana beams at the nearest threat.',
    levelSummaries: [
      'Pinpoint beam sniping a single high threat',
      'Slightly stronger beam and faster cast',
      'Locks onto 2 targets with twin beams',
      'High-output twin beams for picking off elites',
      'Triple-beam volley clearing threats swiftly',
      'Rapid-fire arcane sniping barrage',
      'Quad-beam precision sweep',
      'Five-beam instant arcane salvo mastery!',
    ],
  },
  defense_barrier: {
    name: 'Defensive Magic',
    subtitle: 'Magic School Standard · Barrier',
    description:
      'Manifests a hexagonal honeycomb barrier that blocks one incoming hit and blasts nearby monsters away.',
    levelSummaries: [
      'Reforms shield every 10s + knockback blast',
      'Barrier recharge shortened to 9s',
      'Wider shockwave radius and stronger counter',
      'Steady 7s barrier for generous safety',
      'Reinforced hex barrier + broad knockback',
      'High-frequency barrier with heavy counter DMG',
      'Ultra-fast honeycomb shield, rock solid',
      '3.6s seamless Defensive Magic mastery!',
    ],
  },
};

export interface LocalizedQuickPerk {
  name: string;
  desc: string;
}

export const EN_QUICK_PERKS: Record<string, LocalizedQuickPerk> = {
  qp_power: { name: 'Mana Surge', desc: '+10% DMG this stage' },
  qp_haste: { name: 'Swift Chant', desc: '-7% Cooldown this stage' },
  qp_speed: { name: 'Nimble Step', desc: '+8% Move Speed this stage' },
  qp_area: { name: 'Expanded Sigil', desc: '+10% Spell Area this stage' },
  qp_magnet: { name: 'Mana Draw', desc: '+25% Pickup Range this stage' },
  qp_heal: { name: 'Field Mend', desc: 'Instantly restore 20 HP' },
};

export interface LocalizedStat {
  name: string;
  shortDesc: string;
  perRankLabel: string;
}

export const EN_STATS: Record<StatId, LocalizedStat> = {
  power: {
    name: 'Mana Potency',
    shortDesc: 'Increases all spell damage',
    perRankLabel: 'DMG +6%',
  },
  haste: {
    name: 'Cast Speed',
    shortDesc: 'Shortens spell casting intervals',
    perRankLabel: 'CD -4%',
  },
  area: {
    name: 'Spell Area',
    shortDesc: 'Expands Tidal Orb, frost rings & splash radii',
    perRankLabel: 'Area +6%',
  },
  speed: {
    name: 'Footwork',
    shortDesc: 'Improves movement and dodging speed',
    perRankLabel: 'SPD +4%',
  },
  vitality: {
    name: 'Stamina',
    shortDesc: 'Raises max HP and heals immediately',
    perRankLabel: 'HP +20',
  },
  magnet: {
    name: 'Mana Sense',
    shortDesc: 'Expands auto-pickup range for XP crystals',
    perRankLabel: 'Range +14%',
  },
};

export interface LocalizedStage {
  name: string;
  subtitle: string;
  bossName?: string;
  bossTitle?: string;
  waves: readonly { bannerTitle: string; bannerSubtitle: string }[];
  tutorialHints: readonly string[];
}

export const EN_STAGES: Record<string, LocalizedStage> = {
  stage_1_courtyard: {
    name: 'Magic School · Courtyard Grounds',
    subtitle: 'Afternoon Practical Spell Drill',
    waves: [
      {
        bannerTitle: 'Courtyard Practical Drill · Begin',
        bannerSubtitle: 'Get a feel for movement and the central fountain\'s mana resonance',
      },
      {
        bannerTitle: 'Golems & Mana Birds Appear',
        bannerSubtitle: 'Watch the skies for swooping birds and use stone pillars for spacing',
      },
      {
        bannerTitle: 'Reinforced Practice Golem Enters!',
        bannerSubtitle: 'Dodge its charged mana bolts and hold out until the bell rings',
      },
    ],
    tutorialHints: [
      'Move with WASD / Arrow Keys. Check the bottom-right minimap for water, borders, and gold supply crates.',
      'Kanne draws water power near the fountain; Lawine can instantly Freeze Wet monsters by the water.',
      'Gold supply crates heal HP and grant brief haste. Press 1 / 2 / 3 on level-up for instant perks.',
      'Watch for the Reinforced Golem\'s charged shots — survive the remaining time to pass the drill.',
    ],
  },

  stage_2_creek_woods: {
    name: 'Back-Mountain Creek Woods',
    subtitle: 'Forest Stream & Wild Mana Wolves',
    waves: [
      {
        bannerTitle: 'Back-Mountain Woods · Wolves Prowling',
        bannerSubtitle: 'Watch the straight charge lines when wolves crouch to lunge',
      },
      {
        bannerTitle: 'Creekside Pack Ambush',
        bannerSubtitle: 'Kite along the stream banks and through the tree line',
      },
      {
        bannerTitle: 'Final Push · Forest Stampede!',
        bannerSubtitle: 'Hold off the last wave to finish field training',
      },
    ],
    tutorialHints: [
      'Wild wolves lunge straight forward after charging — sidestep out of their path to dodge.',
    ],
  },

  stage_2_dusk: {
    name: 'Dusk Creek Valley',
    subtitle: 'Twilight Forest Swarm',
    waves: [
      {
        bannerTitle: 'Dusk Falls · Valley Stirring',
        bannerSubtitle: 'Monsters grow fiercer as night closes in',
      },
      {
        bannerTitle: 'Twilight Wolf Pack Surge!',
        bannerSubtitle: 'Use trees and boulders to block ranged bolts',
      },
      {
        bannerTitle: 'Nightfall · Final Stand!',
        bannerSubtitle: 'Endure the final assault to return to campus',
      },
    ],
    tutorialHints: [],
  },

  stage_4_aqueduct: {
    name: 'Ancient Subterranean Aqueduct',
    subtitle: 'Magic School Graduation Field Exam',
    bossName: 'Ancient Aqueduct Behemoth',
    bossTitle: 'Ancient Beast of the Sunken Canals',
    waves: [
      {
        bannerTitle: 'Heavy tremors echo from the depths……',
        bannerSubtitle: 'Clear the canal wisps and brace for the Behemoth',
      },
    ],
    tutorialHints: [
      'Lure the Ancient Aqueduct Behemoth into stone walls to shatter its Hydro Armor and open a stun window.',
    ],
  },

  stage_5_canyon: {
    name: 'Northern Redstone Canyon',
    subtitle: 'Frontier Monster-Clearing Commission',
    waves: [
      {
        bannerTitle: 'Redstone Canyon · Rockfalls & Badlands Swarm',
        bannerSubtitle: 'Dodge falling redstone boulders and long-range diving Hawks — keep moving!',
      },
      {
        bannerTitle: 'Armored Canyon Tide · Surrounded!',
        bannerSubtitle: 'Stay mobile — never let beetles and rockfalls seal off your escape',
      },
      {
        bannerTitle: 'Final Push · Twin Elites Descend!',
        bannerSubtitle: 'Survive the closing rockfall and dust-storm siege to clear the contract',
      },
    ],
    tutorialHints: [
      'Canyon rockfalls strike warning rings underfoot, and Hawks dive from afar — never stand still!',
    ],
  },

  stage_6_dry_riverbed: {
    name: 'Parched Ancient Riverbed',
    subtitle: 'Miasma-Choked Association Field Trial',
    waves: [
      {
        bannerTitle: 'Ancient Riverbed · Toxic Fog Rising',
        bannerSubtitle: 'Swamp Toads spit corrosive acid pools that deny footing',
      },
      {
        bannerTitle: 'Venomous Siege · Twin Elites Advance!',
        bannerSubtitle: 'Never linger in one spot — use the riverbed ledges as cover',
      },
      {
        bannerTitle: 'Final Minutes · Riverbed Rampage!',
        bannerSubtitle: 'Grit your teeth and hold out until the trial ends',
      },
    ],
    tutorialHints: [
      'Swamp Toad acid pools deal heavy corrosive damage — move immediately when you spot a landing warning.',
    ],
  },

  stage_7_fortress: {
    name: 'Citadel Trial Hall',
    subtitle: 'Sealed Hall of the Northern Association Citadel',
    waves: [
      {
        bannerTitle: 'Sealed Hall Awakens · Arcane Guardians Stir',
        bannerSubtitle: 'Weave behind stone pillars to shake Phantom Eye homing orbs',
      },
      {
        bannerTitle: 'Citadel Array Overdrive · Twin Elites Enter!',
        bannerSubtitle: 'Dodge homing volleys and avoid getting boxed in by Obsidian Golems',
      },
      {
        bannerTitle: 'Hall Seal Yielding · Last Stand!',
        bannerSubtitle: 'Endure the pressure to unseal the gate to the frozen depths',
      },
    ],
    tutorialHints: [
      'Break Phantom Eye homing orbs against the hall\'s stone pillars; Obsidian Golems carry heavy armor.',
    ],
  },

  stage_8_frost_ruins: {
    name: 'Azure Frost Ruins',
    subtitle: 'Third-Class Mage Certification · Glacial Depths',
    bossName: 'Frost-Armored Wyrm',
    bossTitle: 'Guardian Wyrm of the Azure Wastes',
    waves: [
      {
        bannerTitle: 'Blizzard Closing In · The Wyrm Awakens!',
        bannerSubtitle: 'Clear the frost vanguard and use the ice pillars for the duel ahead',
      },
    ],
    tutorialHints: [
      'Shatter Frost Cores while the Wyrm channels to weaken or cancel its cataclysm; it speeds up drastically at low HP.',
    ],
  },

  stage_9_exam_forest: {
    name: 'Äußerst · Barrier Deepwoods',
    subtitle: 'First-Class Mage First Exam · Chasing the Stolen Stille',
    waves: [
      {
        bannerTitle: 'Barrier Deepwoods · Exam Beasts & Stone Ambush!',
        bannerSubtitle: 'The sky barrier seals out the rain — dodge ground spikes and use the forest pools',
      },
      {
        bannerTitle: 'Rival Pursuers Closing In · Forest Siege!',
        bannerSubtitle: 'Heavy beast waves paired with long-range rock spikes — push toward the rendezvous',
      },
      {
        bannerTitle: 'Breakout · Final Thirty Seconds!',
        bannerSubtitle: 'Break through the ambush and chase down the squad that stole the Stille!',
      },
    ],
    tutorialHints: [
      'The pale sky barrier blocks all rain, leaving only two shallow pools — watch for red stone-spike rings underfoot and keep moving.',
    ],
  },

  stage_10_broken_barrier: {
    name: 'Äußerst · Parched Stone Gorge',
    subtitle: 'First-Class Mage First Exam · Final Standoff',
    bossName: 'Richter',
    bossTitle: 'Earth Mage Holding the Line',
    waves: [
      {
        bannerTitle: 'Parched Stone Gorge · Retreat Sealed by Rock Walls!',
        bannerSubtitle: 'No minions — face the Earth Mage directly!',
      },
    ],
    tutorialHints: [
      'Richter\'s ochre Earth Shield blocks all HP damage — try to crack through it, use his rising walls as cover, and stay alive!',
    ],
  },
};

export interface LocalizedCutscene {
  title: string;
  nodes: Record<string, { speakerName: string; text: string }>;
}

export const EN_CUTSCENES: Record<string, LocalizedCutscene> = {
  intro_academy: {
    title: 'Prologue · Afternoon Courtyard at Magic School',
    nodes: {
      n1: {
        speakerName: 'Lawine',
        text: 'Hey, Kanne. The practical drill bell already rang — how long are you planning to hide behind the flowerbed?',
      },
      n2: {
        speakerName: 'Kanne',
        text: 'Ow, ow, ow! Lawine, stop pulling my hair! The instructor let out way too many wooden golems today — what if we get surrounded……?!',
      },
      n3: {
        speakerName: 'Lawine',
        text: 'Then don\'t get surrounded. If a school drill makes your knees shake, how do you expect to survive once we step past those gates?',
      },
      n4: {
        speakerName: 'Lawine',
        text: 'The courtyard fountain is still full of water, so you won\'t be empty-handed. Move it — the golems are closing in.',
      },
      n5: {
        speakerName: 'Kanne',
        text: 'Ugh…… always so blunt. Fine, fine — I\'ll hold my ground!',
      },
    },
  },

  clear_tutorial: {
    title: 'Interlude · After the Drill Bell',
    nodes: {
      c1: {
        speakerName: 'Kanne',
        text: 'Phew…… I really thought I was going to get flattened! Though those last few water bolts felt way sharper than usual!',
      },
      c2: {
        speakerName: 'Lawine',
        text: 'Don\'t celebrate too soon. The instructor just posted tomorrow\'s notice — anyone who passed goes to the back-mountain creek for field training. No wooden dummies out there, just real wild wolves.',
      },
      c3: {
        speakerName: 'Kanne',
        text: 'W-Wild wolves?! Then I\'d better go back over my grimoire and drill some new spells tonight…… Lawine, stay and review with me!',
      },
    },
  },

  intro_creek_woods: {
    title: 'Back-Mountain Creek · Forest Breeze',
    nodes: {
      w1: {
        speakerName: 'Kanne',
        text: 'Whoa…… the forest breeze feels so cool, and the creek water is even clearer than I imagined! I could stay out here all day!',
      },
      w2: {
        speakerName: 'Lawine',
        text: 'Shh — quiet. There are eyes watching us behind those bushes. Mana wolves are moving in — look sharp!',
      },
      w3: {
        speakerName: 'Kanne',
        text: 'Got it! Stick to the creek bank and tree cover — don\'t let them corner us!',
      },
    },
  },

  clear_creek_woods: {
    title: 'Interlude · Creek Valley Before Sunset',
    nodes: {
      m1: {
        speakerName: 'Kanne',
        text: 'My heart practically stopped when that wolf lunged…… but we really made it through, Lawine!',
      },
      m2: {
        speakerName: 'Lawine',
        text: 'Mm, much better than moping behind a flowerbed. Still, the sun is dropping and the woods turn nastier before nightfall — steady your mana and hold out through dusk.',
      },
    },
  },

  clear_woods_to_grad: {
    title: 'Interlude · Wax-Sealed Envelope',
    nodes: {
      e1: {
        speakerName: 'Lawine',
        text: 'Night\'s completely fallen. Even the pickiest instructor won\'t have an excuse to hold us back now.',
      },
      e2: {
        speakerName: 'Kanne',
        text: 'W-Wait a second! This wax-sealed envelope the instructor just handed us says…… "Graduation Field Exam: Clear the Ancient Subterranean Aqueduct outside town"?!',
      },
      e3: {
        speakerName: 'Lawine',
        text: 'So the day is finally here. Upperclassmen say some ancient beast has been nesting deep in those sunken canals — stay calm and prepare your spells properly before we head down.',
      },
    },
  },

  intro_aqueduct: {
    title: 'Ancient Aqueduct · Damp Echoes',
    nodes: {
      a1: {
        speakerName: 'Kanne',
        text: 'Brr, it\'s so chilly down here…… moss-covered stone everywhere, and our footsteps keep echoing. It\'s giving me the creeps……',
      },
      a2: {
        speakerName: 'Lawine',
        text: 'Keep moving — those are wisps drifting out of the stonework! And that heavy presence in the depths just woke up — the beast is about to charge!',
      },
      a3: {
        speakerName: 'Kanne',
        text: 'Once we bring it down, we officially graduate from magic school, right? Alright…… no more hiding. Watch my back, Lawine!',
      },
    },
  },

  clear_aqueduct: {
    title: 'Interlude · The Day We Left the Gates',
    nodes: {
      g1: {
        speakerName: 'Kanne',
        text: 'I-It\'s down!! We actually took down a beast that huge!!',
      },
      g2: {
        speakerName: 'Lawine',
        text: '……Yeah. You were a little more dependable than usual today. Come on — let\'s head back up and collect our diplomas.',
      },
      g3: {
        speakerName: 'Narrator',
        text: '— That spring, the two bid farewell to their noisy magic school. After months of town commissions and life on the road, they accepted an unusually high-paying clearing contract in the northern badlands.',
      },
    },
  },

  intro_canyon: {
    title: 'Redstone Canyon · Dry Wind',
    nodes: {
      cn1: {
        speakerName: 'Kanne',
        text: '*Cough*…… This dust storm is awful! We\'ve been taking road contracts for months now, and I still hate dry wind stinging my face.',
      },
      cn2: {
        speakerName: 'Lawine',
        text: 'If you hate it so much, stop drooling over the bounties on the guild board. Look up — hawks are circling the canyon ridge, and stone beetles are closing in below.',
      },
      cn3: {
        speakerName: 'Kanne',
        text: 'I was NOT drooling! A girl\'s just trying to save up some travel coin — come on, let\'s show them how far we\'ve come!',
      },
    },
  },

  clear_canyon: {
    title: 'Interlude · An Association Letter at the Inn',
    nodes: {
      cc1: {
        speakerName: 'Kanne',
        text: 'Phew…… every last monster in the canyon cleared out! You should\'ve seen the mayor\'s jaw drop when we turned in the report!',
      },
      cc2: {
        speakerName: 'Lawine',
        text: 'Not just the mayor. The innkeeper just passed along an evaluation letter from the Continental Magic Association — our record qualifies us for the next tier\'s field trial. Pack your gear.',
      },
    },
  },

  intro_dry_riverbed: {
    title: 'Parched Riverbed · Corrosive Mist',
    nodes: {
      dr1: {
        speakerName: 'Narrator',
        text: '— Several seasons later. The Association\'s designated testing ground turned out to be an ancient dried valley, shrouded year-round in acrid miasma.',
      },
      dr2: {
        speakerName: 'Kanne',
        text: 'Ugh, it reeks…… the mud is bubbling with acid! Stay in this too long and it\'ll melt straight through our boots! Did the examiners pick this place just to torture us?!',
      },
      dr3: {
        speakerName: 'Lawine',
        text: 'Then keep your boots out of it. Those swamp toads won\'t give us room to breathe — if we want the next mage rank, let\'s prove ourselves to the Association.',
      },
    },
  },

  clear_dry_riverbed: {
    title: 'Interlude · Summons to the Citadel',
    nodes: {
      dc1: {
        speakerName: 'Kanne',
        text: 'We made it out alive……! When the acid mist and monsters closed in together, I seriously thought we were done for!',
      },
      dc2: {
        speakerName: 'Lawine',
        text: 'Yet you didn\'t take a single step back. The examiner already signed off — pass the Third-Class Certification at the northern citadel, and we\'ll finally stand as full-fledged mages.',
      },
      dc3: {
        speakerName: 'Narrator',
        text: '— Half a year later, carrying travel-worn staves, the pair pushed open the heavy iron gates of the Continental Magic Association\'s northern citadel.',
      },
    },
  },

  intro_fortress: {
    title: 'Citadel Trial Hall · Flickering Braziers',
    nodes: {
      ft1: {
        speakerName: 'Kanne',
        text: 'This hall is so quiet…… every stone pillar is covered in ancient sealing glyphs. The air feels heavy enough to crush us.',
      },
      ft2: {
        speakerName: 'Lawine',
        text: 'Above us! Those floating arcane eyes already locked on — duck behind the pillars, their mana orbs curve mid-flight!',
      },
      ft3: {
        speakerName: 'Kanne',
        text: 'Even the obsidian guardian golems are waking up…… We\'ve come this far — let\'s break through every last trial in this hall!',
      },
    },
  },

  clear_fortress: {
    title: 'Interlude · The Frozen Gate Unseals',
    nodes: {
      fc1: {
        speakerName: 'Kanne',
        text: 'Phew…… every sealing brazier in the hall went out! Those homing orbs nearly had me running in circles……',
      },
      fc2: {
        speakerName: 'Lawine',
        text: 'The frosted door at the end of the corridor just swung open. The chill pouring through isn\'t ordinary — catch your breath and steady your mana before we step inside.',
      },
    },
  },

  intro_frost_ruins: {
    title: 'Azure Frost Ruins · Breath of Permafrost',
    nodes: {
      fr1: {
        speakerName: 'Kanne',
        text: 'Brr…… so cold! My eyelashes are practically frosting over already, and the mana blowing in from ahead feels like an entire blizzard……',
      },
      fr2: {
        speakerName: 'Lawine',
        text: 'This is the final trial for Third-Class Certification. The Frost-Armored Wyrm nesting in these glacial wastes has sensed us — don\'t let its cold swallow you whole!',
      },
      fr3: {
        speakerName: 'Kanne',
        text: 'My knees might still be shaking a little, but I\'m not the scared kid hiding behind a flowerbed anymore — let\'s go, Lawine!',
      },
    },
  },

  clear_frost_ruins: {
    title: 'Departure · Silver Emblem of the North',
    nodes: {
      fc8_1: {
        speakerName: 'Kanne',
        text: 'The Frost-Armored Wyrm…… it really fell! Look at this silver emblem the examiner handed us — so cool and heavy…… We\'re finally Third-Class Mages!',
      },
      fc8_2: {
        speakerName: 'Lawine',
        text: 'Yeah. All the way from the magic school courtyard to here — took us quite a few years, didn\'t it? By the way…… the Association clerk mentioned the triennial First-Class Mage Exam is coming up in Äußerst.',
      },
      fc8_3: {
        speakerName: 'Kanne',
        text: 'The First-Class Mage Exam……! Lawine, let\'s go together! No matter what awaits us ahead, as long as we\'re together, we can handle anything!',
      },
    },
  },

  intro_exam_forest: {
    title: 'Äußerst · Rainless Barrier Woods',
    nodes: {
      ef0: {
        speakerName: 'Narrator',
        text: '— Äußerst, grounds of the First-Class Mage First Exam. Heavy storm clouds hang low over the sea of trees; fat raindrops drum and crackle against the pale sky barrier overhead, yet not a single drop reaches the breathless woods below.',
      },
      ef1: {
        speakerName: 'Kanne',
        text: 'Listen to that rain crackling overhead…… A whole downpour is hammering right above us, yet not a single drop makes it through the barrier. This exam ground feels designed just to bully me……',
      },
      ef2: {
        speakerName: 'Lawine',
        text: 'Save the complaining — that rival squad already stole our Stille! Chasing after them drew monsters and ambushes right onto us. Move, unless you want to drop out here!',
      },
      ef3: {
        speakerName: 'Kanne',
        text: 'Frieren — that elf in our squad — already went after the scary old man who took the Stille…… We have to break past whoever they left behind to pin us down! Lawine, we have to catch up and take it back!',
      },
    },
  },

  clear_exam_forest: {
    title: 'Cornered · The Parched Stone Gorge',
    nodes: {
      efc1: {
        speakerName: 'Lawine',
        text: 'Hold it! That rumble behind us wasn\'t a monster — the entire mountain trail was just sealed shut by rising stone walls! It\'s a rival examinee who commands earth magic.',
      },
      efc2: {
        speakerName: 'Kanne',
        text: 'Our way back is completely sealed by stone…… The mana pressing down on us is suffocating…… Lawine, are we cornered?',
      },
      efc3: {
        speakerName: 'Lawine',
        text: 'Drop that look before you start crying. Frieren probably has her hands full with that old man — nobody\'s coming to save us. And this guy actually intends to finish us off right here. If we want to walk out alive, we have to find a way to beat him ourselves!',
      },
    },
  },

  intro_exam_finale: {
    title: 'Final Duel · Standoff in the Dry Gorge',
    nodes: {
      bb0: {
        speakerName: 'Narrator',
        text: '— Muffled thunder rolls across the pale dome. Rain drums and crackles relentlessly against the barrier outside, yet not a single drop falls into the dusty stone gorge. Ice arrows and water bolts slam against an impossibly thick ochre shield, scattering into useless dust.',
      },
      bb1: {
        speakerName: 'Lawine',
        text: 'Damn it…… We can\'t even leave a scratch on him! The gap in mana is way too huge……',
      },
      bb2: {
        speakerName: 'Richter, Earth Mage',
        text: 'With all the commotion you two made earlier, I thought I\'d sized you up already. Yet all I see is toothless ice magic paired with a mage who can\'t even fight without water…… What errand did that old man stick me with? This is nothing more than babysitting.',
      },
      bb3: {
        speakerName: 'Kanne',
        text: '……Are you sure you want to stand this close? The human body is sixty percent water, you know.',
      },
      bb4: {
        speakerName: 'Richter, Earth Mage',
        text: '……And what of it? Magic is a realm of visualization. Can you truly picture how water is distributed inside a human body, or how to draw it out and wield it against a mage armored in overwhelming mana?',
      },
      bb5: {
        speakerName: 'Richter, Earth Mage',
        text: 'What you cannot visualize, magic cannot bring into being. Besides — even if water were right here at your feet, a little girl like you could never pose a threat.',
      },
      bb6: {
        speakerName: 'Lawine',
        text: '……So bluffing doesn\'t work on you. What a nasty adult. Still, I figured one thing out — you\'re lying, aren\'t you? Someone cocky enough to stand around lecturing us would\'ve crushed us beside a lake. ……Just what are you so afraid of?',
      },
      bb7: {
        speakerName: 'Richter, Earth Mage',
        text: '……Stay quiet and behave. My only job is to keep you two pinned down. As long as Denken doesn\'t lose——',
      },
      bb8: {
        speakerName: 'Narrator',
        text: '— Before his words even fade, the shadowed gorge floor heaves violently as an ochre earth barrier and a storm of jagged boulders surge forward.',
      },
    },
  },

  clear_exam_finale: {
    title: 'Epilogue · Clear Skies Over Äußerst',
    nodes: {
      bbf1: {
        speakerName: 'Kanne',
        text: 'Hah, hah…… We won! We actually won right in the middle of that downpour! Look at me, I\'m soaked to the bone, Lawine, yet riding that flood of rainwater…… that was the most exhilarating spell I\'ve ever cast!',
      },
      bbf2: {
        speakerName: 'Lawine',
        text: '……Idiot. Five minutes ago your knees were shaking, and one rainstorm turns you cocky. Still…… that torrent you unleashed out there was worthy of every tumble you took in the school courtyard.',
      },
      bbf3: {
        speakerName: 'Kanne',
        text: 'Wait — that sky barrier really shattered out of nowhere…… Could Frieren actually have broken it? Look, the rain stopped and sunset light is pouring in! Coming all this way from that little courtyard fountain feels like a dream……',
      },
      bbf4: {
        speakerName: 'Frieren',
        text: '……Mm. It took a little time to analyze, but I made it before the end. I took the Stille back from that old man too. You two did very well — even I was surprised by the water magic Kanne unleashed in that rain.',
      },
      bbf5: {
        speakerName: 'Lawine',
        text: '……Honestly, there\'s no reading an elf like you. Come on, Kanne, quit grinning — now that the Stille is back, let\'s report in. The next exam won\'t always bring a rainstorm on cue.',
      },
      bbf6: {
        speakerName: 'Frieren',
        text: 'Then let\'s head back. Before the sun sets completely, let\'s pick up something warm to eat and celebrate passing the First Exam.',
      },
      bbf7: {
        speakerName: 'Kanne',
        text: 'Whoa — yes please! I\'ll be counting on both of you next time too — let\'s go pass the rest of the exam together!',
      },
    },
  },
};

// ============================================================================
// RUNTIME BANNER & HINT LOCALIZATION
// ============================================================================

const EN_STATIC_BANNERS: Record<string, { title: string; subtitle: string }> = {
  '★ 時間到・關卡過關！': {
    title: "★ Time's Up · Stage Cleared!",
    subtitle: 'Auto-collecting remaining mana crystals on the field……',
  },
  '✦ 擊碎 1/2 冰核！古龍護盾龜裂（55% → 25%）！': {
    title: '✦ 1/2 Frost Cores Shattered! Wyrm Shield Cracked (55% → 25%)!',
    subtitle: 'Break the 2nd core to cancel its ult and thaw the spring!',
  },
  '⚡ 霜鎧古龍・第 2 階段！霜鎧護盾與魔物軍勢！': {
    title: '⚡ Frost-Armored Wyrm · Phase 2! Frost Shield & Horde!',
    subtitle: '25% DMG reduction, heavy reinforcements & faster wing dives!',
  },
  '⚡ 古代水道巨獸・第 2 階段！展開水壓護膜！': {
    title: '⚡ Ancient Aqueduct Behemoth · Phase 2! Hydro Armor Up!',
    subtitle: '20% DMG reduction & canal wisps — lure its charge into walls to shatter it!',
  },
  '🔥 霜鎧古龍・極寒暴走！攻速移速全面激增！': {
    title: '🔥 Frost-Armored Wyrm · Glacial Berserk! Speed & Fury Surging!',
    subtitle: 'Unlocks 14-way frost novas, chained wing dives & frenzied swarms!',
  },
  '🔥 最終過載・第 3 階段！全周水壓彈幕解鎖！': {
    title: '🔥 Final Overdrive · Phase 3! Full-Ring Hydro Barrage!',
    subtitle: '25% Hydro Armor & rapid strikes — punish every guard break to finish it!',
  },
  '★ 雙冰核全碎！古龍斷招並破防 1.6 秒！': {
    title: '★ Both Cores Shattered! Cast Canceled & Guard Broken (1.6s)!',
    subtitle: 'Cataclysm canceled & spring thawed — strike hard (+35% DMG)!',
  },
  '✦ 單核反噬！大招削弱、古龍失衡破防 0.85 秒！': {
    title: '✦ Single-Core Backlash! Ult Weakened & Wyrm Staggered (0.85s)!',
    subtitle: 'Dodge the weakened frost blasts and punish the brief opening!',
  },
  '❄ 極寒大招爆發！雙層極寒彈幕與連環冰爆！': {
    title: '❄ Glacial Cataclysm Unleashed! Double Nova & Ice Blasts!',
    subtitle: 'Cores left unbroken — evade the twin frost rings and ice zones!',
  },
  '★ 巨獸撞牆碎甲！暈眩 1.8 秒！': {
    title: '★ Wall Slam Guard Break! Stunned for 1.8s!',
    subtitle: 'Hydro Armor shattered! Unleash everything (+45% DMG)!',
  },
  '❄ 霜鎧古龍蓄力詠唱！一處地熱泉已被凍封！': {
    title: '❄ Frost-Armored Wyrm Channeling! A Geothermal Spring Froze Over!',
    subtitle: 'Shatter 2 Frost Cores to cancel its ult (watch for guardian mobs)!',
  },
  '⚠ 魔力枯竭（50%）！': {
    title: '⚠ Mana Depletion (50%)!',
    subtitle: 'Prolonged duel draining mana! Move -50%, Cooldown ×2, DMG Taken ×2!',
  },
  '⚠ 魔力枯竭（75%）！': {
    title: '⚠ Severe Mana Depletion (75%)!',
    subtitle: 'Move -75%, Cooldown ×4, DMG Taken ×4 — total paralysis in 60s!',
  },
  '✖ 魔力耗盡・力竭癱瘓！': {
    title: '✖ Mana Depleted · Paralyzed!',
    subtitle: 'Unable to move or cast spells — defense barrier shattered!',
  },
  '★ 蒼白結界破碎！傾盆大雨傾瀉而下！': {
    title: '★ The Pale Barrier Shatters! Torrential Rain Pours Down!',
    subtitle: '"The barrier was broken……?!" — Floodwater surges across the gorge! Smash his shields & rock walls!',
  },
  '🔥 利希塔・焦躁狂攻！': {
    title: '🔥 Richter · Frantic Last Stand!',
    subtitle: 'Earth Shield reformed with X-cross canyon fissures & rising rock walls — shatter his line in the rain!',
  },
  '★ 大地防護罩粉碎・大招中斷！': {
    title: '★ Earth Shield Shattered · Channel Canceled!',
    subtitle: 'Barrier broken & Boss stunned for 1.8s — punish his exposed body!',
  },
  '✦ 土黃防護罩擊破！暴雨破防！': {
    title: '✦ Ochre Earth Shield Shattered in the Rain!',
    subtitle: 'No repeating shield refills in the downpour — pour everything into his HP now!',
  },
  '✦ 土黃防護罩擊破！本體暴露破防！': {
    title: '✦ Ochre Earth Shield Broken! Body Exposed!',
    subtitle: 'His shield will reform in seconds — pour everything into his HP now!',
  },
  '🌧 結界外的雨依舊劈啪作響……': {
    title: '🌧 Rain Still Drums Beyond the Dome……',
    subtitle: 'A fierce downpour hammers the sky outside, yet not a single drop reaches the dry stone gorge.',
  },
};

export function localizeBanner(
  stageId: string,
  title: string,
  subtitle: string,
  locale: Locale = currentLocale,
): { title: string; subtitle: string } {
  if (locale === 'zh-TW') {
    return { title, subtitle };
  }

  // 1. Exact static runtime boss/event banners
  const staticHit = EN_STATIC_BANNERS[title];
  if (staticHit) {
    return staticHit;
  }

  // 2. Stage wave banners (matched from STAGES[stageId].waves)
  const stage = STAGES[stageId];
  const enStage = EN_STAGES[stageId];
  if (stage && enStage) {
    const waveIdx = stage.waves.findIndex((w) => w.bannerTitle === title);
    if (waveIdx >= 0 && enStage.waves[waveIdx]) {
      return {
        title: enStage.waves[waveIdx].bannerTitle,
        subtitle: enStage.waves[waveIdx].bannerSubtitle,
      };
    }
  }

  // 3. Parameterized flood cycle banner
  if (title === '🌊 古老水閘開啟・水渠漲潮！') {
    const m = subtitle.match(/(\d+)/);
    const secs = m ? m[1] : '12';
    return {
      title: '🌊 Ancient Sluice Opens · Canal Surge!',
      subtitle: `Arena flooded for ${secs}s — Water empowered & all foes Wet!`,
    };
  }

  // 4. Parameterized boss spawn banner
  if (title.startsWith('⚠ BOSS 降臨 — ')) {
    const bossName = enStage?.bossName ?? stage?.boss?.name ?? 'Boss';
    const bossTitle = enStage?.bossTitle ?? stage?.boss?.title ?? '';
    const isFrostWyrm = stage?.boss?.type === 'boss_frost_wyrm';
    const isEarthMage = stage?.boss?.type === 'boss_earth_mage';
    const tip = isFrostWyrm
      ? 'Watch for wing dives & summoned waves — shatter both Frost Cores while it channels!'
      : isEarthMage
        ? 'Pure duel! Shatter his ochre Earth Shield to hurt him, and use rising walls as cover!'
        : 'Lure its charge into stone walls to break its guard and stun it!';
    return {
      title: `⚠ BOSS ARRIVES — ${bossName}!`,
      subtitle: bossTitle ? `${bossTitle} (${tip})` : tip,
    };
  }

  // 5. Parameterized boss defeat banner
  if (title.startsWith('★ 討伐成功 — ')) {
    const bossName = enStage?.bossName ?? stage?.boss?.name ?? 'Boss';
    const m = subtitle.match(/\+(\d+)\s*XP/);
    const xp = m ? m[1] : '0';
    return {
      title: `★ VICTORY — ${bossName} Defeated!`,
      subtitle: `Massive crystal burst (+${xp} XP · Bonus +1 SP / +1 AP) — absorbing!`,
    };
  }

  return { title, subtitle };
}

export function localizeHint(
  stageId: string,
  rawText: string,
  locale: Locale = currentLocale,
): string {
  if (locale === 'zh-TW') return rawText;
  const stage = STAGES[stageId];
  const enStage = EN_STAGES[stageId];
  if (stage?.tutorialHints && enStage) {
    const idx = stage.tutorialHints.findIndex((h) => h.text === rawText);
    if (idx >= 0 && enStage.tutorialHints[idx]) {
      return enStage.tutorialHints[idx];
    }
  }
  return rawText;
}

// ============================================================================
// ACCESSOR HELPERS FOR CONFIG DATA
// ============================================================================

export function getCharacterText(
  id: CharacterId,
  locale: Locale = currentLocale,
): LocalizedCharacter {
  if (locale === 'en') return EN_CHARACTERS[id];
  const c = CHARACTERS[id];
  return {
    name: c.name,
    secondaryName: c.enName,
    title: c.title,
    passiveName: c.passiveName,
    passiveDesc: c.passiveDesc,
  };
}

export function getSkillText(
  id: SkillId,
  locale: Locale = currentLocale,
): LocalizedSkill {
  if (locale === 'en') return EN_SKILLS[id];
  const s = SKILLS[id];
  return {
    name: s.name,
    subtitle: s.subtitle,
    description: s.description,
    levelSummaries: s.levels.map((l) => l.summary),
  };
}

export function getQuickPerkText(
  id: string,
  fallbackName: string,
  fallbackDesc: string,
  locale: Locale = currentLocale,
): LocalizedQuickPerk {
  if (locale === 'en' && EN_QUICK_PERKS[id]) {
    return EN_QUICK_PERKS[id];
  }
  const found = QUICK_PERK_POOL.find((q) => q.id === id);
  return {
    name: found?.name ?? fallbackName,
    desc: found?.desc ?? fallbackDesc,
  };
}

export function getStatText(
  id: StatId,
  locale: Locale = currentLocale,
): LocalizedStat {
  if (locale === 'en') return EN_STATS[id];
  const st = STATS[id];
  return {
    name: st.name,
    shortDesc: st.shortDesc,
    perRankLabel: st.perRankLabel,
  };
}

export function getStageName(stageId: string, locale: Locale = currentLocale): string {
  if (locale === 'en' && EN_STAGES[stageId]) return EN_STAGES[stageId].name;
  return STAGES[stageId]?.name ?? stageId;
}

export function getStageBossName(
  stageId: string,
  fallback: string | null | undefined,
  locale: Locale = currentLocale,
): string {
  if (locale === 'en') {
    if (EN_STAGES[stageId]?.bossName) return EN_STAGES[stageId].bossName!;
    if (fallback === '古代水道巨獸') return 'Ancient Aqueduct Behemoth';
    if (fallback === '霜鎧古龍') return 'Frost-Armored Wyrm';
    if (fallback === '利希塔' || fallback === '石谷大地魔導士') return 'Richter';
    return 'Boss Monster';
  }
  return fallback ?? STAGES[stageId]?.boss?.name ?? '頭目魔物';
}

export function getCutsceneText(
  scriptId: string,
  nodeId: string,
  locale: Locale = currentLocale,
): { title: string; speakerName: string; text: string } | null {
  const script = CUTSCENES[scriptId];
  const node = script?.nodes[nodeId];
  if (!script || !node) return null;
  if (locale === 'en') {
    const enScript = EN_CUTSCENES[scriptId];
    const enNode = enScript?.nodes[nodeId];
    if (enScript && enNode) {
      return {
        title: enScript.title,
        speakerName: enNode.speakerName,
        text: enNode.text,
      };
    }
  }
  return {
    title: script.title,
    speakerName: node.speakerName,
    text: node.text,
  };
}

// ============================================================================
// CANVAS FLOATING TEXT & UI CHROME STRINGS
// ============================================================================

export type CanvasTextKey =
  | 'freeze'
  | 'shatter'
  | 'core_shattered'
  | 'barrier_block'
  | 'supply_rush'
  | 'guard_break'
  | 'vent_frozen'
  | 'downed'
  | 'revive'
  | 'paralyzed';

export function getCanvasText(
  key: CanvasTextKey,
  amount?: number,
  locale: Locale = currentLocale,
): string {
  if (locale === 'en') {
    switch (key) {
      case 'freeze':
        return `FREEZE ${amount ?? 0}!`;
      case 'shatter':
        return `SHATTER ${amount ?? 0}!`;
      case 'core_shattered':
        return 'CORE SHATTERED!';
      case 'barrier_block':
        return 'BLOCKED!';
      case 'supply_rush':
        return 'SUPPLY! MANA SURGE!';
      case 'guard_break':
        return 'GUARD BREAK!';
      case 'vent_frozen':
        return 'FROZEN';
      case 'downed':
        return 'DOWNED!';
      case 'revive':
        return `REVIVE ${amount ?? 0}%`;
      case 'paralyzed':
        return 'PARALYZED!';
    }
  }
  switch (key) {
    case 'freeze':
      return `凍結 ${amount ?? 0}!`;
    case 'shatter':
      return `碎冰 ${amount ?? 0}!`;
    case 'core_shattered':
      return '冰核擊碎!';
    case 'barrier_block':
      return '結界格擋!';
    case 'supply_rush':
      return '補給箱! 魔力湧動!';
    case 'guard_break':
      return '破防碎甲!';
    case 'vent_frozen':
      return '凍封';
    case 'downed':
      return '倒地!';
    case 'revive':
      return `救援 ${amount ?? 0}%`;
    case 'paralyzed':
      return '力竭癱瘓!';
  }
}

export interface UiStrings {
  // Title Screen & How-to-Play Guide
  titleEditionTag: string;
  titlePracticeTag: string;
  titleLogoMain: string;
  titleLogoSub: string;
  titleTagline: string;
  titlePillSynergy: string;
  titlePillStory: string;
  titlePillCoop: string;
  titleStartSoloBtn: string;
  titleCoopBtn: string;
  titleGuideBtn: string;
  titleMusicPrompt: string;
  titleMusicPlaying: string;
  titleMusicMuted: string;
  titleFooterHint: string;
  lobbyBackTitleBtn: string;
  lobbyGuideBtn: string;
  guideModalTitle: string;
  guideModalSub: string;
  guideControlsTitle: string;
  guideControlsBodyHtml: string;
  guideSynergyTitle: string;
  guideSynergyKanneHtml: string;
  guideSynergyLawineHtml: string;
  guideCoopTitle: string;
  guideCoopBodyHtml: string;
  guideBossTitle: string;
  guideBossBodyHtml: string;
  guideCloseBtn: string;
  guideEnterLobbyBtn: string;

  // Lobby
  lobbyKicker: string;
  lobbyTitle: string;
  lobbySubtitle: string;
  baseSpeedLabel: string;
  startingSpellLabel: string;
  passivePrefix: string;
  storyToggleOn: string;
  storyToggleOff: string;
  storyToggleDesc: string;
  startSoloBtn: string;
  coopBtn: string;
  lobbyFooterHtml: string;
  practiceStageLabel: string;
  practiceStageHint: string;
  practiceStageOption: (num: number, stageName: string, level: number, sp: number, ap: number) => string;
  practiceRoomNotice: (num: number, stageName: string, level: number, sp: number, ap: number) => string;

  // Co-op modal & 2P room
  coopModalTitle: string;
  coopModalLeadHtml: string;
  coopSoloTitle: string;
  coopSoloDesc: string;
  coopOnlineTitle: string;
  coopOnlineDesc: string;
  coopServerUrlLabel: string;
  coopServerUrlPlaceholder: string;
  coopPlayerNameLabel: string;
  coopPlayerNamePlaceholder: string;
  coopPasscodeLabel: string;
  coopPasscodePlaceholder: string;
  coopRoomCodeLabel: string;
  coopRoomCodePlaceholder: string;
  coopCreateBtn: string;
  coopJoinBtn: string;
  coopConnectingBtn: string;
  coopModalNote: string;
  coopRoomBannerTitle: string;
  coopRoomCodePrefix: string;
  coopCopyCodeBtn: string;
  coopCopyInviteBtn: string;
  coopCopiedBtn: string;
  coopLeaveRoomBtn: string;
  coopYouTag: string;
  coopPartnerTag: string;
  coopSlotOpen: string;
  coopSwapHint: string;
  coopReadyBtn: string;
  coopCancelReadyBtn: string;
  coopWaitingPartnerBtn: string;
  coopReadyStatus: (ready: number, total: number) => string;
  coopPartnerReady: string;
  coopPartnerPreparing: string;
  coopPrepWaiting: string;
  coopPrepCancelReady: string;
  coopHudDowned: string;
  coopHudReviving: (pct: number) => string;
  coopDisconnectedNotice: string;
  coopErrorByCode: (code: string, retryAfterSec?: number) => string;
  returnLobbyBtn: string;

  // Cutscene
  skipCutsceneBtn: string;
  continueCutsceneBtn: string;

  // Prep Room
  prepTitle: string;
  prepBountyPill: (xp: number) => string;
  prepSub: (charName: string, level: number, hp: number, maxHp: number, nextStageName: string) => string;
  prepJourneyEnd: string;
  prepSpWallet: string;
  prepApWallet: string;
  prepSkillsHeader: (count: number, max: number) => string;
  prepStatsHeader: string;
  prepLearnableTag: string;
  prepSlotsFullBtn: string;
  prepLearnBtn: string;
  prepNeedLvBtn: (minLv: number, spCost: number) => string;
  prepUpgradeBtn: (spCost: number) => string;
  prepCurrentLabel: string;
  prepNextLabel: string;
  prepUnspentNotice: (sp: number, ap: number) => string;
  prepReadyNotice: string;
  prepDepartBtn: (nextStageName: string | null) => string;

  // Battle HUD
  hudRushBadge: string;
  hudKillsLabel: string;
  hudWaterActive: (pct: number) => string;
  hudWaterCarry: (secs: number, pct: number) => string;
  hudTorrentialKanne: string;
  hudTorrentialLawine: string;
  hudVanguardCaption: string;
  hudBossVictory: string;
  hudBossDuel: string;
  hudSweepTimer: string;
  hudFloodBadge: (secs: number) => string;
  hudRainstormBadge: string;
  hudBossShieldLabel: (cur: number, max: number) => string;
  hudBossShieldBroken: string;
  hudEliteTitle: (isSchoolStage: boolean) => string;
  hudBossChannelOne: (secs: string) => string;
  hudBossChannelMulti: (secs: string, cores: number) => string;
  hudBossEarthBastion: (secs: string) => string;
  hudBossPhase3Wyrm: string;
  hudBossPhase3Earth: string;
  hudBossPhase3Behemoth: string;
  hudBossPhase2Wyrm: string;
  hudBossPhase2Earth: string;
  hudBossPhase2Behemoth: string;
  hudBossPhase1: string;
  hudBossManaTimer: (mmss: string) => string;
  hudBossManaDrain: (pct: number, mmss: string) => string;
  hudBossManaDepleted: string;
  hudHintsOn: string;
  hudHintsOff: string;
  hudLobbyBtn: string;
  hudQuickPerkHeader: string;

  // Audio widget
  audioTitle: string;
  audioMuteBtn: string;
  audioUnmuteBtn: string;
  audioBgmLabel: string;
  audioSfxLabel: string;

  // End Screen & Grand Finale
  endVictoryTitle: string;
  endDefeatTitle: string;
  endFinaleKicker: string;
  endSoloBadge: string;
  endCoopBadge: string;
  endViewSceneBtn: string;
  endShowSummaryBtn: string;
  endJourneySteps: readonly [string, string, string, string];
  endQuoteKanne: string;
  endQuoteLawine: string;
  endQuoteCoop: (p1Name: string, p2Name: string) => string;
  endCreditsLine: string;
  endVictorySub: (charName: string) => string;
  endDefeatEarthSub: (stageName: string, secs: number) => string;
  endDefeatFrostSub: (stageName: string, secs: number) => string;
  endDefeatBossSub: (stageName: string, secs: number) => string;
  endDefeatNormalSub: (stageName: string, secs: number) => string;
  endStatChar: string;
  endStatLevel: string;
  endStatKills: string;
  endStatDamage: string;
  endRestartBtn: string;
  endLobbyBtn: string;
}

const UI_ZH: UiStrings = {
  titleEditionTag: '✦ 十關劇情魔導倖存者 · SOLO & 2P CO-OP',
  titlePracticeTag: '🎯 練習跳關模式已啟用',
  titleLogoMain: '康涅 × 拉比涅',
  titleLogoSub: '魔導試煉',
  titleTagline: '從魔法學校的午後庭院出發，與同窗並肩走過北境荒原與歐伊薩斯特的暴雨石谷。',
  titlePillSynergy: '💧 水冰聯動',
  titlePillStory: '📖 十關完整劇情',
  titlePillCoop: '👥 單人／雙人連線',
  titleStartSoloBtn: '▶ 開始單人冒險',
  titleCoopBtn: '👥 雙人連線合作',
  titleGuideBtn: '📖 玩法與水冰聯動指南',
  titleMusicPrompt: '♪ 點擊任意處開啟配樂',
  titleMusicPlaying: '♪ 配樂播放中',
  titleMusicMuted: '🔇 靜音中（點此開啟）',
  titleFooterHint: 'WASD / 方向鍵走位 · 自動鎖敵詠唱 · 支援繁體中文與 English',
  lobbyBackTitleBtn: '⌂ 首頁',
  lobbyGuideBtn: '📖 玩法',
  guideModalTitle: '📖 玩法與水冰聯動指南',
  guideModalSub: '快速掌握操作節奏、水源操水 × 凍結碎冰連攜與頭目破防要訣',
  guideControlsTitle: '⌨ 基礎操作與成長',
  guideControlsBodyHtml:
    '<ul><li><strong>WASD / 方向鍵</strong> 靈活走位閃避，已學術式會<strong>自動鎖敵詠唱</strong>。</li><li>戰鬥升級時按 <strong>1 / 2 / 3</strong> 不暫停秒選本關戰術強化。</li><li>過關進入<strong>整備室</strong>，自由消耗 <strong>SP</strong> 學習／強化術式，並以 <strong>AP</strong> 提升生命、魔導、冷卻與移速。</li></ul>',
  guideSynergyTitle: '💧 康涅 × ❄ 拉比涅 水冰聯動',
  guideSynergyKanneHtml:
    '<strong>康涅（操水）</strong>：無法憑空造水；踏入天然水池／噴泉即可汲取「<strong>水勢</strong>」（離水維持 5 秒），大幅提升水傷、攻速、範圍並賦予實物質量破甲，命中魔物會附加「<strong>潮濕</strong>」。',
  guideSynergyLawineHtml:
    '<strong>拉比涅（結冰）</strong>：全魔法傷害天生 +10%；冰系命中「<strong>潮濕</strong>」或水邊魔物會立刻<strong>凍結並觸發碎冰暴擊</strong>（魔物 +45%／頭目 +32%）。',
  guideCoopTitle: '👥 雙人連線協作',
  guideCoopBodyHtml:
    '<ul><li>雙人固定為 <strong>1 康涅 ＋ 1 拉比涅</strong>，水與冰的潮濕凍結效果跨玩家完全聯動！</li><li>隊友倒地時只要<strong>靠近光環</strong>即可讀條救援復活；共享升級經驗與關卡進度。</li></ul>',
  guideBossTitle: '⚠ 頭目破防與魔力枯竭',
  guideBossBodyHtml:
    '<ul><li>留意頭目特殊機制（引導撞牆、擊碎蓄力冰核、打破大地護盾）可打斷大招並製造高額破防窗口。</li><li>頭目登場超過 <strong>3 / 4 / 5 分鐘</strong>將階段性觸發<strong>魔力枯竭</strong>（移速減緩、冷卻延長、承傷提高，5 分鐘力竭癱瘓），請抓準破綻果斷進攻！</li></ul>',
  guideCloseBtn: '關閉',
  guideEnterLobbyBtn: '▶ 立即進入選角大廳',

  lobbyKicker: 'KANNE × LAWINE — 復古像素魔導倖存者',
  lobbyTitle: '康涅 × 拉比涅：魔導試煉',
  lobbySubtitle: '從魔法學校的午後庭院出發，與同窗並肩走過北境荒原與古老遺跡',
  baseSpeedLabel: '移速',
  startingSpellLabel: '起始術式：',
  passivePrefix: '天生特性・',
  storyToggleOn: '幕間劇情：開啟',
  storyToggleOff: '幕間劇情：略過',
  storyToggleDesc: '播放關卡間的角色對話演出，也可隨時按略過',
  startSoloBtn: '▶ 開始單人冒險',
  coopBtn: '👥 雙人連線合作',
  lobbyFooterHtml:
    '操作：<strong>WASD / 方向鍵</strong> 移動・自動詠唱・升級按 <strong>1 / 2 / 3</strong> 挑選強化・過關後於整備室配置術式與能力',
  practiceStageLabel: '🎯 練習跳關・起始關卡',
  practiceStageHint: '選第 2～10 關開戰會先進入整備室自由配點（單／雙人同步生效）',
  practiceStageOption: (num, stageName, level, sp, ap) =>
    num === 1
      ? `第 1 關・${stageName}（預設起點）`
      : `第 ${num} 關・${stageName}（LV ${level}｜${sp} SP / ${ap} AP）`,
  practiceRoomNotice: (num, stageName, level, sp, ap) =>
    `🎯 本房已設定跳關起始：第 ${num} 關・${stageName}（LV ${level}｜${sp} SP / ${ap} AP，開戰先入整備室自由配點）`,

  coopModalTitle: '👥 雙人連線合作',
  coopModalLeadHtml:
    '與夥伴分別扮演<strong>康涅</strong>與<strong>拉比涅</strong>並肩作戰，觸發「操水潮濕 × 冰箭凍結碎冰」跨角連攜、共享經驗與倒地救援。',
  coopSoloTitle: '單人冒險（離線免費）',
  coopSoloDesc: '不需伺服器，隨時於本機暢玩完整試煉章節。',
  coopOnlineTitle: '雙人認證房間',
  coopOnlineDesc: '雙方皆須輸入通行碼驗證登入，再以 6 碼房號組隊。',
  coopServerUrlLabel: '雙人伺服器位址',
  coopServerUrlPlaceholder: '例：http://127.0.0.1:5189 或 https://your-server.run.app',
  coopPlayerNameLabel: '玩家暱稱',
  coopPlayerNamePlaceholder: '例：康涅玩家',
  coopPasscodeLabel: '邀請通行碼（雙方皆需驗證）',
  coopPasscodePlaceholder: '輸入伺服器通行碼',
  coopRoomCodeLabel: '6 碼房號（加入隊伍用）',
  coopRoomCodePlaceholder: '例：K7M2P9',
  coopCreateBtn: '✦ 建立雙人房間',
  coopJoinBtn: '→ 輸入房號加入',
  coopConnectingBtn: '連線驗證中…',
  coopModalNote: '提示：透過帶 ?coop=伺服器位址 的專屬連結分享給夥伴，即可自動帶入位址，不需把伺服器暴露在公開頁面。',
  coopRoomBannerTitle: '雙人連線房間',
  coopRoomCodePrefix: '房號',
  coopCopyCodeBtn: '複製房號',
  coopCopyInviteBtn: '複製邀請連結',
  coopCopiedBtn: '已複製 ✓',
  coopLeaveRoomBtn: '離開房間（切回單人）',
  coopYouTag: '你',
  coopPartnerTag: '夥伴',
  coopSlotOpen: '等待夥伴加入…',
  coopSwapHint: '點擊另一張角色卡可與夥伴互換（強制 1 康涅 ＋ 1 拉比涅）',
  coopReadyBtn: '✓ 準備完成',
  coopCancelReadyBtn: '已準備 ✓（點此取消）',
  coopWaitingPartnerBtn: '等待夥伴加入房間 (1/2)',
  coopReadyStatus: (ready, total) => `準備狀態：${ready}/${total}`,
  coopPartnerReady: '夥伴已準備 ✓',
  coopPartnerPreparing: '夥伴整備中…',
  coopPrepWaiting: '已準備 ✓・等待夥伴完成整備…',
  coopPrepCancelReady: '取消準備',
  coopHudDowned: '⚠ 倒地！靠近讀條救援',
  coopHudReviving: (pct) => `✦ 救援中 ${pct}%`,
  coopDisconnectedNotice: '雙人連線已中斷，已自動切回本機單人模式。',
  coopErrorByCode: (code, retryAfterSec) => {
    switch (code) {
      case 'MISSING_SERVER_URL':
        return '請先輸入雙人伺服器位址。';
      case 'MISSING_PASSCODE':
        return '請輸入邀請通行碼。';
      case 'INVALID_PASSCODE':
        return '邀請通行碼無效或已過期。';
      case 'RATE_LIMITED':
        return `錯誤次數過多，請於 ${retryAfterSec ?? 60} 秒後再試。`;
      case 'ORIGIN_FORBIDDEN':
        return '此來源網域未獲伺服器允許連線。';
      case 'INVALID_ROOM_CODE':
        return '請輸入有效的 6 碼房間代號。';
      case 'ROOM_NOT_FOUND':
        return '找不到此房間代號，請確認房號是否正確。';
      case 'ROOM_FULL':
        return '此房間已滿（上限 2 人）。';
      case 'ROOM_IN_PROGRESS':
        return '該房間正在戰鬥中，請等房內玩家返回大廳後再加入。';
      case 'SERVER_FULL':
        return '伺服器已達同時房間上限，請稍候或先遊玩單人模式。';
      case 'TIMEOUT':
        return '連線逾時，請確認伺服器已啟動。';
      default:
        return '無法連線至雙人伺服器，請確認位址與網路狀態。';
    }
  },
  returnLobbyBtn: '返回大廳',

  skipCutsceneBtn: '略過劇情 ⏭',
  continueCutsceneBtn: '繼續（Space） ▶',

  prepTitle: '魔導整備室',
  prepBountyPill: (xp) => `🏆 討伐獎勵 +${xp} XP 已吸收`,
  prepSub: (charName, level, hp, maxHp, nextStageName) =>
    `${charName}（LV ${level}・HP ${hp}/${maxHp}）｜下一站：<strong>${nextStageName}</strong>`,
  prepJourneyEnd: '旅程結算',
  prepSpWallet: '技能點 SP',
  prepApWallet: '屬性點 AP',
  prepSkillsHeader: (count, max) => `已裝備術式（${count}/${max}）＆ 學習新術式`,
  prepStatsHeader: '基礎數值強化（消耗 AP）',
  prepLearnableTag: '可學習',
  prepSlotsFullBtn: '欄位已滿',
  prepLearnBtn: '學習 (1 SP)',
  prepNeedLvBtn: (minLv, spCost) => `需 LV ${minLv} (${spCost} SP)`,
  prepUpgradeBtn: (spCost) => `升級 (${spCost} SP)`,
  prepCurrentLabel: '目前：',
  prepNextLabel: ' → 下一級：',
  prepUnspentNotice: (sp, ap) =>
    `還有未分配點數（SP ${sp} / AP ${ap}），配完再出發更強喔！`,
  prepReadyNotice: '全部點數配置完成！準備好就能出發下一關。',
  prepDepartBtn: (nextStageName) =>
    `✓ 整備完成・前往${nextStageName ? `「${nextStageName}」` : '結算'}`,

  hudRushBadge: '⚡ 魔力湧動',
  hudKillsLabel: '擊倒',
  hudWaterActive: (pct) => `💧 水源注魔 +${pct}%`,
  hudWaterCarry: (secs, pct) => `💧 水勢 ${secs}s (+${pct}%)`,
  hudTorrentialKanne: '🌧 暴雨解放・激流全開',
  hudTorrentialLawine: '❄ 冰雨解放・凍裂破盾',
  hudVanguardCaption: '前哨',
  hudBossVictory: '★ 討伐成功！',
  hudBossDuel: '⚠ BOSS 決戰',
  hudSweepTimer: '★ 回收結晶…',
  hudFloodBadge: (secs) => `🌊 水閘漲潮・全圖滿水 ${secs}s`,
  hudRainstormBadge: '🌧 蒼穹暴雨・魔力解放（全谷淹水・破盾特攻！）',
  hudBossShieldLabel: (cur, max) => `🛡 大地防護罩 ${cur} / ${max}`,
  hudBossShieldBroken: '✦ 護盾擊破！本體暴露（即將重聚）',
  hudEliteTitle: (isSchoolStage) => (isSchoolStage ? '⚠ 演習菁英魔偶' : '⚠ 菁英魔物'),
  hudBossChannelOne: (secs) => `✦ 詠唱 ${secs}s・剩 1 核（護盾龜裂！）`,
  hudBossChannelMulti: (secs, cores) => `❄ 詠唱 ${secs}s・剩 ${cores} 核！`,
  hudBossEarthBastion: (secs) => `🪨 岩盾震波 ${secs}s（結束後破防！）`,
  hudBossPhase3Wyrm: '🔥 第 3 階段・極寒暴走！',
  hudBossPhase3Earth: '🔥 第 3 階段・背水一戰！',
  hudBossPhase3Behemoth: '🔥 第 3 階段・最終過載',
  hudBossPhase2Wyrm: '⚡ 第 2 階段・霜鎧護盾',
  hudBossPhase2Earth: '🌧 第 2 階段・暴雨逆轉！',
  hudBossPhase2Behemoth: '⚡ 第 2 階段・水壓護膜',
  hudBossPhase1: '第 1 階段',
  hudBossManaTimer: (mmss) => `⏳ ${mmss}`,
  hudBossManaDrain: (pct, mmss) => `⚡ 枯竭 ${pct}% · ${mmss}`,
  hudBossManaDepleted: '✖ 魔力耗盡・癱瘓',
  hudHintsOn: '提示:開',
  hudHintsOff: '提示:關',
  hudLobbyBtn: '返回大廳',
  hudQuickPerkHeader: '★ 升級！已獲得 +1 SP / +1 AP — 不暫停秒選本關戰術增益（按 1 / 2 / 3）',

  audioTitle: '音效設定',
  audioMuteBtn: '🔇 靜音',
  audioUnmuteBtn: '🔊 開啟聲音',
  audioBgmLabel: '配樂 BGM',
  audioSfxLabel: '音效 SFX',

  endVictoryTitle: '一級魔法使・第一次測驗合格！',
  endDefeatTitle: '魔力耗盡・試煉中止',
  endFinaleKicker: 'ALL 10 TRIALS COMPLETE · 歐伊薩斯特雨過天晴',
  endSoloBadge: '單人通關',
  endCoopBadge: '最佳搭檔通關',
  endViewSceneBtn: '👁 欣賞結局畫面',
  endShowSummaryBtn: '↩ 返回結算',
  endJourneySteps: ['魔法學校庭院', '古代地下水道', '蒼藍冰原遺跡', '歐伊薩斯特石谷'],
  endQuoteKanne:
    '「……以前連庭院演習都會躲在花壇後面，沒想到有一天真的能跟拉比涅一起，把傾盆大雨變成屬於我們的魔法。」—— 康涅',
  endQuoteLawine:
    '「……真是的，五分鐘前還在發抖，一下雨就得意忘形。不過算了——這場暴雨裡的激流，勉強夠格當我的搭檔吧。」—— 拉比涅',
  endQuoteCoop: (p1Name, p2Name) =>
    `「魔法是想像的世界——從庭院噴泉到歐伊薩斯特的暴雨石谷，${p1Name} 與 ${p2Name} 並肩跨過了曾經以為不可能的距離。」`,
  endCreditsLine: '《康涅 × 拉比涅：魔導試煉》十關主線全破 · 感謝遊玩',
  endVictorySub: (charName) =>
    `${charName}在蒼白結界破碎後的傾盆暴雨中擊敗了大地魔導士利希塔，與搶回隕鐵鳥的芙莉蓮會合、順利通過一級魔法使第一次測驗！從魔法學校的午後庭院出發，這段並肩走來的旅途終於迎來雨過天晴的耀眼時刻。`,
  endDefeatEarthSub: (stageName, secs) =>
    `在「${stageName}」堅持了 ${secs} 秒。利希塔的土黃色防護罩會擋下所有傷害，必須擊破才能傷及本體；善用他掀起的岩壁擋掉飛岩並堅持撐下去！`,
  endDefeatFrostSub: (stageName, secs) =>
    `在「${stageName}」堅持了 ${secs} 秒。對戰霜鎧古龍時善用冰柱遮蔽吐息，古龍蓄力時優先擊碎場上的「魔力冰核」即可削弱或中斷極寒大招。`,
  endDefeatBossSub: (stageName, secs) =>
    `在「${stageName}」堅持了 ${secs} 秒。引誘古代水道巨獸衝撞石牆可擊碎水壓護膜，製造寶貴的破防反擊空檔。`,
  endDefeatNormalSub: (stageName, secs) =>
    `在「${stageName}」堅持了 ${secs} 秒，善用地形掩體與走位拉扯再挑戰一次吧！`,
  endStatChar: '角色',
  endStatLevel: '最終等級',
  endStatKills: '擊倒魔物',
  endStatDamage: '累積傷害',
  endRestartBtn: '↻ 再挑戰一次',
  endLobbyBtn: '返回選角大廳',
};

const UI_EN: UiStrings = {
  titleEditionTag: '✦ 10-STAGE ARCANE SURVIVORS · SOLO & 2P CO-OP',
  titlePracticeTag: '🎯 Practice Stage-Jump Active',
  titleLogoMain: 'KANNE × LAWINE',
  titleLogoSub: 'ARCANE TRIALS',
  titleTagline:
    'From the sunlit academy courtyard to the rain-swept gorge of Äußerst — master water and ice side by side.',
  titlePillSynergy: '💧 Water × Ice Combo',
  titlePillStory: '📖 10-Stage Story Campaign',
  titlePillCoop: '👥 Solo & 2P Online Co-op',
  titleStartSoloBtn: '▶ Start Solo Trial',
  titleCoopBtn: '👥 2P Online Co-op',
  titleGuideBtn: '📖 How to Play & Water-Ice Guide',
  titleMusicPrompt: '♪ Click anywhere for music',
  titleMusicPlaying: '♪ Music Playing',
  titleMusicMuted: '🔇 Muted (Click to unmute)',
  titleFooterHint: 'WASD / Arrows to Move · Auto-Cast Spells · Bilingual zh-TW & English',
  lobbyBackTitleBtn: '⌂ Title',
  lobbyGuideBtn: '📖 Guide',
  guideModalTitle: '📖 How to Play & Water-Ice Synergy',
  guideModalSub: 'Master movement, Water × Ice shatter combos, 2P revives, and boss counterplay',
  guideControlsTitle: '⌨ Controls & Progression',
  guideControlsBodyHtml:
    '<ul><li>Move and kite with <strong>WASD / Arrow Keys</strong> — learned spells <strong>auto-aim & auto-cast</strong>.</li><li>Press <strong>1 / 2 / 3</strong> on level-up to pick live stage perks without pausing.</li><li>Between stages, spend <strong>SP</strong> to learn/upgrade spells and <strong>AP</strong> to boost Vitality, Arcane Power, Haste, and Speed in the <strong>Prep Room</strong>.</li></ul>',
  guideSynergyTitle: '💧 Kanne × ❄ Lawine Elemental Synergy',
  guideSynergyKanneHtml:
    '<strong>Kanne (Hydro)</strong>: Cannot conjure water from thin air — step into pools or fountains to gain <strong>Water Surge</strong> (lingers 5s on land), boosting damage, cast rate, AoE, and armor pierce while applying <strong>Wet</strong>.',
  guideSynergyLawineHtml:
    '<strong>Lawine (Cryo)</strong>: Innate +10% spell power. Ice hits against <strong>Wet</strong> or waterside foes trigger instant <strong>Freeze & Shatter Crits</strong> (+45% vs mobs / +32% vs bosses).',
  guideCoopTitle: '👥 2-Player Online Co-op',
  guideCoopBodyHtml:
    '<ul><li>Strictly paired as <strong>1 Kanne + 1 Lawine</strong> — Wet and Freeze/Shatter combos link seamlessly across both players!</li><li>When a partner falls, stand inside their <strong>revive ring</strong> to bring them back; XP and stage progress are shared.</li></ul>',
  guideBossTitle: '⚠ Boss Breaks & Mana Exhaustion',
  guideBossBodyHtml:
    '<ul><li>Exploit each boss mechanic (bait wall-slams, shatter channeling frost cores, crack earth shields) to stun and deal massive bonus damage.</li><li>Boss duels lasting past <strong>3 / 4 / 5 minutes</strong> escalate <strong>Mana Exhaustion</strong> (slower speed, longer cooldowns, higher damage taken, paralysis at 5:00) — press every opening!</li></ul>',
  guideCloseBtn: 'Close',
  guideEnterLobbyBtn: '▶ Enter Character Select',

  lobbyKicker: 'KANNE × LAWINE — RETRO PIXEL ARCANE SURVIVORS',
  lobbyTitle: 'Kanne × Lawine: Arcane Trials',
  lobbySubtitle:
    'From the afternoon courtyard of magic school to the northern badlands and ancient ruins',
  baseSpeedLabel: 'SPD',
  startingSpellLabel: 'Starting Spell: ',
  passivePrefix: 'Innate Trait · ',
  storyToggleOn: 'Interludes: ON',
  storyToggleOff: 'Interludes: SKIP',
  storyToggleDesc: 'Play character dialogues between stages (skippable anytime)',
  startSoloBtn: '▶ Start Solo Trial',
  coopBtn: '👥 2P Online Co-op',
  lobbyFooterHtml:
    'Controls: <strong>WASD / Arrows</strong> to Move · Auto-Cast · Press <strong>1 / 2 / 3</strong> on Level-Up · Upgrade Spells & Stats in Prep Room',
  practiceStageLabel: '🎯 Practice Jump · Starting Stage',
  practiceStageHint: 'Stages 2–10 open in Prep Room with level/SP/AP for manual builds (Solo & 2P)',
  practiceStageOption: (num, stageName, level, sp, ap) =>
    num === 1
      ? `Stage 1 · ${stageName} (Default Start)`
      : `Stage ${num} · ${stageName} (LV ${level} | ${sp} SP / ${ap} AP)`,
  practiceRoomNotice: (num, stageName, level, sp, ap) =>
    `🎯 Practice Start Set: Stage ${num} · ${stageName} (LV ${level} | ${sp} SP / ${ap} AP — Prep Room opens first)`,

  coopModalTitle: '👥 2-Player Online Co-op',
  coopModalLeadHtml:
    'Team up as <strong>Kanne</strong> and <strong>Lawine</strong> side by side, triggering "Water Wet × Ice Freeze & Shatter" elemental combos, shared XP, and proximity revives.',
  coopSoloTitle: 'Solo Adventure (Free Offline)',
  coopSoloDesc: 'Runs locally with zero server needed anytime.',
  coopOnlineTitle: 'Authenticated 2P Room',
  coopOnlineDesc: 'Both players sign in with an invite passcode, then pair via a 6-char room code.',
  coopServerUrlLabel: 'Co-op Server URL',
  coopServerUrlPlaceholder: 'e.g. http://127.0.0.1:5189 or https://your-server.run.app',
  coopPlayerNameLabel: 'Player Name',
  coopPlayerNamePlaceholder: 'e.g. KanneMain',
  coopPasscodeLabel: 'Invite Passcode (Required for both players)',
  coopPasscodePlaceholder: 'Enter server invite passcode',
  coopRoomCodeLabel: '6-Char Room Code (To join a room)',
  coopRoomCodePlaceholder: 'e.g. K7M2P9',
  coopCreateBtn: '✦ Create 2P Room',
  coopJoinBtn: '→ Join Room',
  coopConnectingBtn: 'Authenticating…',
  coopModalNote: 'Tip: Share a private ?coop=SERVER_URL link with your friend so the server address never has to be exposed on public pages.',
  coopRoomBannerTitle: '2P ONLINE ROOM',
  coopRoomCodePrefix: 'ROOM',
  coopCopyCodeBtn: 'Copy Code',
  coopCopyInviteBtn: 'Copy Invite Link',
  coopCopiedBtn: 'Copied ✓',
  coopLeaveRoomBtn: 'Leave Room (Back to Solo)',
  coopYouTag: 'YOU',
  coopPartnerTag: 'PARTNER',
  coopSlotOpen: 'Waiting for partner…',
  coopSwapHint: 'Click the other card to swap characters (strictly 1 Kanne + 1 Lawine)',
  coopReadyBtn: '✓ Ready Up',
  coopCancelReadyBtn: 'Ready ✓ (Click to Cancel)',
  coopWaitingPartnerBtn: 'Waiting for Partner (1/2)',
  coopReadyStatus: (ready, total) => `Ready: ${ready}/${total}`,
  coopPartnerReady: 'Partner Ready ✓',
  coopPartnerPreparing: 'Partner Preparing…',
  coopPrepWaiting: 'Ready ✓ · Waiting for partner…',
  coopPrepCancelReady: 'Cancel Ready',
  coopHudDowned: '⚠ DOWNED! Stand close to revive',
  coopHudReviving: (pct) => `✦ Reviving ${pct}%`,
  coopDisconnectedNotice: 'Co-op connection closed — switched back to offline Solo mode.',
  coopErrorByCode: (code, retryAfterSec) => {
    switch (code) {
      case 'MISSING_SERVER_URL':
        return 'Please enter a co-op server URL.';
      case 'MISSING_PASSCODE':
        return 'Please enter the invite passcode.';
      case 'INVALID_PASSCODE':
        return 'Invalid or expired invite passcode.';
      case 'RATE_LIMITED':
        return `Too many failed attempts. Retry in ${retryAfterSec ?? 60}s.`;
      case 'ORIGIN_FORBIDDEN':
        return 'This origin is not allowed by the co-op server.';
      case 'INVALID_ROOM_CODE':
        return 'Please enter a valid 6-character room code.';
      case 'ROOM_NOT_FOUND':
        return 'Room code not found. Double-check the code.';
      case 'ROOM_FULL':
        return 'This room is already full (2/2).';
      case 'ROOM_IN_PROGRESS':
        return 'This room is currently in a run. Wait until they return to lobby.';
      case 'SERVER_FULL':
        return 'Server reached its active room limit. Try again later or play Solo.';
      case 'TIMEOUT':
        return 'Connection timed out. Check that the server is running.';
      default:
        return 'Could not connect to the co-op server. Check the URL and network.';
    }
  },
  returnLobbyBtn: 'Back to Lobby',

  skipCutsceneBtn: 'Skip ⏭',
  continueCutsceneBtn: 'Continue (Space) ▶',

  prepTitle: 'Arcane Prep Room',
  prepBountyPill: (xp) => `🏆 Boss Bounty +${xp} XP Absorbed`,
  prepSub: (charName, level, hp, maxHp, nextStageName) =>
    `${charName} (LV ${level} · HP ${hp}/${maxHp}) | Next: <strong>${nextStageName}</strong>`,
  prepJourneyEnd: 'Journey Finale',
  prepSpWallet: 'Skill SP',
  prepApWallet: 'Stat AP',
  prepSkillsHeader: (count, max) => `Equipped Spells (${count}/${max}) & Learn New`,
  prepStatsHeader: 'Base Attributes (Costs AP)',
  prepLearnableTag: 'Learnable',
  prepSlotsFullBtn: 'Slots Full',
  prepLearnBtn: 'Learn (1 SP)',
  prepNeedLvBtn: (minLv, spCost) => `Req LV ${minLv} (${spCost} SP)`,
  prepUpgradeBtn: (spCost) => `Upgrade (${spCost} SP)`,
  prepCurrentLabel: 'Current: ',
  prepNextLabel: ' → Next: ',
  prepUnspentNotice: (sp, ap) =>
    `Unspent points remaining (SP ${sp} / AP ${ap}) — power up before departing!`,
  prepReadyNotice: 'All points allocated! Ready to depart for the next stage.',
  prepDepartBtn: (nextStageName) =>
    `✓ Ready · Head to ${nextStageName ? `"${nextStageName}"` : 'Finale'}`,

  hudRushBadge: '⚡ Mana Surge',
  hudKillsLabel: 'Kills',
  hudWaterActive: (pct) => `💧 Water Surge +${pct}%`,
  hudWaterCarry: (secs, pct) => `💧 Flow ${secs}s (+${pct}%)`,
  hudTorrentialKanne: '🌧 Torrential Deluge',
  hudTorrentialLawine: '❄ Glacial Downpour',
  hudVanguardCaption: 'Vanguard',
  hudBossVictory: '★ VICTORY!',
  hudBossDuel: '⚠ BOSS DUEL',
  hudSweepTimer: '★ Collecting…',
  hudFloodBadge: (secs) => `🌊 Sluice Surge · Flooded ${secs}s`,
  hudRainstormBadge: '🌧 Torrential Overdrive · Flooded Arena & Shield-Break Surge!',
  hudBossShieldLabel: (cur, max) => `🛡 Earth Shield ${cur} / ${max}`,
  hudBossShieldBroken: '✦ Shield Shattered! Exposed (Reforming soon)',
  hudEliteTitle: (isSchoolStage) => (isSchoolStage ? '⚠ Practice Elite Golem' : '⚠ Elite Monster'),
  hudBossChannelOne: (secs) => `✦ Channel ${secs}s · 1 Core Left (Cracked!)`,
  hudBossChannelMulti: (secs, cores) => `❄ Channel ${secs}s · ${cores} Cores Left!`,
  hudBossEarthBastion: (secs) => `🪨 Earth Bastion ${secs}s (Punish After!)`,
  hudBossPhase3Wyrm: '🔥 Phase 3 · Glacial Berserk!',
  hudBossPhase3Earth: '🔥 Phase 3 · Desperate Last Stand!',
  hudBossPhase3Behemoth: '🔥 Phase 3 · Final Overdrive',
  hudBossPhase2Wyrm: '⚡ Phase 2 · Frost Shield',
  hudBossPhase2Earth: '🌧 Phase 2 · Rainstorm Reversal!',
  hudBossPhase2Behemoth: '⚡ Phase 2 · Hydro Armor',
  hudBossPhase1: 'Phase 1',
  hudBossManaTimer: (mmss) => `⏳ ${mmss}`,
  hudBossManaDrain: (pct, mmss) => `⚡ Drain ${pct}% · ${mmss}`,
  hudBossManaDepleted: '✖ Mana Depleted',
  hudHintsOn: 'Hints: ON',
  hudHintsOff: 'Hints: OFF',
  hudLobbyBtn: 'Lobby',
  hudQuickPerkHeader: '★ LEVEL UP! +1 SP / +1 AP — Pick a Stage Perk Live (Press 1 / 2 / 3)',

  audioTitle: 'Audio',
  audioMuteBtn: '🔇 Mute',
  audioUnmuteBtn: '🔊 Unmute',
  audioBgmLabel: 'Music BGM',
  audioSfxLabel: 'Effects SFX',

  endVictoryTitle: 'First-Class Mage · First Exam Passed!',
  endDefeatTitle: 'Mana Depleted · Trial Ended',
  endFinaleKicker: 'ALL 10 TRIALS COMPLETE · CLEAR SKIES OVER ÄUSSERST',
  endSoloBadge: 'SOLO CLEAR',
  endCoopBadge: 'CO-OP CLEAR',
  endViewSceneBtn: '👁 View Sunset',
  endShowSummaryBtn: '↩ Show Summary',
  endJourneySteps: ['School Courtyard', 'Ancient Aqueduct', 'Azure Frost Ruins', 'Äußerst Gorge'],
  endQuoteKanne:
    '"……I used to hide behind the courtyard flowerbed during drills. I never imagined I\'d stand beside Lawine and turn an entire rainstorm into our magic." — Kanne',
  endQuoteLawine:
    '"……Honestly, your knees were shaking five minutes ago. Still — that torrent you unleashed out there has finally earned the right to be called my partner." — Lawine',
  endQuoteCoop: (p1Name, p2Name) =>
    `"Magic is a realm of visualization — from the courtyard fountain to the rain-flooded gorge of Äußerst, ${p1Name} & ${p2Name} crossed every distance side by side."`,
  endCreditsLine: 'Kanne × Lawine: Arcane Trials · Campaign Complete · Thank you for playing',
  endVictorySub: (charName) =>
    `${charName} defeated the Earth Mage Richter amid the pouring downpour after the sky barrier shattered, reuniting with Frieren and the reclaimed Stille to pass the First-Class Mage First Exam! From the afternoon courtyard of magic school to clear skies over Äußerst, their shared journey shines bright.`,
  endDefeatEarthSub: (stageName, secs) =>
    `Held out for ${secs}s in "${stageName}". Richter's ochre shield blocks all HP damage until shattered — use his rising rock walls to block stone volleys and hold out!`,
  endDefeatFrostSub: (stageName, secs) =>
    `Held out for ${secs}s in "${stageName}". Shield behind ice pillars against frost breath, and shatter the Frost Cores while the Wyrm channels to weaken or cancel its cataclysm.`,
  endDefeatBossSub: (stageName, secs) =>
    `Held out for ${secs}s in "${stageName}". Lure the Ancient Aqueduct Behemoth into stone walls to shatter its Hydro Armor and create a vital punish window.`,
  endDefeatNormalSub: (stageName, secs) =>
    `Held out for ${secs}s in "${stageName}". Use terrain cover and steady kiting — give it another shot!`,
  endStatChar: 'Mage',
  endStatLevel: 'Final LV',
  endStatKills: 'Defeated',
  endStatDamage: 'Total DMG',
  endRestartBtn: '↻ Try Again',
  endLobbyBtn: 'Character Lobby',
};

export function getUiStrings(locale: Locale = currentLocale): UiStrings {
  return locale === 'en' ? UI_EN : UI_ZH;
}
