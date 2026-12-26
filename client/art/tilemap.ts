import { SeededRng } from '@shared/rng.js';
import type { ObstacleDef, RiverPathDef, StageConfig } from '@shared/types.js';

export interface BakedStageMap {
  stageId: string;
  floorCanvas: HTMLCanvasElement;
  pillarSprite: HTMLCanvasElement;
  icePillarSprite: HTMLCanvasElement;
  crateSprite: HTMLCanvasElement;
  treeSprite: HTMLCanvasElement;
  boulderSprite: HTMLCanvasElement;
  brazierFrames: [HTMLCanvasElement, HTMLCanvasElement];
  fountainFrames: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
}

interface CourtyardThemeColors {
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

interface ForestThemeColors {
  grassA: string;
  grassB: string;
  grassC: string;
  blade: string;
  dirt: string;
  flowerA: string;
  flowerB: string;
  canopyDark: string;
  canopyMid: string;
  canopyLight: string;
  bankSand: string;
  waterDeep: string;
  waterMid: string;
  waterShallow: string;
  boulderDark: string;
  boulderMid: string;
  boulderLight: string;
}

const COURTYARD_THEMES: Record<'courtyard_day' | 'courtyard_dusk', CourtyardThemeColors> = {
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

const FOREST_THEMES: Record<'creek_woods_day' | 'creek_woods_dusk' | 'exam_forest', ForestThemeColors> = {
  creek_woods_day: {
    grassA: '#33543d',
    grassB: '#3b6145',
    grassC: '#2b4734',
    blade: '#4c7a56',
    dirt: '#61503c',
    flowerA: '#f5e27a',
    flowerB: '#9ce0ff',
    canopyDark: '#1c3629',
    canopyMid: '#2b543b',
    canopyLight: '#498256',
    bankSand: '#6e654e',
    waterDeep: '#1d69a8',
    waterMid: '#2d93d6',
    waterShallow: '#68c8f2',
    boulderDark: '#3f4657',
    boulderMid: '#636c82',
    boulderLight: '#8e99b3',
  },
  creek_woods_dusk: {
    grassA: '#333b3f',
    grassB: '#3c454a',
    grassC: '#272f36',
    blade: '#546159',
    dirt: '#57423a',
    flowerA: '#ffbe6b',
    flowerB: '#b99cff',
    canopyDark: '#1d1c2e',
    canopyMid: '#31304d',
    canopyLight: '#594c6b',
    bankSand: '#594b45',
    waterDeep: '#1e3c78',
    waterMid: '#2e62ad',
    waterShallow: '#6199d9',
    boulderDark: '#333145',
    boulderMid: '#54506b',
    boulderLight: '#837aa1',
  },
  exam_forest: {
    grassA: '#2e3c42',
    grassB: '#36474e',
    grassC: '#253137',
    blade: '#516970',
    dirt: '#544e4a',
    flowerA: '#d4e9ff',
    flowerB: '#b4c9e0',
    canopyDark: '#1b2630',
    canopyMid: '#2c3d4a',
    canopyLight: '#4f687a',
    bankSand: '#5e646e',
    waterDeep: '#24588a',
    waterMid: '#377eb8',
    waterShallow: '#7dc0e8',
    boulderDark: '#353b47',
    boulderMid: '#5a6375',
    boulderLight: '#8b96ab',
  },
};

function bakePillar(theme: CourtyardThemeColors): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 46;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = 'rgba(10, 10, 20, 0.42)';
  ctx.fillRect(2, 36, 30, 10);

  ctx.fillStyle = '#161422';
  ctx.fillRect(2, 2, 30, 40);

  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(4, 30, 26, 10);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(5, 31, 24, 3);

  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(6, 10, 22, 21);
  ctx.fillStyle = theme.wallTrim;
  ctx.fillRect(8, 11, 4, 19);
  ctx.fillRect(15, 11, 4, 19);
  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(12, 11, 2, 19);
  ctx.fillRect(20, 11, 2, 19);
  ctx.fillRect(25, 11, 3, 19);

  ctx.fillStyle = theme.wallTrim;
  ctx.fillRect(4, 4, 26, 7);
  ctx.fillStyle = '#9aa4bf';
  ctx.fillRect(5, 5, 24, 2);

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

  ctx.fillStyle = '#8a5936';
  ctx.fillRect(3, 4, 20, 18);
  ctx.fillStyle = '#ad7549';
  ctx.fillRect(3, 4, 20, 6);
  ctx.fillStyle = '#5c3820';
  ctx.fillRect(3, 10, 20, 2);
  ctx.fillRect(3, 16, 20, 2);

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

function bakeForestTree(theme: ForestThemeColors): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawBlob = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  };

  // Ground shadow
  drawBlob(20, 41, 14, 5, 'rgba(10, 14, 18, 0.42)');

  // Sturdy wooden trunk
  ctx.fillStyle = '#161422';
  ctx.fillRect(15, 26, 10, 16);
  ctx.fillStyle = '#694329';
  ctx.fillRect(16, 27, 8, 14);
  ctx.fillStyle = '#8f5e3b';
  ctx.fillRect(17, 27, 3, 13);
  ctx.fillStyle = '#472c1b';
  ctx.fillRect(22, 28, 2, 12);

  // Leafy pixel canopy (outline + 3 shaded tiers)
  drawBlob(20, 18, 17, 14, '#161422');
  drawBlob(12, 22, 10, 9, '#161422');
  drawBlob(28, 22, 10, 9, '#161422');

  drawBlob(20, 19, 15, 12, theme.canopyDark);
  drawBlob(12, 22, 8, 7, theme.canopyDark);
  drawBlob(28, 22, 8, 7, theme.canopyDark);

  drawBlob(20, 16, 13, 10, theme.canopyMid);
  drawBlob(13, 19, 7, 6, theme.canopyMid);
  drawBlob(27, 19, 7, 6, theme.canopyMid);

  // Top sunlit leaf clusters
  drawBlob(18, 11, 8, 5, theme.canopyLight);
  drawBlob(24, 14, 5, 4, theme.canopyLight);
  drawBlob(13, 16, 4, 3, theme.canopyLight);

  return c;
}

function bakeMossyBoulder(theme: ForestThemeColors): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawBlob = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  };

  drawBlob(17, 22, 14, 5, 'rgba(10, 12, 18, 0.42)');
  drawBlob(17, 15, 14, 11, '#161422');
  drawBlob(17, 15, 12, 9, theme.boulderDark);
  drawBlob(16, 13, 10, 7, theme.boulderMid);
  drawBlob(14, 10, 6, 4, theme.boulderLight);

  // Moss cap on top-right
  drawBlob(21, 10, 5, 3, theme.canopyMid);
  drawBlob(20, 9, 3, 2, theme.canopyLight);

  return c;
}

function bakeBrazierFrame(frame: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 30;
  c.height = 38;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 10, 18, 0.48)';
  ctx.fillRect(5, 30, 20, 7);

  // Stone plinth & dark-iron bowl
  ctx.fillStyle = '#141521';
  ctx.fillRect(6, 17, 18, 17);
  ctx.fillStyle = '#475369';
  ctx.fillRect(8, 25, 14, 7);
  ctx.fillStyle = '#687691';
  ctx.fillRect(9, 25, 12, 2);
  // Iron basin
  ctx.fillStyle = '#2d3242';
  ctx.fillRect(7, 18, 16, 7);
  ctx.fillStyle = '#808aa3';
  ctx.fillRect(7, 18, 16, 2);

  // Flickering warm magic fire!
  const sway = frame === 0 ? 0 : 1;
  ctx.fillStyle = '#d94d26';
  ctx.fillRect(9 + sway, 10, 11, 9);
  ctx.fillRect(11 - sway, 6, 7, 5);
  ctx.fillStyle = '#ff9d3b';
  ctx.fillRect(10 + sway, 11, 9, 7);
  ctx.fillRect(12, 7 + sway, 5, 6);
  ctx.fillStyle = '#fff199';
  ctx.fillRect(12 + sway, 13, 5, 4);
  ctx.fillRect(13, 10, 3, 4);
  // Floating ember spark
  ctx.fillStyle = '#ffd966';
  ctx.fillRect(10 + frame * 7, 3 + frame * 2, 2, 2);

  return c;
}

function bakeAqueductFloor(stage: StageConfig): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 5381 + 313);
  const tile = 16;

  // 1. Subterranean ancient dungeon stone tiles with damp moss stains
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.45 ? '#262f3d' : r < 0.8 ? '#2d3747' : '#202836';
      ctx.fillRect(tx, ty, tile, tile);

      ctx.fillStyle = '#181e29';
      ctx.fillRect(tx, ty, tile, 1);
      ctx.fillRect(tx, ty, 1, tile);

      ctx.fillStyle = 'rgba(130, 175, 210, 0.04)';
      ctx.fillRect(tx + 1, ty + 1, tile - 2, 1);

      if (rng.next() < 0.14) {
        ctx.fillStyle = '#335c4b';
        ctx.fillRect(tx + rng.int(2, 10), ty + rng.int(2, 10), rng.int(2, 5), 2);
      } else if (rng.next() < 0.16) {
        ctx.fillStyle = '#1b222e';
        ctx.fillRect(tx + rng.int(3, 11), ty + rng.int(4, 11), 3, 1);
      }
    }
  }

  // 2. Cross-shaped ancient stone aqueduct canals & stone arch crossings
  if (stage.riverPaths) {
    for (const rv of stage.riverPaths) {
      // Damp stone aura showing water-source range
      ctx.save();
      ctx.globalAlpha = 0.24;
      drawRiverBand(ctx, rv, (rv.halfWidth + rv.buffMargin) * 2, '#3c96cc');
      ctx.restore();

      // Carved stone canal coping border
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 12, '#49556b');
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 4, '#152030');
      // Subterranean glowing teal-blue water
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 2, '#4ab6e6');
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 10, '#1c77b0');
      drawRiverBand(ctx, rv, Math.max(8, rv.halfWidth - 6), '#114d7a');
    }

    // Draw stone bridges over both canals after water so crossroads stay crisp
    for (const rv of stage.riverPaths) {
      for (const br of rv.bridges) {
        ctx.save();
        ctx.translate(br.x, br.y);
        ctx.rotate(br.angle);
        const hl = br.length / 2;
        const hw = br.width / 2;
        ctx.fillStyle = 'rgba(8, 12, 20, 0.45)';
        ctx.fillRect(-hl + 2, -hw + 3, br.length, br.width);
        ctx.fillStyle = '#151824';
        ctx.fillRect(-hl, -hw, br.length, br.width);
        ctx.fillStyle = '#4e5b73';
        ctx.fillRect(-hl + 2, -hw + 2, br.length - 4, br.width - 4);
        for (let px = -hl + 4; px < hl - 4; px += 8) {
          ctx.fillStyle = '#65738f';
          ctx.fillRect(px, -hw + 4, 6, br.width - 8);
          ctx.fillStyle = '#2d3547';
          ctx.fillRect(px + 6, -hw + 4, 2, br.width - 8);
        }
        // Stone bridge parapets
        ctx.fillStyle = '#7e8eab';
        ctx.fillRect(-hl + 1, -hw + 1, br.length - 2, 3);
        ctx.fillRect(-hl + 1, hw - 4, br.length - 2, 3);
        ctx.restore();
      }
    }
  }

  // 3. Heavy dungeon masonry perimeter walls & iron canal water-gates
  const w = stage.wallThickness;
  ctx.fillStyle = '#1b202e';
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  ctx.fillStyle = '#3b4459';
  ctx.fillRect(0, 0, stage.width, w - 8);
  ctx.fillRect(0, stage.height - w + 4, stage.width, w - 4);
  ctx.fillRect(0, 0, w - 4, stage.height);
  ctx.fillRect(stage.width - w + 4, 0, w - 4, stage.height);

  ctx.fillStyle = '#586480';
  for (let x = 0; x < stage.width; x += 28) {
    ctx.fillRect(x + 2, 5, 22, 7);
    ctx.fillRect(x + 2, stage.height - w + 9, 22, 7);
  }
  for (let y = w; y < stage.height - w; y += 28) {
    ctx.fillRect(5, y + 2, 18, 22);
    ctx.fillRect(stage.width - w + 9, y + 2, 18, 22);
  }

  // Iron water-gate grates at the 4 canal entrances (N, S, W, E)
  const drawGate = (gx: number, gy: number, gw: number, gh: number, verticalBars: boolean) => {
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = '#6c7a96';
    if (verticalBars) {
      for (let x = gx + 3; x < gx + gw - 2; x += 6) ctx.fillRect(x, gy, 2, gh);
    } else {
      for (let y = gy + 3; y < gy + gh - 2; y += 6) ctx.fillRect(gx, y, gw, 2);
    }
    ctx.strokeStyle = '#9aa8c4';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, gw, gh);
  };
  drawGate(560 - 24, 6, 48, w - 6, true);
  drawGate(560 - 24, stage.height - w, 48, w - 6, true);
  drawGate(6, 360 - 24, w - 6, 48, false);
  drawGate(stage.width - w, 360 - 24, w - 6, 48, false);

  ctx.strokeStyle = '#121521';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

function bakeFountainFrame(frameIndex: number, theme: CourtyardThemeColors): HTMLCanvasElement {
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

  drawCircle(44, 'rgba(10, 10, 20, 0.42)', 3);
  drawCircle(43, '#161422');
  drawCircle(41, theme.wallTrim);
  drawCircle(38, theme.wallTop);
  drawCircle(34, '#1b3552');

  drawCircle(33, '#2274b5');
  drawCircle(29, '#2e9ae0');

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

  drawCircle(11, '#161422');
  drawCircle(10, theme.wallTrim);
  drawCircle(7, '#99a5c2');
  drawCircle(4, '#4fd6ff');

  const spoutOffset = frameIndex === 1 ? -2 : frameIndex === 2 ? -1 : 0;
  ctx.fillStyle = '#e8fbff';
  ctx.fillRect(cx - 2, cy - 3 + spoutOffset, 4, 3);
  ctx.fillRect(cx - 5, cy + spoutOffset, 2, 2);
  ctx.fillRect(cx + 3, cy + spoutOffset, 2, 2);
  ctx.fillRect(cx - 1, cy - 6 + spoutOffset, 2, 3);

  return c;
}

function bakeCourtyardFloor(stage: StageConfig, theme: CourtyardThemeColors): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 9973 + 42);
  const tile = 16;

  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.45 ? theme.tileA : r < 0.8 ? theme.tileB : theme.tileC;
      ctx.fillRect(tx, ty, tile, tile);

      ctx.fillStyle = theme.grout;
      ctx.fillRect(tx, ty, tile, 1);
      ctx.fillRect(tx, ty, 1, tile);

      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(tx + 1, ty + 1, tile - 2, 1);

      if (rng.next() < 0.14) {
        ctx.fillStyle = theme.moss;
        ctx.fillRect(tx + rng.int(2, 10), ty + rng.int(2, 10), rng.int(2, 4), 2);
      } else if (rng.next() < 0.18) {
        ctx.fillStyle = theme.grout;
        ctx.fillRect(tx + rng.int(3, 11), ty + rng.int(4, 11), 3, 1);
      }
    }
  }

  const cx = stage.width / 2;
  const cy = stage.height / 2;
  for (const wz of stage.waterZones) {
    ctx.fillStyle = theme.wetStone;
    ctx.globalAlpha = 0.46;
    const r = wz.buffRadius;
    for (let y = -r; y <= r; y += 2) {
      for (let x = -r; x <= r; x += 2) {
        if (x * x + y * y <= r * r) {
          ctx.fillRect(Math.round(wz.x + x), Math.round(wz.y + y), 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = theme.ringAccent;
    for (let a = 0; a < 180; a++) {
      const ang = (a / 180) * Math.PI * 2;
      ctx.fillRect(Math.round(wz.x + Math.cos(ang) * r), Math.round(wz.y + Math.sin(ang) * r), 2, 2);
    }
  }

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(stage.wallThickness, cy - 22, stage.width - stage.wallThickness * 2, 44);
  ctx.fillRect(cx - 22, stage.wallThickness, 44, stage.height - stage.wallThickness * 2);

  const w = stage.wallThickness;
  ctx.fillStyle = theme.wallFace;
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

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

  ctx.strokeStyle = '#161422';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

function drawRiverBand(
  ctx: CanvasRenderingContext2D,
  river: RiverPathDef,
  width: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  river.points.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();
  ctx.restore();
}

function bakeForestFloor(stage: StageConfig, theme: ForestThemeColors): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 7919 + 101);
  const tile = 16;

  // 1. Textured pixel forest grass & wildflowers
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.48 ? theme.grassA : r < 0.82 ? theme.grassB : theme.grassC;
      ctx.fillRect(tx, ty, tile, tile);

      // Tiny pixel grass tufts
      if (rng.next() < 0.42) {
        ctx.fillStyle = theme.blade;
        const bx = tx + rng.int(2, 11);
        const by = ty + rng.int(3, 12);
        ctx.fillRect(bx, by, 1, 3);
        ctx.fillRect(bx + 2, by + 1, 1, 2);
      }

      // Occasional tiny woodland flowers or dirt pebbles
      if (rng.next() < 0.06) {
        ctx.fillStyle = rng.next() < 0.55 ? theme.flowerA : theme.flowerB;
        ctx.fillRect(tx + rng.int(3, 11), ty + rng.int(3, 11), 2, 2);
      } else if (rng.next() < 0.08) {
        ctx.fillStyle = theme.dirt;
        ctx.fillRect(tx + rng.int(2, 10), ty + rng.int(2, 10), 4, 2);
      }
    }
  }

  // 2. Diagonal flowing creek with sandy bank, shallow cyan edge, deep center & wooden bridges!
  if (stage.riverPaths) {
    for (const rv of stage.riverPaths) {
      // Soft wet-bank halo showing Kanne's water-source corridor
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawRiverBand(ctx, rv, (rv.halfWidth + rv.buffMargin) * 2, theme.waterShallow);
      ctx.restore();

      // Earthy riverbank
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 12, theme.bankSand);
      // Dark crisp water edge
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 2, '#173859');
      // Shallow cyan rim
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 2, theme.waterShallow);
      // Main stream
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 12, theme.waterMid);
      // Deep center channel
      drawRiverBand(ctx, rv, Math.max(8, rv.halfWidth - 6), theme.waterDeep);

      // Wooden plank footbridges crossing the creek
      for (const br of rv.bridges) {
        ctx.save();
        ctx.translate(br.x, br.y);
        ctx.rotate(br.angle);
        const hl = br.length / 2;
        const hw = br.width / 2;
        ctx.fillStyle = 'rgba(10, 12, 20, 0.38)';
        ctx.fillRect(-hl + 2, -hw + 3, br.length, br.width);
        ctx.fillStyle = '#161422';
        ctx.fillRect(-hl, -hw, br.length, br.width);
        ctx.fillStyle = '#875734';
        ctx.fillRect(-hl + 2, -hw + 2, br.length - 4, br.width - 4);
        // Individual wooden planks & side rails
        for (let px = -hl + 4; px < hl - 4; px += 6) {
          ctx.fillStyle = '#a87045';
          ctx.fillRect(px, -hw + 3, 4, br.width - 6);
          ctx.fillStyle = '#4f301a';
          ctx.fillRect(px + 4, -hw + 3, 2, br.width - 6);
        }
        // Top & bottom bridge rails
        ctx.fillStyle = '#5c381f';
        ctx.fillRect(-hl + 1, -hw + 1, br.length - 2, 3);
        ctx.fillRect(-hl + 1, hw - 4, br.length - 2, 3);
        ctx.restore();
      }
    }
  }

  // 2b. Woodland ponds / shallow forest pools (used by Stage 9 Barrier Deepwoods)
  for (const wz of stage.waterZones) {
    const cx = Math.round(wz.x);
    const cy = Math.round(wz.y);
    const rx = Math.round(wz.wetRadius * 0.94);
    const ry = Math.round(wz.wetRadius * 0.78);

    // Soft damp-earth halo marking Kanne's water-source radius
    ctx.fillStyle = 'rgba(42, 118, 152, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, wz.buffRadius, Math.round(wz.buffRadius * 0.84), 0, 0, Math.PI * 2);
    ctx.fill();

    // Sandy mossy pond bank
    ctx.fillStyle = theme.bankSand;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 5, ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark crisp shoreline edge
    ctx.fillStyle = '#173859';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered clear woodland pool water
    ctx.fillStyle = theme.waterShallow;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.waterMid;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(8, rx - 6), Math.max(6, ry - 5), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.waterDeep;
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 1, Math.max(5, rx - 12), Math.max(4, ry - 10), 0, 0, Math.PI * 2);
    ctx.fill();

    // Water-surface pixel highlights & shoreline stones
    ctx.fillStyle = '#c4f6ff';
    ctx.fillRect(cx - 10, cy - 6, 9, 2);
    ctx.fillRect(cx + 4, cy + 4, 6, 1);
    ctx.fillRect(cx - 4, cy + 6, 4, 1);

    ctx.fillStyle = '#4e6372';
    ctx.fillRect(cx - rx - 2, cy - 3, 5, 3);
    ctx.fillRect(cx + rx - 2, cy + 4, 5, 3);
    ctx.fillStyle = theme.canopyLight;
    ctx.fillRect(cx - rx + 4, cy + ry - 2, 4, 3);
    ctx.fillRect(cx + rx - 8, cy - ry, 4, 3);
  }

  // 3. Dense organic forest treeline border framing the bounded practice clearing!
  const w = stage.wallThickness;
  ctx.fillStyle = theme.canopyDark;
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  const drawCanopyTuft = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#161422';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.canopyMid;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.canopyLight;
    ctx.beginPath();
    ctx.arc(cx - 3, cy - 3, Math.max(4, r * 0.55), 0, Math.PI * 2);
    ctx.fill();
  };

  for (let x = 14; x < stage.width; x += 26) {
    drawCanopyTuft(x, 12 + (x % 7), 15);
    drawCanopyTuft(x, stage.height - 12 - (x % 7), 15);
  }
  for (let y = w; y < stage.height - w; y += 26) {
    drawCanopyTuft(12 + (y % 6), y, 15);
    drawCanopyTuft(stage.width - 12 - (y % 6), y, 15);
  }

  return canvas;
}

function bakeCanyonBoulder(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawBlob = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  };

  drawBlob(17, 22, 14, 5, 'rgba(26, 14, 10, 0.42)');
  drawBlob(17, 15, 14, 10, '#211410');
  drawBlob(17, 15, 12, 8, '#6e442c');
  drawBlob(16, 13, 10, 6, '#9c6642');
  drawBlob(14, 10, 6, 3, '#c78c5d');
  ctx.fillStyle = '#4f2e1d';
  ctx.fillRect(11, 15, 12, 1);
  ctx.fillRect(19, 12, 4, 2);
  return c;
}

function bakeCanyonFloor(stage: StageConfig): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const isOvercastGorge = stage.theme === 'broken_barrier';
  const rng = new SeededRng(stage.index * 5381 + 42);
  const tile = 16;

  // 1. Sun-baked terracotta (Stage 5) OR gloomy overcast storm-cloud slate-rock gorge (Stage 10)!
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = isOvercastGorge
        ? r < 0.44
          ? '#4b4749'
          : r < 0.78
            ? '#544f52'
            : '#413e42'
        : r < 0.44
          ? '#755038'
          : r < 0.78
            ? '#82593f'
            : '#69452f';
      ctx.fillRect(tx, ty, tile, tile);

      // Gravel speckles & dry fissures
      if (rng.next() < 0.45) {
        ctx.fillStyle = isOvercastGorge ? '#666066' : '#996c4d';
        ctx.fillRect(tx + rng.int(2, 12), ty + rng.int(2, 12), 2, 1);
      }
      if (rng.next() < 0.28) {
        ctx.fillStyle = isOvercastGorge ? '#333036' : '#523322';
        ctx.fillRect(tx + rng.int(2, 10), ty + rng.int(3, 12), 4, 1);
      }
      if (rng.next() < 0.08) {
        // Tiny jagged earth crack
        const cx = tx + rng.int(3, 9);
        const cy = ty + rng.int(3, 9);
        ctx.fillStyle = isOvercastGorge ? '#29272d' : '#472a1c';
        ctx.fillRect(cx, cy, 4, 1);
        ctx.fillRect(cx + 3, cy + 1, 3, 1);
      }
    }
  }

  // 2. Scarce turquoise rock-crevice seep springs (3 small pools on the entire map!)
  for (const wz of stage.waterZones) {
    const cx = Math.round(wz.x);
    const cy = Math.round(wz.y);
    const rx = Math.round(wz.wetRadius * 0.92);
    const ry = Math.round(wz.wetRadius * 0.72);

    // Damp darkened earth rim showing buff boundary
    ctx.fillStyle = 'rgba(42, 74, 82, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, wz.buffRadius, Math.round(wz.buffRadius * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged stony crevice rim
    ctx.fillStyle = '#332118';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#573d2c';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clear desert spring water layers
    ctx.fillStyle = '#1b6d96';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#36a8d9';
    ctx.beginPath();
    ctx.ellipse(cx - 1, cy - 1, Math.max(6, rx - 7), Math.max(5, ry - 5), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9cf2ff';
    ctx.fillRect(cx - 6, cy - 4, 7, 2);
    ctx.fillRect(cx + 3, cy + 2, 4, 1);

    // Tiny green desert moss pebbles clinging to water edge
    ctx.fillStyle = '#4e8554';
    ctx.fillRect(cx - rx - 1, cy - 2, 4, 3);
    ctx.fillRect(cx + rx - 3, cy + 3, 4, 3);
  }

  // 3. Stratified red-ochre canyon cliffs OR overcast dark slate gorge walls
  const w = stage.wallThickness;
  ctx.fillStyle = isOvercastGorge ? '#2b2a33' : '#4a2d1f';
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  // Cliff ridge caps
  ctx.fillStyle = isOvercastGorge ? '#494754' : '#8c5a3a';
  ctx.fillRect(0, 0, stage.width, w - 10);
  ctx.fillRect(0, stage.height - w + 6, stage.width, w - 6);
  ctx.fillRect(0, 0, w - 8, stage.height);
  ctx.fillRect(stage.width - w + 8, 0, w - 8, stage.height);

  // Stratified ledge blocks along perimeter
  ctx.fillStyle = isOvercastGorge ? '#656272' : '#b57b52';
  for (let x = 6; x < stage.width - 12; x += 32) {
    ctx.fillRect(x, 4, 22, 6);
    ctx.fillRect(x + 4, stage.height - w + 10, 20, 6);
  }
  for (let y = w; y < stage.height - w; y += 30) {
    ctx.fillRect(4, y + 3, 18, 18);
    ctx.fillRect(stage.width - w + 12, y + 3, 18, 18);
  }

  ctx.strokeStyle = '#24140e';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

function bakeRiverBoulder(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const drawBlob = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  };

  drawBlob(17, 22, 14, 5, 'rgba(12, 18, 20, 0.42)');
  drawBlob(17, 15, 14, 10, '#182124');
  drawBlob(17, 15, 12, 8, '#46575c');
  drawBlob(16, 13, 10, 6, '#657a80');
  drawBlob(14, 10, 6, 3, '#8da6ab');
  ctx.fillStyle = '#3b6e52';
  ctx.fillRect(10, 14, 6, 3);
  ctx.fillRect(20, 12, 5, 2);
  return c;
}

function bakeDryRiverbedFloor(stage: StageConfig): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 6133 + 17);
  const tile = 16;

  // 1. Cracked silty grey-olive dry ancient riverbed floor & smooth weathered river pebbles
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.45 ? '#48524d' : r < 0.80 ? '#525d57' : '#3d4743';
      ctx.fillRect(tx, ty, tile, tile);

      // Smooth pale riverstones embedded in dried silt
      if (rng.next() < 0.24) {
        ctx.fillStyle = '#75827c';
        ctx.fillRect(tx + rng.int(2, 11), ty + rng.int(2, 11), 3, 2);
      }
      // Cracked dried mud fissures
      if (rng.next() < 0.22) {
        const cx = tx + rng.int(2, 9);
        const cy = ty + rng.int(2, 9);
        ctx.fillStyle = '#2d3633';
        ctx.fillRect(cx, cy, 5, 1);
        ctx.fillRect(cx + 3, cy + 1, 2, 2);
      }
      // Occasional sparse damp reeds/moss speckles
      if (rng.next() < 0.09) {
        ctx.fillStyle = '#477355';
        ctx.fillRect(tx + rng.int(2, 12), ty + rng.int(2, 12), 2, 2);
      }
    }
  }

  // Faint dried-out sunken central old-river channel bed connecting NW -> SE pools
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 44, 42, 0.45)';
  ctx.lineWidth = 76;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 145);
  ctx.lineTo(590, 370);
  ctx.lineTo(1030, 595);
  ctx.stroke();
  ctx.restore();

  // 2. Two disconnected narrow residual shallow pools (strictly separate!)
  if (stage.riverPaths) {
    for (const rv of stage.riverPaths) {
      // Damp dark mud bank
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 10, '#303b39');
      // Crisp dark water rim
      drawRiverBand(ctx, rv, rv.halfWidth * 2 + 2, '#163547');
      // Shallow aqua edge
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 2, '#54bdd9');
      // Main pool water
      drawRiverBand(ctx, rv, rv.halfWidth * 2 - 10, '#247fa8');
      // Deep narrow channel
      drawRiverBand(ctx, rv, Math.max(8, rv.halfWidth - 6), '#175478');
    }
  }

  // 3. Eroded slate-moss ancient riverbank cliff perimeter
  const w = stage.wallThickness;
  ctx.fillStyle = '#242e2d';
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  ctx.fillStyle = '#3b4a48';
  ctx.fillRect(0, 0, stage.width, w - 10);
  ctx.fillRect(0, stage.height - w + 6, stage.width, w - 6);
  ctx.fillRect(0, 0, w - 8, stage.height);
  ctx.fillRect(stage.width - w + 8, 0, w - 8, stage.height);

  ctx.fillStyle = '#5c706c';
  for (let x = 8; x < stage.width - 12; x += 30) {
    ctx.fillRect(x, 5, 20, 6);
    ctx.fillRect(x + 4, stage.height - w + 10, 18, 6);
  }
  for (let y = w; y < stage.height - w; y += 28) {
    ctx.fillRect(5, y + 3, 16, 16);
    ctx.fillRect(stage.width - w + 12, y + 3, 16, 16);
  }

  ctx.strokeStyle = '#151c1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

function bakeFortressPillar(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 34;
  c.height = 46;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = 'rgba(10, 8, 22, 0.5)';
  ctx.fillRect(2, 36, 30, 10);

  ctx.fillStyle = '#141024';
  ctx.fillRect(2, 2, 30, 40);

  // Dark amethyst castle base
  ctx.fillStyle = '#2d2645';
  ctx.fillRect(4, 30, 26, 10);
  ctx.fillStyle = '#c99c4a';
  ctx.fillRect(5, 31, 24, 2);

  // Fluted indigo-purple stone shaft
  ctx.fillStyle = '#473e69';
  ctx.fillRect(6, 10, 22, 21);
  ctx.fillStyle = '#685b94';
  ctx.fillRect(8, 11, 4, 19);
  ctx.fillRect(15, 11, 4, 19);
  ctx.fillStyle = '#2a2342';
  ctx.fillRect(12, 11, 2, 19);
  ctx.fillRect(20, 11, 2, 19);
  ctx.fillRect(25, 11, 3, 19);

  // Gilded capital crown
  ctx.fillStyle = '#c99c4a';
  ctx.fillRect(4, 4, 26, 7);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(5, 5, 24, 2);
  ctx.fillStyle = '#6a4d22';
  ctx.fillRect(4, 9, 26, 2);

  return c;
}

function bakeFortressFloor(stage: StageConfig): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 9173 + 77);
  const tile = 20;

  // 1. Deep royal amethyst-indigo castle flagstones
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.48 ? '#28233d' : r < 0.82 ? '#312b4a' : '#211d33';
      ctx.fillRect(tx, ty, tile, tile);

      ctx.fillStyle = '#181429';
      ctx.fillRect(tx, ty, tile, 1);
      ctx.fillRect(tx, ty, 1, tile);

      if (rng.next() < 0.14) {
        ctx.fillStyle = '#3f385e';
        ctx.fillRect(tx + rng.int(3, 14), ty + rng.int(3, 14), 3, 2);
      }
    }
  }

  // 2. Ornate gilded Magic Association geometric carpet & central arcane seal!
  const cx = Math.round(stage.width / 2);
  const cy = Math.round(stage.height / 2);
  ctx.strokeStyle = 'rgba(201, 156, 74, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 110, stage.width - 220, stage.height - 220);

  // Royal burgundy runner down horizontal & vertical axes
  ctx.fillStyle = 'rgba(84, 26, 58, 0.42)';
  ctx.fillRect(cx - 26, 110, 52, stage.height - 220);
  ctx.fillRect(110, cy - 26, stage.width - 220, 52);
  ctx.strokeStyle = 'rgba(224, 180, 92, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 24, 112, 48, stage.height - 224);
  ctx.strokeRect(112, cy - 24, stage.width - 224, 48);

  // Central Association magic crest ring
  ctx.strokeStyle = 'rgba(176, 144, 240, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Two tiny ornate marble water basins (scarce tactical water points!)
  for (const wz of stage.waterZones) {
    const bx = Math.round(wz.x);
    const by = Math.round(wz.y);
    const r = Math.round(wz.wetRadius * 0.88);

    // Subtle stone wet rim
    ctx.fillStyle = 'rgba(72, 168, 224, 0.16)';
    ctx.beginPath();
    ctx.arc(bx, by, wz.buffRadius, 0, Math.PI * 2);
    ctx.fill();

    // Ornate octagonal/circular marble basin rim
    ctx.fillStyle = '#141124';
    ctx.beginPath();
    ctx.arc(bx, by, r + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9aa6c4';
    ctx.beginPath();
    ctx.arc(bx, by, r + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d4ddf2';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, r, 0, Math.PI * 2);
    ctx.fill();

    // Clear sapphire basin water
    ctx.fillStyle = '#1b649c';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(8, r - 4), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3daee8';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, Math.max(5, r - 8), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b8f5ff';
    ctx.fillRect(bx - 5, by - 4, 5, 2);
    ctx.fillRect(bx + 2, by + 2, 3, 1);
  }

  // 4. Grand castle fortress perimeter walls with gilded trim
  const w = stage.wallThickness;
  ctx.fillStyle = '#1b172b';
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  ctx.fillStyle = '#3d345c';
  ctx.fillRect(0, 0, stage.width, w - 10);
  ctx.fillRect(0, stage.height - w + 6, stage.width, w - 6);
  ctx.fillRect(0, 0, w - 8, stage.height);
  ctx.fillRect(stage.width - w + 8, 0, w - 8, stage.height);

  ctx.fillStyle = '#c99c4a';
  ctx.fillRect(w - 2, w - 2, stage.width - w * 2 + 4, 2);
  ctx.fillRect(w - 2, stage.height - w, stage.width - w * 2 + 4, 2);
  ctx.fillRect(w - 2, w - 2, 2, stage.height - w * 2 + 4);
  ctx.fillRect(stage.width - w, w - 2, 2, stage.height - w * 2 + 4);

  return canvas;
}

function bakeIcePillar(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 36;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Crisp cold shadow beneath the ice obelisk
  ctx.fillStyle = 'rgba(10, 22, 44, 0.45)';
  ctx.fillRect(2, 38, 32, 10);

  // Outer silhouette outline
  ctx.fillStyle = '#0e1e38';
  ctx.fillRect(3, 6, 30, 36);
  ctx.fillRect(7, 2, 22, 6);
  ctx.fillRect(12, 0, 12, 3);

  // Deep sapphire ice base
  ctx.fillStyle = '#225994';
  ctx.fillRect(5, 8, 26, 32);
  ctx.fillRect(9, 4, 18, 6);

  // Translucent cerulean crystalline facets
  ctx.fillStyle = '#48a4e3';
  ctx.fillRect(6, 9, 14, 29);
  ctx.fillRect(10, 4, 11, 6);
  ctx.fillRect(21, 14, 8, 22);

  // Bright glacial highlights & crystalline shard bevels
  ctx.fillStyle = '#9be8ff';
  ctx.fillRect(7, 10, 6, 26);
  ctx.fillRect(11, 5, 6, 5);
  ctx.fillRect(14, 2, 6, 3);
  ctx.fillRect(22, 16, 3, 12);

  // Pure white specular ridge sparkles
  ctx.fillStyle = '#f2fcff';
  ctx.fillRect(8, 11, 2, 14);
  ctx.fillRect(13, 3, 3, 4);
  ctx.fillRect(23, 18, 2, 4);

  // Frosted snow-crusted pedestal base
  ctx.fillStyle = '#183459';
  ctx.fillRect(4, 35, 28, 6);
  ctx.fillStyle = '#bceeff';
  ctx.fillRect(5, 34, 26, 2);

  return c;
}

function bakeFrostRuinsFloor(stage: StageConfig): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = stage.width;
  canvas.height = stage.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rng = new SeededRng(stage.index * 7919 + 88);
  const tile = 20;

  // 1. Glacial pale-azure & deep frost-slate ruined flagstones
  for (let ty = 0; ty < stage.height; ty += tile) {
    for (let tx = 0; tx < stage.width; tx += tile) {
      const r = rng.next();
      ctx.fillStyle = r < 0.45 ? '#263854' : r < 0.80 ? '#2e4466' : '#1f2f47';
      ctx.fillRect(tx, ty, tile, tile);

      // Frosted grout seams
      ctx.fillStyle = '#162236';
      ctx.fillRect(tx, ty, tile, 1);
      ctx.fillRect(tx, ty, 1, tile);

      // Drifted pale snow patches & crystalline frost flecks
      if (rng.next() < 0.24) {
        ctx.fillStyle = '#476891';
        ctx.fillRect(tx + rng.int(2, 13), ty + rng.int(2, 13), 4, 2);
      }
      if (rng.next() < 0.14) {
        ctx.fillStyle = '#8cc9e8';
        ctx.fillRect(tx + rng.int(2, 15), ty + rng.int(2, 15), 2, 1);
      }
      if (rng.next() < 0.10) {
        // Jagged ice fissure across the slab
        const fx = tx + rng.int(3, 11);
        const fy = ty + rng.int(3, 11);
        ctx.fillStyle = '#142033';
        ctx.fillRect(fx, fy, 5, 1);
        ctx.fillRect(fx + 3, fy + 1, 3, 2);
      }
    }
  }

  // 2. Ancient Frost Wyrm Certification Arena Runic Circle in the center
  const cx = Math.round(stage.width / 2);
  const cy = Math.round(stage.height / 2);
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 214, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176, 236, 255, 0.34)';
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  // Eight glacial compass spokes radiating from center seal
  ctx.strokeStyle = 'rgba(120, 200, 248, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    ctx.lineTo(cx + Math.cos(a) * 132, cy + Math.sin(a) * 132);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Two steaming turquoise geothermal meltwater vents (active water sources unless Boss freezes one!)
  for (const wz of stage.waterZones) {
    const bx = Math.round(wz.x);
    const by = Math.round(wz.y);
    const r = Math.round(wz.wetRadius * 0.92);

    // Thawed dark basalt ring around the geothermal vent
    ctx.fillStyle = 'rgba(46, 184, 214, 0.18)';
    ctx.beginPath();
    ctx.arc(bx, by, wz.buffRadius, 0, Math.PI * 2);
    ctx.fill();

    // Jagged cracked glacier lip
    ctx.fillStyle = '#0e1b2e';
    ctx.beginPath();
    ctx.arc(bx, by, r + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#75b8db';
    ctx.beginPath();
    ctx.arc(bx, by, r + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c8f2ff';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, r + 1, 0, Math.PI * 2);
    ctx.fill();

    // Warm vibrant geothermal turquoise spring water
    ctx.fillStyle = '#116d8c';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(10, r - 3), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2dc4db';
    ctx.beginPath();
    ctx.arc(bx - 1, by - 1, Math.max(7, r - 7), 0, Math.PI * 2);
    ctx.fill();

    // Gleaming hot-spring shimmer highlights
    ctx.fillStyle = '#a8fff7';
    ctx.fillRect(bx - 7, by - 5, 7, 2);
    ctx.fillRect(bx + 2, by + 3, 5, 2);
  }

  // 4. Ancient glacier-encrusted fortress perimeter walls
  const w = stage.wallThickness;
  ctx.fillStyle = '#121d30';
  ctx.fillRect(0, 0, stage.width, w);
  ctx.fillRect(0, stage.height - w, stage.width, w);
  ctx.fillRect(0, 0, w, stage.height);
  ctx.fillRect(stage.width - w, 0, w, stage.height);

  // Frosted blue-granite battlements
  ctx.fillStyle = '#334d73';
  ctx.fillRect(0, 0, stage.width, w - 10);
  ctx.fillRect(0, stage.height - w + 6, stage.width, w - 6);
  ctx.fillRect(0, 0, w - 8, stage.height);
  ctx.fillRect(stage.width - w + 8, 0, w - 8, stage.height);

  // Snow-capped crystalline rim blocks
  ctx.fillStyle = '#a8def7';
  for (let x = 6; x < stage.width - 14; x += 28) {
    ctx.fillRect(x, 4, 18, 5);
    ctx.fillRect(x + 4, stage.height - w + 10, 18, 5);
  }
  for (let y = w; y < stage.height - w; y += 26) {
    ctx.fillRect(4, y + 3, 15, 14);
    ctx.fillRect(stage.width - w + 13, y + 3, 15, 14);
  }

  ctx.strokeStyle = '#6ec8f2';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 1, w - 1, stage.width - w * 2 + 2, stage.height - w * 2 + 2);

  return canvas;
}

const mapCache = new Map<string, BakedStageMap>();

export function getBakedStageMap(stage: StageConfig): BakedStageMap {
  const existing = mapCache.get(stage.id);
  if (existing) return existing;

  const isForest =
    stage.theme === 'creek_woods_day' ||
    stage.theme === 'creek_woods_dusk' ||
    stage.theme === 'exam_forest';
  const isAqueduct = stage.theme === 'aqueduct_ruins';
  const isCanyon = stage.theme === 'canyon_day' || stage.theme === 'broken_barrier';
  const isDryRiverbed = stage.theme === 'dry_riverbed';
  const isFortress = stage.theme === 'fortress_hall';
  const isFrostRuins = stage.theme === 'frost_ruins';
  const courtyardTheme =
    stage.theme === 'courtyard_dusk' ? COURTYARD_THEMES.courtyard_dusk : COURTYARD_THEMES.courtyard_day;
  const forestTheme =
    stage.theme === 'exam_forest'
      ? FOREST_THEMES.exam_forest
      : stage.theme === 'creek_woods_dusk'
        ? FOREST_THEMES.creek_woods_dusk
        : FOREST_THEMES.creek_woods_day;

  const baked: BakedStageMap = {
    stageId: stage.id,
    floorCanvas: isFrostRuins
      ? bakeFrostRuinsFloor(stage)
      : isFortress
        ? bakeFortressFloor(stage)
        : isDryRiverbed
          ? bakeDryRiverbedFloor(stage)
          : isCanyon
            ? bakeCanyonFloor(stage)
            : isAqueduct
              ? bakeAqueductFloor(stage)
              : isForest
                ? bakeForestFloor(stage, forestTheme)
                : bakeCourtyardFloor(stage, courtyardTheme),
    pillarSprite: isFortress ? bakeFortressPillar() : bakePillar(courtyardTheme),
    icePillarSprite: bakeIcePillar(),
    crateSprite: bakeCrate(),
    treeSprite: bakeForestTree(forestTheme),
    boulderSprite: isDryRiverbed
      ? bakeRiverBoulder()
      : isCanyon
        ? bakeCanyonBoulder()
        : bakeMossyBoulder(forestTheme),
    brazierFrames: [bakeBrazierFrame(0), bakeBrazierFrame(1)],
    fountainFrames: [
      bakeFountainFrame(0, courtyardTheme),
      bakeFountainFrame(1, courtyardTheme),
      bakeFountainFrame(2, courtyardTheme),
    ],
  };
  mapCache.set(stage.id, baked);
  return baked;
}

export function getObstacleSortY(obs: ObstacleDef): number {
  if (obs.shape === 'rect' && obs.h) {
    return obs.y + obs.h / 2;
  }
  if (obs.kind === 'tree') {
    return obs.y + (obs.r ?? 16) * 0.7;
  }
  return obs.y + (obs.r ?? 0) * 0.4;
}
