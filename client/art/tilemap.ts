import { SeededRng } from '@shared/rng.js';
import type { ObstacleDef, StageConfig } from '@shared/types.js';

export interface BakedStageMap {
  stageId: string;
  floorCanvas: HTMLCanvasElement;
  pillarSprite: HTMLCanvasElement;
  crateSprite: HTMLCanvasElement;
  fountainFrames: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
}

interface ThemeColors {
  tileA: string;
  tileB: string;
  tileC: string;
  grout: string;
  moss: string;
  wallTop: string;
  wallFace: string;
  wallTrim: string;
  ringAccent: string;
  wetStone: string;
}

const THEMES: Record<StageConfig['theme'], ThemeColors> = {
  courtyard_day: {
    tileA: '#3d4254',
    tileB: '#444a5e',
    tileC: '#373c4d',
    grout: '#292d3b',
    moss: '#486e56',
    wallTop: '#565c73',
    wallFace: '#2c3040',
    wallTrim: '#727b96',
    ringAccent: '#56607d',
    wetStone: '#2c4663',
  },
  courtyard_dusk: {
    tileA: '#342f47',
    tileB: '#3c3652',
    tileC: '#2c273d',
    grout: '#201b2e',
    moss: '#465269',
    wallTop: '#544666',
    wallFace: '#251e33',
    wallTrim: '#8c697a',
    ringAccent: '#6b5375',
    wetStone: '#283859',
  },
};

function bakePillar(theme: ThemeColors): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 46;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Ground shadow
  ctx.fillStyle = 'rgba(10, 10, 20, 0.42)';
  ctx.fillRect(2, 36, 30, 10);

  // Outline
  ctx.fillStyle = '#161422';
  ctx.fillRect(2, 2, 30, 40);

  // Base pedestal
  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(4, 30, 26, 10);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(5, 31, 24, 3);

  // Fluted stone shaft
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(6, 10, 22, 21);
  ctx.fillStyle = theme.wallTrim;
  ctx.fillRect(8, 11, 4, 19);
  ctx.fillRect(15, 11, 4, 19);
  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(12, 11, 2, 19);
  ctx.fillRect(20, 11, 2, 19);
  ctx.fillRect(25, 11, 3, 19);

  // Capital cap
  ctx.fillStyle = theme.wallTrim;
  ctx.fillRect(4, 4, 26, 7);
  ctx.fillStyle = '#9aa4bf';
  ctx.fillRect(5, 5, 24, 2);

  // Moss accent pixels
  ctx.fillStyle = theme.moss;
  ctx.fillRect(6, 9, 5, 2);
  ctx.fillRect(22, 34, 5, 3);

  return c;
}

function bakeCrate(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 26;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = 'rgba(10, 10, 20, 0.4)';
  ctx.fillRect(1, 20, 24, 8);

  ctx.fillStyle = '#161422';
  ctx.fillRect(1, 2, 24, 22);

  // Wood planks
  ctx.fillStyle = '#8a5936';
  ctx.fillRect(3, 4, 20, 18);
  ctx.fillStyle = '#ad7549';
  ctx.fillRect(3, 4, 20, 6);
  ctx.fillStyle = '#5c3820';
  ctx.fillRect(3, 10, 20, 2);
  ctx.fillRect(3, 16, 20, 2);

  // Diagonal brace & iron bolts
  ctx.fillStyle = '#6e4527';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(6 + i, 6 + i, 2, 2);
  }
  ctx.fillStyle = '#a2acc4';
  ctx.fillRect(4, 5, 2, 2);
  ctx.fillRect(20, 5, 2, 2);
  ctx.fillRect(4, 19, 2, 2);
  ctx.fillRect(20, 19, 2, 2);

  return c;
}

function bakeFountainFrame(frameIndex: number, theme: ThemeColors): HTMLCanvasElement {
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawCircle = (r: number, color: string, dy = 0) => {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) {
          ctx.fillRect(cx + x, cy + y + dy, 1, 1);
        }
      }
    }
  };

  // Drop shadow
  drawCircle(44, 'rgba(10, 10, 20, 0.42)', 3);
  // Outer dark stone rim
  drawCircle(43, '#161422');
  drawCircle(41, theme.wallTrim);
  drawCircle(38, theme.wallTop);
  drawCircle(34, '#1b3552');

  // Deep animated water basin
  drawCircle(33, '#2274b5');
  drawCircle(29, '#2e9ae0');

  // Animated concentric pixel ripples
  const rippleR1 = 14 + frameIndex * 4;
  const rippleR2 = 22 + ((frameIndex + 1) % 3) * 3;
  ctx.fillStyle = '#8ae8ff';
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2 + frameIndex * 0.25;
    if (a % 3 !== 0) {
      ctx.fillRect(Math.round(cx + Math.cos(ang) * rippleR1), Math.round(cy + Math.sin(ang) * rippleR1), 2, 1);
    }
    if (a % 2 === 0) {
      ctx.fillRect(Math.round(cx + Math.cos(ang) * rippleR2), Math.round(cy + Math.sin(ang) * rippleR2), 2, 1);
    }
  }

  // Center stone pedestal & bubbling water spout
  drawCircle(11, '#161422');
  drawCircle(10, theme.wallTrim);
  drawCircle(7, '#99a5c2');
  drawCircle(4, '#4fd6ff');

  // Animated sparkling spout droplets
  const spoutOffset = frameIndex === 1 ? -2 : frameIndex === 2 ? -1 : 0;
  ctx.fillStyle = '#e8fbff';
  ctx.fillRect(cx - 2, cy - 3 + spoutOffset, 4, 3);
  ctx.fillRect(cx - 5, cy + spoutOffset, 2, 2);
  ctx.fillRect(cx + 3, cy + spoutOffset, 2, 2);
  ctx.fillRect(cx - 1, cy - 6 + spoutOffset, 2, 3);

  return c;
}

function bakeFloorCanvas(stage: StageConfig): HTMLCanvasElement {
  const theme = THEMES[stage.theme];
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 9973 + 42);
  const tile = 16;

  // 1. Stone flagstone tiles
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.45 ? theme.tileA : r < 0.8 ? theme.tileB : theme.tileC;
      ctx.fillRect(tx, ty, tile, tile);

      // Grout seams
      ctx.fillStyle = theme.grout;
      ctx.fillRect(tx, ty, tile, 1);
      ctx.fillRect(tx, ty, 1, tile);

      // Subtle bevel highlight
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(tx + 1, ty + 1, tile - 2, 1);

      // Occasional stone chip or mossy crevice
      if (rng.next() < 0.14) {
        ctx.fillStyle = theme.moss;
        ctx.fillRect(tx + rng.int(2, 10), ty + rng.int(2, 10), rng.int(2, 4), 2);
      } else if (rng.next() < 0.18) {
        ctx.fillStyle = theme.grout;
        ctx.fillRect(tx + rng.int(3, 11), ty + rng.int(4, 11), 3, 1);
      }
    }
  }

  // 2. Academy courtyard ceremonial inlaid stone rings around central fountain
  const cx = stage.width / 2;
  const cy = stage.height / 2;
  for (const wz of stage.waterZones) {
    // Subtle wet flagstone halo around fountain indicating water-source range
    ctx.fillStyle = theme.wetStone;
    ctx.globalAlpha = 0.46;
    const r = wz.buffRadius;
    for (let y = -r; y <= r; y += 2) {
      for (let x = -r; x <= r; x += 2) {
        const dSq = x * x + y * y;
        if (dSq <= r * r) {
          ctx.fillRect(Math.round(wz.x + x), Math.round(wz.y + y), 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;

    // Decorative pixel ring border
    ctx.fillStyle = theme.ringAccent;
    for (let a = 0; a < 180; a++) {
      const ang = (a / 180) * Math.PI * 2;
      ctx.fillRect(Math.round(wz.x + Math.cos(ang) * r), Math.round(wz.y + Math.sin(ang) * r), 2, 2);
    }
  }

  // Cardinal walkway stone bands leading to central plaza
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(stage.wallThickness, cy - 22, stage.width - stage.wallThickness * 2, 44);
  ctx.fillRect(cx - 22, stage.wallThickness, 44, stage.height - stage.wallThickness * 2);

  // 3. Thick perimeter stone courtyard walls
  const w = stage.wallThickness;
  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  // Wall top battlements & stone brick blocks
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(0, 0, stage.width, w - 8);
  ctx.fillRect(0, stage.height - w + 4, stage.width, w - 4);
  ctx.fillRect(0, 0, w - 4, stage.height);
  ctx.fillRect(stage.width - w + 4, 0, w - 4, stage.height);

  ctx.fillStyle = theme.wallTrim;
  for (let x = 0; x < stage.width; x += 24) {
    ctx.fillRect(x + 2, 4, 18, 6);
    ctx.fillRect(x + 2, stage.height - w + 8, 18, 6);
  }
  for (let y = w; y < stage.height - w; y += 24) {
    ctx.fillRect(4, y + 2, 16, 18);
    ctx.fillRect(stage.width - w + 8, y + 2, 16, 18);
  }

  // Crisp inner wall outline
  ctx.strokeStyle = '#161422';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

const mapCache = new Map<string, BakedStageMap>();

export function getBakedStageMap(stage: StageConfig): BakedStageMap {
  const existing = mapCache.get(stage.id);
  if (existing) return existing;

  const theme = THEMES[stage.theme];
  const baked: BakedStageMap = {
    stageId: stage.id,
    floorCanvas: bakeFloorCanvas(stage),
    pillarSprite: bakePillar(theme),
    crateSprite: bakeCrate(),
    fountainFrames: [
      bakeFountainFrame(0, theme),
      bakeFountainFrame(1, theme),
      bakeFountainFrame(2, theme),
    ],
  };
  mapCache.set(stage.id, baked);
  return baked;
}

export function getObstacleSortY(obs: ObstacleDef): number {
  if (obs.shape === 'rect' && obs.h) {
    return obs.y + obs.h / 2;
  }
  return obs.y + (obs.r ?? 0) * 0.4;
}
