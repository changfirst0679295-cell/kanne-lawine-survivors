import { CHARACTERS, getBossManaExhaustion } from '@shared/config/characters.js';
import { STAGES, INITIAL_STAGE_ID } from '@shared/config/stages.js';
import type {
  DynamicWallState,
  EnemyState,
  ObstacleDef,
  PlayerState,
  RiverPathDef,
  RoomSnapshot,
  SimEvent,
  StageConfig,
  SupplyCrateState,
} from '@shared/types.js';
import { PALETTE } from '../art/palette.js';
import { getSpriteAtlas, type SpriteAtlas } from '../art/sprites.js';
import { getBakedStageMap, getObstacleSortY } from '../art/tilemap.js';
import { getCanvasText, getLocale } from '../i18n.js';

export const VIEW_W = 480;
export const VIEW_H = 270;

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface RingWaveFx {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  bold: boolean;
  ttl: number;
  maxTtl: number;
}

interface DrawItem {
  sortY: number;
  draw: () => void;
}

/**
 * Low-resolution (480x270) integer-scaled Canvas 2D pixel renderer.
 * Consumes authoritative RoomSnapshots + SimEvents and keeps all visual FX
 * strictly client-side so network bandwidth stays tiny in 2P co-op.
 */
export class GameCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly atlas: SpriteAtlas;

  private camX = 240;
  private camY = 185;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private hurtFlashTimer = 0;
  private lowHpBlend = 0;
  private prevBarrierBroken = false;
  private barrierFlashTimer = 0;
  private visualTime = 0;
  private lastProcessedTick = -1;
  private lastSnapTimeMs = 0;
  private lastSnapStageId = '';
  private lastSnapPhase = '';
  private localInputDx = 0;
  private localInputDy = 0;
  private smoothedPos = new Map<string, { x: number; y: number }>();

  private particles: PixelParticle[] = [];
  private rings: RingWaveFx[] = [];
  private texts: FloatingText[] = [];
  private overheadLayer: HTMLDivElement | null = null;
  private overheadTags = new Map<string, { el: HTMLDivElement; text: string; cls: string }>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.atlas = getSpriteAtlas();

    const parent = canvas.parentElement;
    if (parent && typeof document !== 'undefined') {
      const layer = document.createElement('div');
      layer.className = 'overhead-tags-layer';
      parent.insertBefore(layer, canvas.nextSibling);
      this.overheadLayer = layer;
    }
  }

  public setLocalInput(dx: number, dy: number): void {
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      this.localInputDx = dx / len;
      this.localInputDy = dy / len;
    } else if (len < 0.01) {
      this.localInputDx = 0;
      this.localInputDy = 0;
    } else {
      this.localInputDx = dx;
      this.localInputDy = dy;
    }
  }

  public ingestSnapshot(snapshot: RoomSnapshot, localPlayerId?: string): void {
    const stageChanged =
      snapshot.stageId !== this.lastSnapStageId || snapshot.phase !== this.lastSnapPhase;
    this.lastSnapStageId = snapshot.stageId;
    this.lastSnapPhase = snapshot.phase;
    this.lastSnapTimeMs = performance.now();

    if (stageChanged || snapshot.phase !== 'PLAYING') {
      this.smoothedPos.clear();
      this.prevBarrierBroken = false;
      this.barrierFlashTimer = 0;
    }

    if (snapshot.tick === this.lastProcessedTick && !stageChanged) return;
    this.lastProcessedTick = snapshot.tick;

    if (snapshot.phase !== 'PLAYING') {
      this.texts = [];
      this.rings = [];
      this.particles = [];
      this.hurtFlashTimer = 0;
      this.lowHpBlend = 0;
      this.prevBarrierBroken = false;
      this.barrierFlashTimer = 0;
      return;
    }

    if (!this.prevBarrierBroken && snapshot.barrierBroken) {
      this.barrierFlashTimer = 0.72;
      this.triggerShake(0.38, 3.6);
    }
    this.prevBarrierBroken = snapshot.barrierBroken;

    for (const ev of snapshot.events) {
      this.handleSimEvent(ev, localPlayerId);
    }
  }

  private handleSimEvent(ev: SimEvent, localPlayerId?: string): void {
    switch (ev.type) {
      case 'damage': {
        const color = ev.isShieldHit
          ? ev.isShatter
            ? '#fff29c'
            : '#f5be52'
          : ev.isShatter
            ? '#ffe873'
            : ev.element === 'ice'
              ? '#a6ecff'
              : ev.element === 'water'
                ? '#59d6ff'
                : '#fff3c4';
        const label = ev.isShieldHit
          ? `🛡 ${ev.amount}`
          : ev.isFreeze
            ? getCanvasText('freeze', ev.amount)
            : ev.isShatter
              ? getCanvasText('shatter', ev.amount)
              : `${ev.amount}`;
        this.spawnText(ev.x, ev.y, label, color, ev.isCrit || ev.isShatter || Boolean(ev.isShieldHit));

        if (ev.isShieldHit) {
          this.burstParticles(ev.x, ev.y, 5, '#e6a840', 54, 0.28);
        } else if (ev.element === 'water') {
          this.burstParticles(ev.x, ev.y, 4, '#59d6ff', 42, 0.28);
        } else if (ev.element === 'ice') {
          this.burstParticles(ev.x, ev.y, 4, '#c4f4ff', 48, 0.28);
        }
        break;
      }

      case 'skill_cast': {
        if (ev.skillId === 'frost_nova' && ev.radius) {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: ev.radius,
            color: '#9ee8ff',
            ttl: 0.34,
            maxTtl: 0.34,
          });
          this.burstParticles(ev.x, ev.y, 12, '#d9f8ff', 80, 0.36);
        } else if (ev.skillId === 'tidal_orb' && ev.radius) {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: ev.radius,
            color: '#4cd8ff',
            ttl: 0.34,
            maxTtl: 0.34,
          });
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: Math.round(ev.radius * 0.65),
            color: '#c2f6ff',
            ttl: 0.24,
            maxTtl: 0.24,
          });
          this.burstParticles(ev.x, ev.y, 16, '#6ae0ff', 100, 0.42);
        } else if (ev.skillId === 'icicle_drop' && ev.radius) {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: ev.radius,
            color: '#bdf2ff',
            ttl: 0.28,
            maxTtl: 0.28,
          });
          this.burstParticles(ev.x, ev.y, 14, '#8ad8ff', 95, 0.4);
        } else if (ev.skillId === 'defense_barrier') {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 28,
            color: '#8ce3ff',
            ttl: 0.28,
            maxTtl: 0.28,
          });
        }
        break;
      }

      case 'freeze': {
        this.burstParticles(ev.x, ev.y, 7, '#d4f8ff', 50, 0.35);
        break;
      }

      case 'shatter': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: ev.radius,
          color: '#d4f8ff',
          ttl: 0.24,
          maxTtl: 0.24,
        });
        this.burstParticles(ev.x, ev.y, 10, '#8ad8ff', 85, 0.34);
        break;
      }

      case 'enemy_death': {
        const isBossDeath =
          ev.enemyType === 'boss_aqueduct' ||
          ev.enemyType === 'boss_frost_wyrm' ||
          ev.enemyType === 'boss_earth_mage';
        const isFrostCore = ev.enemyType === 'frost_core';
        const count = isBossDeath ? 36 : isFrostCore ? 18 : ev.isElite ? 22 : 7;
        const color =
          ev.enemyType === 'slime'
            ? PALETTE.slimeMid
            : ev.enemyType === 'mana_bird'
              ? PALETTE.birdLight
              : ev.enemyType === 'aqueduct_wisp'
                ? '#80f2ff'
                : ev.enemyType === 'rock_beetle'
                  ? '#c9986b'
                  : ev.enemyType === 'canyon_hawk'
                    ? '#eb9446'
                    : ev.enemyType === 'swamp_toad'
                      ? '#7ef558'
                      : ev.enemyType === 'phantom_eye'
                        ? '#e67aff'
                        : ev.enemyType === 'obsidian_golem'
                          ? '#9b72ff'
                          : isFrostCore
                            ? '#9bf2ff'
                            : ev.enemyType === 'boss_earth_mage'
                              ? '#ffba59'
                              : isBossDeath
                                ? '#78eeff'
                                : ev.isElite
                                  ? PALETTE.eliteGold
                                  : PALETTE.golemLight;
        this.burstParticles(
          ev.x,
          ev.y,
          count,
          color,
          isBossDeath ? 120 : isFrostCore ? 92 : ev.isElite ? 95 : 55,
          isBossDeath ? 0.8 : isFrostCore ? 0.5 : ev.isElite ? 0.55 : 0.32,
        );
        if (isFrostCore) {
          this.burstParticles(ev.x, ev.y, 10, '#ffe573', 75, 0.45);
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 44,
            color: '#9bf2ff',
            ttl: 0.36,
            maxTtl: 0.36,
          });
          this.spawnText(ev.x, ev.y - 16, getCanvasText('core_shattered'), '#9bf2ff', true);
          this.triggerShake(0.18, 2.5);
        } else if (isBossDeath) {
          this.burstParticles(ev.x, ev.y, 24, '#ffe573', 105, 0.72);
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 96,
            color: '#ffe573',
            ttl: 0.65,
            maxTtl: 0.65,
          });
          this.triggerShake(0.45, 4.5);
        } else if (ev.isElite) {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 56,
            color: '#ffd966',
            ttl: 0.42,
            maxTtl: 0.42,
          });
          this.triggerShake(0.25, 3);
        }
        break;
      }

      case 'level_up': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: 46,
          color: '#ffe573',
          ttl: 0.45,
          maxTtl: 0.45,
        });
        this.burstParticles(ev.x, ev.y, 16, '#ffe573', 75, 0.52);
        this.spawnText(ev.x, ev.y - 18, `LV UP!`, '#ffe97a', true);
        break;
      }

      case 'player_hurt': {
        if (ev.blocked) {
          this.rings.push({
            x: ev.x,
            y: ev.y,
            maxRadius: 48,
            color: '#88e3ff',
            ttl: 0.32,
            maxTtl: 0.32,
          });
          this.spawnText(ev.x, ev.y - 16, getCanvasText('barrier_block'), '#8be6ff', true);
        } else {
          this.burstParticles(ev.x, ev.y, 8, '#ff6b7b', 65, 0.3);
          this.spawnText(ev.x, ev.y - 14, `-${ev.amount}`, '#ff6b7b', true);
          const isLocalHurt = !localPlayerId || ev.playerId === localPlayerId;
          if (isLocalHurt) {
            this.triggerShake(0.16, 2.5);
            this.hurtFlashTimer = Math.max(this.hurtFlashTimer, 0.22);
          }
        }
        break;
      }

      case 'pickup': {
        if (ev.kind === 'herb') {
          this.burstParticles(ev.x, ev.y, 8, PALETTE.herbGreen, 45, 0.35);
          this.spawnText(ev.x, ev.y - 14, `+${ev.value} HP`, '#6eff9c', true);
        }
        break;
      }

      case 'supply_spawn': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: 42,
          color: '#ffe573',
          ttl: 0.55,
          maxTtl: 0.55,
        });
        break;
      }

      case 'supply_collect': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: 52,
          color: '#ffe573',
          ttl: 0.45,
          maxTtl: 0.45,
        });
        this.burstParticles(ev.x, ev.y, 18, '#ffe573', 85, 0.5);
        this.spawnText(ev.x, ev.y - 16, getCanvasText('supply_rush'), '#ffe97a', true);
        break;
      }

      case 'hazard_detonate': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: ev.radius,
          color: '#ff5c72',
          ttl: 0.32,
          maxTtl: 0.32,
        });
        this.burstParticles(ev.x, ev.y, 12, '#ff7866', 85, 0.36);
        this.triggerShake(0.11, 1.8);
        break;
      }

      case 'boss_stun': {
        this.rings.push({
          x: ev.x,
          y: ev.y,
          maxRadius: 64,
          color: '#ffe573',
          ttl: 0.48,
          maxTtl: 0.48,
        });
        this.burstParticles(ev.x, ev.y, 20, '#ffe875', 95, 0.55);
        this.spawnText(ev.x, ev.y - 24, getCanvasText('guard_break'), '#ffe97a', true);
        this.triggerShake(0.24, 3.2);
        break;
      }

      default:
        break;
    }
  }

  private triggerShake(duration: number, magnitude: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  private burstParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    maxSpeed: number,
    life: number,
  ): void {
    if (this.particles.length > 260) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = maxSpeed * (0.4 + Math.random() * 0.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() < 0.35 ? 3 : 2,
        color,
        ttl: life * (0.7 + Math.random() * 0.35),
        maxTtl: life,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, bold: boolean): void {
    if (this.texts.length > 48) {
      this.texts.shift();
    }
    this.texts.push({
      x,
      y,
      vy: -24,
      text,
      color,
      bold,
      ttl: bold ? 0.85 : 0.62,
      maxTtl: bold ? 0.85 : 0.62,
    });
  }

  public render(snapshot: RoomSnapshot | null, localPlayerId: string, dtSec: number): void {
    this.visualTime += dtSec;
    this.updateClientFx(dtSec);

    const isEndingScene =
      snapshot?.phase === 'VICTORY' ||
      (snapshot?.phase === 'CUTSCENE' && snapshot.cutscene?.scriptId === 'clear_exam_finale');
    if (isEndingScene) {
      this.hideOverheadTags();
      this.renderEndingSunsetScene(this.ctx);
      return;
    }

    const stage = STAGES[snapshot?.stageId ?? INITIAL_STAGE_ID] ?? STAGES[INITIAL_STAGE_ID];
    const baked = getBakedStageMap(stage);

    const snapAgeSec =
      snapshot && snapshot.phase === 'PLAYING'
        ? Math.min(0.055, Math.max(0, (performance.now() - this.lastSnapTimeMs) / 1000))
        : 0;
    if (snapshot && snapshot.phase === 'PLAYING') {
      this.updateSmoothedPositions(snapshot, stage, localPlayerId, dtSec, snapAgeSec);
    }

    // Camera target: track smoothed/predicted local player in battle, or center on fountain in menus
    const localPlayer = snapshot?.players.find((p) => p.id === localPlayerId) ?? snapshot?.players[0];
    let targetCamX = stage.width / 2 - VIEW_W / 2;
    let targetCamY = stage.height / 2 - VIEW_H / 2;

    if (snapshot && snapshot.phase === 'PLAYING' && localPlayer) {
      const lpPos = this.smoothedPos.get(`p:${localPlayer.id}`) ?? localPlayer;
      targetCamX = lpPos.x - VIEW_W / 2;
      targetCamY = lpPos.y - VIEW_H / 2;
    } else {
      // Gentle scenic drift around central courtyard fountain in lobby/cutscene/prep
      targetCamX += Math.sin(this.visualTime * 0.25) * 28;
      targetCamY += Math.cos(this.visualTime * 0.2) * 18;
    }

    targetCamX = Math.max(0, Math.min(stage.width - VIEW_W, targetCamX));
    targetCamY = Math.max(0, Math.min(stage.height - VIEW_H, targetCamY));

    const lerp = Math.min(1, dtSec * 9);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      shakeX = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude);
      shakeY = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude);
    }

    const ox = -Math.round(this.camX) + shakeX;
    const oy = -Math.round(this.camY) + shakeY;

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#151421';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.translate(ox, oy);

    // 1. Pre-baked courtyard ground & walls
    ctx.drawImage(baked.floorCanvas, 0, 0);

    // 2. Shimmering Academy Exam Magic Barrier along inner perimeter
    this.drawMagicBarrierPerimeter(ctx, stage.width, stage.height, stage.wallThickness);

    // 3. Fountain water source pulse ring, frozen geothermal ice caps, river sparkles & aqueduct flood surge!
    for (const wz of stage.waterZones) {
      if (snapshot?.frozenWaterZoneId === wz.id) {
        this.drawFrozenWaterCap(ctx, wz.x, wz.y, wz.wetRadius);
      } else {
        this.drawWaterZonePulse(ctx, wz.x, wz.y, wz.buffRadius, wz.wetRadius);
      }
    }
    if (stage.riverPaths) {
      for (const rv of stage.riverPaths) {
        this.drawRiverFlowFx(ctx, rv);
      }
    }
    if (snapshot?.floodActive) {
      this.drawFloodSurgeFloor(ctx, stage);
    }
    if (snapshot?.barrierBroken) {
      this.drawRainstormFloor(ctx, stage, snapshot.rainSurge);
    }

    // 4. Giant water orb targets, icicle warnings, enemy telegraphs, pickups & supply crates
    if (snapshot) {
      for (const wo of snapshot.waterOrbs) {
        this.drawWaterOrbWarning(ctx, wo.x, wo.y, wo.radius, 1 - wo.delay / wo.maxDelay, wo.empowered);
      }

      for (const ic of snapshot.icicles) {
        this.drawIcicleWarning(ctx, ic.x, ic.y, ic.radius, 1 - ic.delay / ic.maxDelay);
      }

      // Boss ground shockwave danger zones (clear pulsing red rings before detonation!)
      for (const hz of snapshot.hazardZones) {
        this.drawHazardWarning(ctx, hz.x, hz.y, hz.radius, 1 - hz.delay / hz.maxDelay);
      }

      // Stage 10 Earth Mage rising earth wall rumble telegraphs!
      for (const dw of snapshot.dynamicWalls) {
        if (dw.delay > 0) {
          this.drawDynamicWallWarning(ctx, dw);
        }
      }

      // Bubbling toxic Swamp Toad acid pools & Frost Wyrm chilling frost trails!
      for (const ap of snapshot.acidPools) {
        this.drawAcidPool(ctx, ap.x, ap.y, ap.radius, ap.ttl / ap.maxTtl, ap.id, ap.variant === 'frost');
      }

      // Clear red/spectral ground telegraph lines & Frost Wyrm crystal energy tethers!
      if (snapshot.phase === 'PLAYING') {
        this.drawFrostChannelTethers(ctx, snapshot);
        for (const enemy of snapshot.enemies) {
          if (enemy.telegraphTimer > 0) {
            this.drawEnemyTelegraph(ctx, enemy);
          }
        }
      }

      // Pickups (bobbing crystals & herbs; golden glow burst during Boss Victory OR End-of-Stage Sweep!)
      for (const pk of snapshot.pickups) {
        const sprite = this.atlas.pickups[pk.kind];
        const bob = Math.round(Math.sin(this.visualTime * 5 + pk.id) * 1.5);
        if (
          (snapshot.bossVictoryActive && pk.kind === 'xp_large') ||
          (snapshot.stageSweepActive && pk.kind !== 'herb')
        ) {
          ctx.save();
          ctx.strokeStyle = snapshot.bossVictoryActive
            ? 'rgba(255, 232, 118, 0.88)'
            : 'rgba(130, 240, 255, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(Math.round(pk.x), Math.round(pk.y + bob), 6.5 + Math.sin(this.visualTime * 12 + pk.id) * 1.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = PALETTE.shadow;
        ctx.fillRect(Math.round(pk.x - 3), Math.round(pk.y + 3), 6, 2);
        ctx.drawImage(
          sprite,
          Math.round(pk.x - sprite.width / 2),
          Math.round(pk.y - sprite.height / 2 + bob),
        );
      }

      // Pulsing golden Academy Supply Crates!
      for (const crate of snapshot.supplyCrates) {
        this.drawSupplyCrate(ctx, crate);
      }
    }

    // 5. Y-sorted ground entities (obstacles, ground enemies, players) + separate aerial layer above obstacles!
    const drawList: DrawItem[] = [];
    const airborneList: DrawItem[] = [];

    for (const obs of stage.obstacles) {
      drawList.push({
        sortY: getObstacleSortY(obs),
        draw: () => this.drawObstacle(ctx, obs, baked, stage.theme),
      });
    }
    if (snapshot) {
      for (const dw of snapshot.dynamicWalls) {
        if (dw.delay <= 0) {
          drawList.push({
            sortY: dw.y + dw.h / 2,
            draw: () => this.drawDynamicEarthWall(ctx, dw),
          });
        }
      }
    }

    if (snapshot && (snapshot.phase === 'PLAYING' || snapshot.phase === 'CUTSCENE')) {
      for (const enemy of snapshot.enemies) {
        const pos = this.smoothedPos.get(`e:${enemy.id}`);
        const drawEn = pos ? { ...enemy, x: pos.x, y: pos.y } : enemy;
        const item: DrawItem = {
          sortY: drawEn.y + drawEn.radius * 0.5,
          draw: () => this.drawEnemy(ctx, drawEn),
        };
        if (this.isAirborneEnemy(drawEn)) {
          airborneList.push(item);
        } else {
          drawList.push(item);
        }
      }

      const showPlayerTag = snapshot.players.length > 1;
      const exhaustTier = snapshot.bossActive
        ? getBossManaExhaustion(snapshot.bossElapsedSec).tier
        : 0;
      for (const player of snapshot.players) {
        const pos = this.smoothedPos.get(`p:${player.id}`);
        const isLocal = player.id === localPlayerId;
        const predFacing: -1 | 1 =
          isLocal &&
          snapshot.mode === 'coop' &&
          !player.downed &&
          exhaustTier < 3 &&
          Math.abs(this.localInputDx) > 0.05
            ? this.localInputDx < 0
              ? -1
              : 1
            : player.facing;
        const drawPl = pos ? { ...player, x: pos.x, y: pos.y, facing: predFacing } : player;
        drawList.push({
          sortY: drawPl.y + 8,
          draw: () => this.drawPlayer(ctx, drawPl, showPlayerTag, isLocal, exhaustTier),
        });
      }
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) {
      item.draw();
    }

    // Draw airborne / swooping enemies above all ground obstacles so they never vanish under walls/fountains
    if (airborneList.length > 0) {
      airborneList.sort((a, b) => a.sortY - b.sortY);
      for (const item of airborneList) {
        item.draw();
      }
    }

    // 6. Combat projectiles, enemy rune orbs, orbits, Zoltraak beams, crashing water orbs & falling icicles
    if (snapshot && snapshot.phase === 'PLAYING') {
      this.drawBeams(ctx, snapshot);
      this.drawOrbitOrbs(ctx, snapshot);
      this.drawProjectiles(ctx, snapshot, snapAgeSec);
      this.drawEnemyProjectiles(ctx, snapshot, snapAgeSec);
      this.drawFallingWaterOrbs(ctx, snapshot);
      this.drawFallingIcicles(ctx, snapshot);
    }

    // 7. Ring FX, pixel particles, floating damage numbers
    this.drawRings(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    ctx.restore();

    // Subtle dusk vignette, heavy storm-cloud overcast shade under the rainless dome, OR pouring rainstorm!
    if (stage.theme === 'courtyard_dusk' || stage.theme === 'creek_woods_dusk') {
      ctx.fillStyle = 'rgba(34, 14, 48, 0.16)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (stage.theme === 'exam_forest') {
      // Heavy storm clouds pressing outside the pale sky barrier -> gloomy overcast shade
      ctx.fillStyle = 'rgba(14, 24, 44, 0.22)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const domePulse = 0.14 + Math.sin(this.visualTime * 2.2) * 0.04;
      ctx.fillStyle = `rgba(210, 236, 252, ${domePulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, 2);
    } else if (stage.theme === 'broken_barrier' && !snapshot?.barrierBroken) {
      // Oppressive storm-cloud gloom inside the bone-dry stone gorge before the barrier shatters!
      ctx.fillStyle = 'rgba(12, 20, 38, 0.30)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const domePulse = 0.12 + Math.sin(this.visualTime * 2.5) * 0.04;
      ctx.fillStyle = `rgba(205, 232, 248, ${domePulse.toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, 2);
    }
    if (snapshot?.barrierBroken) {
      this.drawRainstormOverlay(ctx, snapshot.rainSurge);
    }
    if (this.barrierFlashTimer > 0) {
      this.drawBarrierShatterFlash(ctx);
    }

    // Screen-space local damage flash + single-stage low-HP (<= 30%) crimson edge vignette (center stays 100% clear)
    const isLowHp =
      Boolean(
        snapshot &&
          snapshot.phase === 'PLAYING' &&
          localPlayer &&
          !localPlayer.downed &&
          localPlayer.maxHp > 0 &&
          localPlayer.hp / localPlayer.maxHp <= 0.3,
      );
    const targetLowBlend = isLowHp ? 1 : 0;
    this.lowHpBlend += (targetLowBlend - this.lowHpBlend) * Math.min(1, dtSec * 6.5);
    if (this.lowHpBlend > 0.01 || this.hurtFlashTimer > 0) {
      this.drawDamageAndLowHpOverlay(ctx);
    }

    // Screen-space tactical overlays during combat: Off-screen pointers, Pixel Minimap & crisp HD overhead player tags!
    if (snapshot && snapshot.phase === 'PLAYING') {
      this.drawOffscreenPointers(ctx, snapshot, Math.round(this.camX), Math.round(this.camY), localPlayerId);
      this.drawMinimap(ctx, snapshot, stage, localPlayerId);
      const exhaustTier = snapshot.bossActive
        ? getBossManaExhaustion(snapshot.bossElapsedSec).tier
        : 0;
      this.syncOverheadTags(snapshot, localPlayerId, ox, oy, exhaustTier);
    } else {
      this.hideOverheadTags();
    }
  }

  private hideOverheadTags(): void {
    for (const entry of this.overheadTags.values()) {
      if (!entry.el.classList.contains('hidden')) {
        entry.el.classList.add('hidden');
      }
    }
  }

  private syncOverheadTags(
    snapshot: RoomSnapshot,
    localPlayerId: string,
    ox: number,
    oy: number,
    exhaustTier: number,
  ): void {
    if (!this.overheadLayer) return;
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    if (cw <= 0 || ch <= 0) {
      this.hideOverheadTags();
      return;
    }
    const scale = Math.min(cw / VIEW_W, ch / VIEW_H);
    const offsetX = (cw - VIEW_W * scale) * 0.5;
    const offsetY = (ch - VIEW_H * scale) * 0.5;
    const showNameTag = snapshot.players.length > 1;
    const seenIds = new Set<string>();

    for (const player of snapshot.players) {
      let text = '';
      let variant = '';
      const isLocal = player.id === localPlayerId;
      if (player.downed) {
        text =
          player.reviveProgress > 0
            ? getCanvasText('revive', Math.round(player.reviveProgress * 100))
            : getCanvasText('downed');
        variant = player.reviveProgress > 0 ? 'is-reviving' : 'is-downed';
      } else if (exhaustTier >= 3) {
        text = getCanvasText('paralyzed');
        variant = 'is-paralyzed';
      } else if (showNameTag) {
        text = player.name.slice(0, 12);
        variant = isLocal ? 'is-local' : player.characterId === 'kanne' ? 'is-kanne' : 'is-lawine';
      }

      if (!text) continue;
      const pos = this.smoothedPos.get(`p:${player.id}`) ?? player;
      const vx = Math.round(pos.x) + ox;
      const vy = Math.round(pos.y) - 18 + oy;
      if (vx < -14 || vx > VIEW_W + 14 || vy < -14 || vy > VIEW_H + 14) continue;

      seenIds.add(player.id);
      let entry = this.overheadTags.get(player.id);
      if (!entry) {
        const el = document.createElement('div');
        el.className = 'overhead-tag';
        this.overheadLayer.appendChild(el);
        entry = { el, text: '', cls: '' };
        this.overheadTags.set(player.id, entry);
      }

      const nextCls = `overhead-tag ${variant}`;
      if (entry.cls !== nextCls) {
        entry.cls = nextCls;
        entry.el.className = nextCls;
      } else if (entry.el.classList.contains('hidden')) {
        entry.el.classList.remove('hidden');
      }
      if (entry.text !== text) {
        entry.text = text;
        entry.el.textContent = text;
      }

      const sx = offsetX + vx * scale;
      const sy = offsetY + vy * scale;
      entry.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }

    for (const [id, entry] of this.overheadTags.entries()) {
      if (!seenIds.has(id) && !entry.el.classList.contains('hidden')) {
        entry.el.classList.add('hidden');
      }
    }
  }

  private isAirborneEnemy(enemy: EnemyState): boolean {
    return (
      enemy.type === 'mana_bird' ||
      enemy.type === 'aqueduct_wisp' ||
      enemy.type === 'canyon_hawk' ||
      enemy.type === 'phantom_eye' ||
      enemy.type === 'boss_frost_wyrm'
    );
  }

  private renderEndingSunsetScene(ctx: CanvasRenderingContext2D): void {
    const t = this.visualTime;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Stepped retro JRPG sunset sky gradient ("Clear Skies Over Äußerst")
    const skyBands: Array<[number, number, string]> = [
      [0, 30, '#1c284d'],
      [30, 28, '#323863'],
      [58, 28, '#5e4973'],
      [86, 26, '#9c5f68'],
      [112, 24, '#d47f5d'],
      [136, 22, '#f0ad6b'],
      [158, 22, '#ffe099'],
    ];
    for (const [y, h, color] of skyBands) {
      ctx.fillStyle = color;
      ctx.fillRect(0, y, VIEW_W, h);
    }

    // 2. Warm setting sun & concentric pixel glow halo over the distant ridge
    const sunX = 240;
    const sunY = 158;
    ctx.fillStyle = 'rgba(255, 232, 162, 0.22)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54 + Math.sin(t * 1.4) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 198, 0.42)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 17, 0, Math.PI * 2);
    ctx.fill();

    // 3. Parting dark storm clouds drifting gently out toward both edges
    const drawCloud = (cx: number, cy: number, w: number, h: number, tint: string) => {
      ctx.fillStyle = tint;
      ctx.fillRect(Math.round(cx), Math.round(cy), w, h);
      ctx.fillRect(Math.round(cx + 8), Math.round(cy - 4), Math.max(12, w - 16), 4);
      ctx.fillRect(Math.round(cx + 4), Math.round(cy + h), Math.max(10, w - 10), 2);
    };
    const drift = Math.sin(t * 0.25) * 10;
    drawCloud(18 - drift, 26, 86, 12, 'rgba(34, 42, 74, 0.65)');
    drawCloud(64 - drift * 0.6, 46, 62, 9, 'rgba(62, 56, 88, 0.55)');
    drawCloud(366 + drift, 22, 92, 13, 'rgba(34, 42, 74, 0.65)');
    drawCloud(338 + drift * 0.7, 44, 68, 9, 'rgba(72, 60, 92, 0.52)');

    // 4. Distant misty pine ridge + Äußerst magic city spires silhouette
    ctx.fillStyle = '#3d3c59';
    ctx.beginPath();
    ctx.moveTo(0, 178);
    ctx.lineTo(48, 152);
    ctx.lineTo(106, 166);
    ctx.lineTo(164, 146);
    ctx.lineTo(222, 162);
    ctx.lineTo(268, 160);
    ctx.lineTo(324, 144);
    ctx.lineTo(392, 164);
    ctx.lineTo(446, 148);
    ctx.lineTo(VIEW_W, 162);
    ctx.lineTo(VIEW_W, 192);
    ctx.lineTo(0, 192);
    ctx.closePath();
    ctx.fill();

    // Silhouetted distant Äußerst towers catching sunset light along center-right horizon
    ctx.fillStyle = '#2d2b45';
    ctx.fillRect(284, 138, 10, 26);
    ctx.fillRect(287, 128, 4, 10);
    ctx.fillRect(298, 144, 14, 20);
    ctx.fillRect(302, 134, 6, 10);
    ctx.fillRect(316, 147, 9, 17);
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(288, 143, 2, 2);
    ctx.fillRect(304, 148, 2, 2);

    // 5. Shimmering rain-flooded valley lake reflecting the golden sunset
    ctx.fillStyle = '#3b4a6e';
    ctx.fillRect(0, 176, VIEW_W, 34);
    ctx.fillStyle = '#806378';
    ctx.fillRect(0, 176, VIEW_W, 10);
    // Sun reflection ribbons shimmering across the water
    for (let r = 0; r < 6; r++) {
      const rw = 44 - r * 5 + Math.round(Math.sin(t * 2.8 + r * 1.3) * 4);
      const ry = 179 + r * 4;
      ctx.fillStyle = r < 2 ? '#ffe599' : '#f2ae6b';
      ctx.fillRect(Math.round(sunX - rw / 2), ry, rw, 2);
    }

    // 6. Rain-slicked stone gorge overlook foreground terrace + shimmering puddles
    ctx.fillStyle = '#242536';
    ctx.fillRect(0, 208, VIEW_W, 62);
    ctx.fillStyle = '#34364a';
    ctx.fillRect(0, 210, VIEW_W, 12);
    ctx.fillStyle = '#4e4d63';
    ctx.fillRect(0, 210, VIEW_W, 2);

    // Reflecting sunset puddles on the wet stone terrace
    const puddles: Array<[number, number, number, number]> = [
      [108, 238, 42, 7],
      [240, 246, 54, 8],
      [372, 236, 44, 7],
    ];
    for (let i = 0; i < puddles.length; i++) {
      const [px, py, rx, ry] = puddles[i];
      ctx.fillStyle = '#334d73';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 216, 134, 0.55)';
      const glintX = Math.round(px - rx * 0.35 + Math.sin(t * 2.2 + i) * 3);
      ctx.fillRect(glintX, py - 1, Math.round(rx * 0.65), 2);
    }

    // 7. Kanne & Lawine pixel sprites standing side-by-side with the golden Stille birdcage!
    const bobK = Math.round(Math.sin(t * 2.6) * 0.6);
    const bobL = Math.round(Math.sin(t * 2.6 + 1.2) * 0.6);
    const kx = 216;
    const lx = 264;
    const baseY = 228;

    // Ground shadows
    ctx.fillStyle = 'rgba(10, 12, 22, 0.52)';
    ctx.beginPath();
    ctx.ellipse(kx, baseY + 1, 8, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(lx, baseY + 1, 8, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(240, baseY + 3, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const kSprite = this.atlas.characters.kanne.right[0];
    const lSprite = this.atlas.characters.lawine.left[0];
    ctx.drawImage(kSprite, Math.round(kx - kSprite.width / 2), Math.round(baseY - kSprite.height + 2 + bobK));
    ctx.drawImage(lSprite, Math.round(lx - lSprite.width / 2), Math.round(baseY - lSprite.height + 2 + bobL));

    // Cute pixel golden Stille birdcage sitting between them with a hopping little golden bird!
    const cx = 240;
    const cy = baseY + 2;
    ctx.fillStyle = '#241a0d';
    ctx.fillRect(cx - 6, cy - 13, 12, 13);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(cx - 5, cy - 12, 10, 11);
    ctx.fillStyle = '#2b3248';
    ctx.fillRect(cx - 4, cy - 10, 8, 8);
    // Tiny golden Stille bird hopping softly inside the cage
    const birdHop = Math.floor(t * 2.8) % 3 === 0 ? -1 : 0;
    ctx.fillStyle = '#ffdf6b';
    ctx.fillRect(cx - 2, cy - 6 + birdHop, 4, 3);
    ctx.fillStyle = '#fff8cf';
    ctx.fillRect(cx + 1, cy - 7 + birdHop, 2, 2);
    // Cage vertical bars & top handle
    ctx.fillStyle = '#ffe285';
    ctx.fillRect(cx - 2, cy - 11, 1, 9);
    ctx.fillRect(cx + 1, cy - 11, 1, 9);
    ctx.fillRect(cx - 2, cy - 14, 4, 1);

    // 8. Dissolving pale-cyan & warm-gold sky-barrier shards drifting gently upward into the clear sky!
    for (let i = 0; i < 28; i++) {
      const cycle = (t * (0.07 + (i % 4) * 0.018) + i * 0.13) % 1;
      const sx = Math.round(((i * 67 + Math.sin(t * 0.8 + i) * 14) % VIEW_W + VIEW_W) % VIEW_W);
      const sy = Math.round(205 - cycle * 195);
      const alpha = Math.sin(cycle * Math.PI) * 0.82;
      if (alpha <= 0.05) continue;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(182, 244, 255, ${alpha.toFixed(2)})`
          : `rgba(255, 236, 168, ${alpha.toFixed(2)})`;
      const sz = i % 4 === 0 ? 3 : 2;
      ctx.fillRect(sx, sy, sz, sz);
      if (sz === 3) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(2)})`;
        ctx.fillRect(sx + 1, sy + 1, 1, 1);
      }
    }

    ctx.restore();
  }

  private drawDamageAndLowHpOverlay(ctx: CanvasRenderingContext2D): void {
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const innerR = VIEW_H * 0.34;
    const outerR = Math.hypot(VIEW_W, VIEW_H) * 0.54;

    ctx.save();

    // 1. Single-stage breathing crimson outer vignette when local player HP <= 30%
    if (this.lowHpBlend > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(this.visualTime * 4.6);
      const edgeAlpha = (0.26 + pulse * 0.2) * this.lowHpBlend;
      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(180, 14, 34, 0)');
      grad.addColorStop(0.62, `rgba(170, 12, 30, ${(edgeAlpha * 0.35).toFixed(3)})`);
      grad.addColorStop(1, `rgba(155, 8, 26, ${edgeAlpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Subtle inner border pulse for unmistakable peripheral awareness
      ctx.strokeStyle = `rgba(255, 62, 82, ${((0.24 + pulse * 0.24) * this.lowHpBlend).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, VIEW_W - 2, VIEW_H - 2);
    }

    // 2. Crisp short crimson edge flash on every unblocked local hit
    if (this.hurtFlashTimer > 0) {
      const ratio = Math.min(1, this.hurtFlashTimer / 0.22);
      const hitAlpha = 0.36 * ratio;
      const hitGrad = ctx.createRadialGradient(cx, cy, innerR * 0.9, cx, cy, outerR);
      hitGrad.addColorStop(0, 'rgba(255, 40, 64, 0)');
      hitGrad.addColorStop(0.7, `rgba(255, 40, 64, ${(hitAlpha * 0.42).toFixed(3)})`);
      hitGrad.addColorStop(1, `rgba(255, 32, 56, ${hitAlpha.toFixed(3)})`);
      ctx.fillStyle = hitGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.restore();
  }

  private updateSmoothedPositions(
    snapshot: RoomSnapshot,
    stage: StageConfig,
    localPlayerId: string,
    dtSec: number,
    snapAgeSec: number,
  ): void {
    const activeKeys = new Set<string>();
    const minX = stage.wallThickness + 8;
    const maxX = stage.width - stage.wallThickness - 8;
    const minY = stage.wallThickness + 8;
    const maxY = stage.height - stage.wallThickness - 8;

    const blendRemote = 1 - Math.exp(-24 * dtSec);
    const blendSoloLocal = 1 - Math.exp(-34 * dtSec);
    const blendReconcile = 1 - Math.exp(-12 * dtSec);

    for (const p of snapshot.players) {
      const key = `p:${p.id}`;
      activeKeys.add(key);
      const isLocal = p.id === localPlayerId;
      const cur = this.smoothedPos.get(key);

      if (!cur) {
        this.smoothedPos.set(key, { x: p.x, y: p.y });
        continue;
      }

      if (isLocal && snapshot.mode === 'coop' && !p.downed) {
        // Lightweight client-side movement prediction for zero-lag WASD feel in online co-op
        const base = CHARACTERS[p.characterId].baseSpeed;
        const rushMult = p.rushTimer > 0 ? 1.18 : 1.0;
        const inFrost = snapshot.acidPools.some(
          (ap) => ap.variant === 'frost' && Math.hypot(cur.x - ap.x, cur.y - ap.y) <= ap.radius + 4,
        );
        const exhaustSpeedMult = snapshot.bossActive
          ? getBossManaExhaustion(snapshot.bossElapsedSec).speedMult
          : 1;
        const speed =
          base *
          (1 + p.stats.speed * 0.04 + p.stageBonuses.speedPct) *
          rushMult *
          (inFrost ? 0.78 : 1.0) *
          exhaustSpeedMult;

        let nx = cur.x + this.localInputDx * speed * dtSec;
        let ny = cur.y + this.localInputDy * speed * dtSec;
        nx = Math.max(minX, Math.min(maxX, nx));
        ny = Math.max(minY, Math.min(maxY, ny));

        // Gentle obstacle push-out so predicted movement never clips through walls/pillars
        for (const obs of stage.obstacles) {
          if (obs.shape === 'circle' && obs.r) {
            const dx = nx - obs.x;
            const dy = ny - obs.y;
            const dist = Math.hypot(dx, dy);
            const minD = obs.r + 8;
            if (dist < minD && dist > 0.001) {
              nx = obs.x + (dx / dist) * minD;
              ny = obs.y + (dy / dist) * minD;
            }
          } else if (obs.shape === 'rect' && obs.w && obs.h) {
            const halfW = obs.w / 2 + 8;
            const halfH = obs.h / 2 + 8;
            const dx = nx - obs.x;
            const dy = ny - obs.y;
            if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
              const penX = halfW - Math.abs(dx);
              const penY = halfH - Math.abs(dy);
              if (penX < penY) nx += dx >= 0 ? penX : -penX;
              else ny += dy >= 0 ? penY : -penY;
            }
          }
        }
        for (const dw of snapshot.dynamicWalls) {
          if (dw.delay > 0) continue;
          const halfW = dw.w / 2 + 8;
          const halfH = dw.h / 2 + 8;
          const dx = nx - dw.x;
          const dy = ny - dw.y;
          if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
            const penX = halfW - Math.abs(dx);
            const penY = halfH - Math.abs(dy);
            if (penX < penY) nx += dx >= 0 ? penX : -penX;
            else ny += dy >= 0 ? penY : -penY;
          }
        }

        const authX = p.x + p.vx * snapAgeSec;
        const authY = p.y + p.vy * snapAgeSec;
        const err = Math.hypot(authX - nx, authY - ny);
        if (err > 38) {
          cur.x = authX;
          cur.y = authY;
        } else {
          cur.x = nx + (authX - nx) * blendReconcile;
          cur.y = ny + (authY - ny) * blendReconcile;
        }
      } else {
        const tx = p.downed ? p.x : p.x + p.vx * snapAgeSec;
        const ty = p.downed ? p.y : p.y + p.vy * snapAgeSec;
        if (Math.hypot(tx - cur.x, ty - cur.y) > 48) {
          cur.x = tx;
          cur.y = ty;
        } else {
          const b = isLocal ? blendSoloLocal : blendRemote;
          cur.x += (tx - cur.x) * b;
          cur.y += (ty - cur.y) * b;
        }
      }
    }

    for (const e of snapshot.enemies) {
      const key = `e:${e.id}`;
      activeKeys.add(key);
      const cur = this.smoothedPos.get(key);
      const frozenOrStunned = e.freezeTimer > 0 || e.stunTimer > 0;
      const tx = frozenOrStunned ? e.x : e.x + e.vx * snapAgeSec;
      const ty = frozenOrStunned ? e.y : e.y + e.vy * snapAgeSec;

      if (!cur || Math.hypot(tx - cur.x, ty - cur.y) > 48) {
        this.smoothedPos.set(key, { x: tx, y: ty });
      } else {
        cur.x += (tx - cur.x) * blendRemote;
        cur.y += (ty - cur.y) * blendRemote;
      }
    }

    for (const key of this.smoothedPos.keys()) {
      if (!activeKeys.has(key)) {
        this.smoothedPos.delete(key);
      }
    }
  }

  private updateClientFx(dtSec: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dtSec);
    }
    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dtSec);
    }
    if (this.barrierFlashTimer > 0) {
      this.barrierFlashTimer = Math.max(0, this.barrierFlashTimer - dtSec);
    }

    const nextParticles: PixelParticle[] = [];
    for (const p of this.particles) {
      p.ttl -= dtSec;
      if (p.ttl <= 0) continue;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vx *= 0.92;
      p.vy *= 0.92;
      nextParticles.push(p);
    }
    this.particles = nextParticles;

    this.rings = this.rings.filter((r) => {
      r.ttl -= dtSec;
      return r.ttl > 0;
    });

    this.texts = this.texts.filter((t) => {
      t.ttl -= dtSec;
      t.y += t.vy * dtSec;
      t.vy *= 0.94;
      return t.ttl > 0;
    });
  }

  private drawMagicBarrierPerimeter(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    wall: number,
  ): void {
    const pulse = 0.28 + Math.sin(this.visualTime * 3) * 0.12;
    ctx.strokeStyle = `rgba(92, 214, 255, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -Math.floor(this.visualTime * 16);
    ctx.strokeRect(wall + 1.5, wall + 1.5, w - wall * 2 - 3, h - wall * 2 - 3);
    ctx.setLineDash([]);
  }

  private drawWaterZonePulse(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    buffR: number,
    wetR: number,
  ): void {
    const pulse = 0.16 + Math.sin(this.visualTime * 2.4) * 0.06;
    ctx.strokeStyle = `rgba(74, 210, 255, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, buffR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner shallow splash rim
    ctx.strokeStyle = `rgba(148, 238, 255, ${(pulse + 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, wetR, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawFrozenWaterCap(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    wetR: number,
  ): void {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const r = Math.round(wetR * 0.96);
    ctx.save();
    // Solid frosted ice seal capping the geothermal vent!
    ctx.fillStyle = 'rgba(182, 232, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Jagged white ice cracks across the sealed vent
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy - r * 0.25);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + r * 0.65, cy - r * 0.4);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * 0.35, cy + r * 0.7);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - r * 0.45, cy + r * 0.55);
    ctx.stroke();

    // Outer frosty lock ring
    ctx.strokeStyle = '#5ab8eb';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Compact high-contrast pill label so players immediately see why Kanne's water buff won't trigger here!
    const isEn = getLocale() === 'en';
    const pillW = isEn ? 32 : 24;
    const halfW = pillW / 2;
    ctx.fillStyle = 'rgba(10, 22, 42, 0.86)';
    ctx.fillRect(cx - halfW, cy - 5, pillW, 10);
    ctx.strokeStyle = '#7ad4ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - halfW + 0.5, cy - 4.5, pillW - 1, 9);
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8fbff';
    ctx.fillText(getCanvasText('vent_frozen'), cx, cy + 2.5);
    ctx.restore();
  }

  private drawFrostChannelTethers(ctx: CanvasRenderingContext2D, snapshot: RoomSnapshot): void {
    const boss = snapshot.enemies.find((e) => e.isBoss && e.channelTimer > 0 && e.hp > 0);
    if (!boss) return;
    const cores = snapshot.enemies.filter((e) => e.type === 'frost_core' && e.hp > 0);
    if (cores.length === 0) return;

    ctx.save();
    for (const core of cores) {
      // Glowing cerulean-gold energy beam feeding the channeling Frost Wyrm!
      ctx.strokeStyle = 'rgba(72, 208, 255, 0.42)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(core.x, core.y - 4);
      ctx.lineTo(boss.x, boss.y);
      ctx.stroke();

      ctx.strokeStyle = '#c8fbff';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.lineDashOffset = -Math.floor(this.visualTime * 42);
      ctx.beginPath();
      ctx.moveTo(core.x, core.y - 4);
      ctx.lineTo(boss.x, boss.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private drawObstacle(
    ctx: CanvasRenderingContext2D,
    obs: ObstacleDef,
    baked: ReturnType<typeof getBakedStageMap>,
    theme: StageConfig['theme'],
  ): void {
    if (obs.kind === 'fountain') {
      const frameIdx = Math.floor(this.visualTime * 4) % 3;
      const sprite = baked.fountainFrames[frameIdx];
      ctx.drawImage(sprite, Math.round(obs.x - sprite.width / 2), Math.round(obs.y - sprite.height / 2));
      return;
    }

    if (obs.kind === 'pillar') {
      const sprite = baked.pillarSprite;
      ctx.drawImage(
        sprite,
        Math.round(obs.x - sprite.width / 2),
        Math.round(obs.y - sprite.height / 2 - 4),
      );
      return;
    }

    if (obs.kind === 'ice_pillar') {
      const sprite = baked.icePillarSprite;
      ctx.drawImage(
        sprite,
        Math.round(obs.x - sprite.width / 2),
        Math.round(obs.y - sprite.height / 2 - 4),
      );
      return;
    }

    if (obs.kind === 'tree') {
      const sprite = baked.treeSprite;
      ctx.drawImage(
        sprite,
        Math.round(obs.x - sprite.width / 2),
        Math.round(obs.y - sprite.height + 12),
      );
      return;
    }

    if (obs.kind === 'boulder') {
      const sprite = baked.boulderSprite;
      ctx.drawImage(
        sprite,
        Math.round(obs.x - sprite.width / 2),
        Math.round(obs.y - sprite.height / 2 - 2),
      );
      return;
    }

    if (obs.kind === 'ruin_wall' && obs.w && obs.h) {
      this.drawRuinWall(ctx, obs.x, obs.y, obs.w, obs.h);
      return;
    }

    if (obs.kind === 'canyon_rock' && obs.w && obs.h) {
      this.drawCanyonRock(ctx, obs.x, obs.y, obs.w, obs.h);
      return;
    }

    if (obs.kind === 'river_ledge' && obs.w && obs.h) {
      this.drawRiverLedge(ctx, obs.x, obs.y, obs.w, obs.h, theme === 'frost_ruins');
      return;
    }

    if (obs.kind === 'brazier') {
      const frame = Math.floor(this.visualTime * 6 + obs.x) % 2;
      const sprite = baked.brazierFrames[frame];
      // Warm amber dungeon torchlight halo
      ctx.save();
      ctx.fillStyle = 'rgba(255, 168, 72, 0.14)';
      ctx.beginPath();
      ctx.arc(Math.round(obs.x), Math.round(obs.y), 38 + Math.sin(this.visualTime * 7 + obs.y) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(
        sprite,
        Math.round(obs.x - sprite.width / 2),
        Math.round(obs.y - sprite.height + 10),
      );
      return;
    }

    const sprite = baked.crateSprite;
    ctx.drawImage(
      sprite,
      Math.round(obs.x - sprite.width / 2),
      Math.round(obs.y - sprite.height / 2 - 2),
    );
  }

  private drawRuinWall(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
  ): void {
    const left = Math.round(cx - w / 2);
    const top = Math.round(cy - h / 2 - 8); // Raised top face for crisp 3/4 RPG depth
    const totalH = h + 8;

    // Floor shadow
    ctx.fillStyle = 'rgba(8, 10, 18, 0.45)';
    ctx.fillRect(left + 2, top + totalH - 4, w, 8);

    // Outer dark masonry outline
    ctx.fillStyle = '#131622';
    ctx.fillRect(left, top, w, totalH);

    // Front stone wall face
    ctx.fillStyle = '#313b4f';
    ctx.fillRect(left + 2, top + totalH - 12, w - 4, 10);

    // Top stone masonry surface
    ctx.fillStyle = '#4e5b75';
    ctx.fillRect(left + 2, top + 2, w - 4, totalH - 14);

    // Top rim highlight
    ctx.fillStyle = '#7384a6';
    ctx.fillRect(left + 2, top + 2, w - 4, 2);

    // Brick seams & occasional moss pixels
    ctx.fillStyle = '#252d3d';
    if (w >= h) {
      for (let bx = left + 16; bx < left + w - 8; bx += 18) {
        ctx.fillRect(bx, top + 2, 1, totalH - 4);
      }
      ctx.fillStyle = '#3c6e56';
      ctx.fillRect(left + 12, top + 4, 8, 3);
      ctx.fillRect(left + w - 26, top + totalH - 10, 9, 3);
    } else {
      for (let by = top + 14; by < top + totalH - 8; by += 16) {
        ctx.fillRect(left + 2, by, w - 4, 1);
      }
      ctx.fillStyle = '#3c6e56';
      ctx.fillRect(left + 4, top + 16, 4, 7);
      ctx.fillRect(left + w - 9, top + totalH - 22, 4, 7);
    }
  }

  private drawCanyonRock(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
  ): void {
    const left = Math.round(cx - w / 2);
    const top = Math.round(cy - h / 2 - 10); // Tall warm sandstone mesa ledge
    const totalH = h + 10;

    // Ground shadow
    ctx.fillStyle = 'rgba(26, 14, 8, 0.45)';
    ctx.fillRect(left + 3, top + totalH - 4, w, 8);

    // Outer dark rock silhouette
    ctx.fillStyle = '#24140e';
    ctx.fillRect(left, top, w, totalH);

    // Stratified cliff front face
    ctx.fillStyle = '#5c3623';
    ctx.fillRect(left + 2, top + totalH - 14, w - 4, 12);
    ctx.fillStyle = '#73442b';
    ctx.fillRect(left + 2, top + totalH - 10, w - 4, 3);

    // Sunlit warm ochre mesa top
    ctx.fillStyle = '#9c6642';
    ctx.fillRect(left + 2, top + 2, w - 4, totalH - 16);

    // Crisp sunlit top ridge
    ctx.fillStyle = '#c98e5f';
    ctx.fillRect(left + 3, top + 2, w - 6, 3);

    // Natural vertical erosion cracks
    ctx.fillStyle = '#402418';
    if (w >= h) {
      for (let bx = left + 22; bx < left + w - 12; bx += 26) {
        ctx.fillRect(bx, top + 6, 1, totalH - 10);
      }
    } else {
      for (let by = top + 18; by < top + totalH - 10; by += 20) {
        ctx.fillRect(left + 3, by, w - 6, 1);
      }
    }
  }

  private drawRiverLedge(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
    glacial = false,
  ): void {
    const left = Math.round(cx - w / 2);
    const top = Math.round(cy - h / 2 - 9);
    const totalH = h + 9;

    ctx.fillStyle = glacial ? 'rgba(10, 20, 40, 0.45)' : 'rgba(12, 18, 20, 0.45)';
    ctx.fillRect(left + 2, top + totalH - 4, w, 8);

    ctx.fillStyle = glacial ? '#0e192e' : '#151f21';
    ctx.fillRect(left, top, w, totalH);

    // Eroded water-worn slate OR frosted glacial cliff face
    ctx.fillStyle = glacial ? '#243c61' : '#33454a';
    ctx.fillRect(left + 2, top + totalH - 13, w - 4, 11);
    ctx.fillStyle = glacial ? '#3a5f91' : '#475f66';
    ctx.fillRect(left + 2, top + totalH - 9, w - 4, 2);

    // Pale damp river-rock OR snow-dusted glacier top
    ctx.fillStyle = glacial ? '#4f7cb0' : '#5c757a';
    ctx.fillRect(left + 2, top + 2, w - 4, totalH - 15);
    ctx.fillStyle = glacial ? '#b8ebff' : '#89a4a8';
    ctx.fillRect(left + 3, top + 2, w - 6, 3);

    // Moss patches (riverbed) OR crystalline snow drifts (glacial ruins)
    ctx.fillStyle = glacial ? '#dff8ff' : '#3c7353';
    if (w >= h) {
      ctx.fillRect(left + 14, top + 4, 11, 3);
      ctx.fillRect(left + w - 30, top + totalH - 11, 10, 3);
    } else {
      ctx.fillRect(left + 4, top + 16, 4, 9);
      ctx.fillRect(left + w - 9, top + totalH - 24, 4, 8);
    }
  }

  private drawAcidPool(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    lifeRatio: number,
    id: number,
    isFrost = false,
  ): void {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const alpha = Math.min(1, lifeRatio * 4.5);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (isFrost) {
      // Shimmering Frost Wyrm glacial ice trail (deals frostbite + slows movement!)
      ctx.fillStyle = 'rgba(20, 62, 118, 0.44)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius + 2, Math.round((radius + 2) * 0.74), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(72, 186, 245, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius, Math.round(radius * 0.74), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 244, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius - 2, Math.round((radius - 2) * 0.72), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Twinkling frost crystals
      ctx.fillStyle = '#e8fbff';
      for (let b = 0; b < 4; b++) {
        const phase = (this.visualTime * 2.2 + b * 0.25 + id * 0.17) % 1;
        const ang = b * 1.65 + id;
        const dist = radius * 0.55 * (0.35 + (b % 2) * 0.4);
        const bx = Math.round(cx + Math.cos(ang) * dist);
        const by = Math.round(cy + Math.sin(ang) * dist * 0.7 - phase * 3);
        ctx.fillRect(bx, by, 2, 2);
      }
      ctx.restore();
      return;
    }

    // Toxic purple-emerald outline
    ctx.fillStyle = 'rgba(66, 32, 84, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius + 2, Math.round((radius + 2) * 0.74), 0, 0, Math.PI * 2);
    ctx.fill();

    // Corrosive acid pool fill
    ctx.fillStyle = 'rgba(62, 168, 50, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius, Math.round(radius * 0.74), 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright lime bubbling inner ring
    ctx.strokeStyle = 'rgba(170, 255, 92, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius - 2, Math.round((radius - 2) * 0.72), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Animated popping acid bubbles!
    ctx.fillStyle = '#c8ff78';
    for (let b = 0; b < 4; b++) {
      const phase = (this.visualTime * 1.8 + b * 0.27 + id * 0.13) % 1;
      const ang = b * 1.7 + id;
      const dist = radius * 0.52 * (0.35 + (b % 2) * 0.4);
      const bx = Math.round(cx + Math.cos(ang) * dist);
      const by = Math.round(cy + Math.sin(ang) * dist * 0.7 - phase * 4);
      const sz = phase < 0.7 ? 2 : 1;
      ctx.fillRect(bx, by, sz, sz);
    }
    ctx.restore();
  }

  private drawFloodSurgeFloor(ctx: CanvasRenderingContext2D, stage: StageConfig): void {
    const w = stage.wallThickness;
    const pulse = 0.16 + Math.sin(this.visualTime * 4) * 0.04;
    ctx.save();
    ctx.fillStyle = `rgba(48, 186, 245, ${pulse.toFixed(2)})`;
    ctx.fillRect(w, w, stage.width - w * 2, stage.height - w * 2);

    // Animated drifting water shimmer bars across flooded chambers
    ctx.fillStyle = 'rgba(175, 242, 255, 0.34)';
    const offset = Math.floor(this.visualTime * 28) % 64;
    for (let y = w + 16; y < stage.height - w - 12; y += 44) {
      for (let x = w + ((offset + y) % 64); x < stage.width - w - 16; x += 64) {
        ctx.fillRect(x, y, 10, 1);
        ctx.fillRect(x + 3, y + 2, 5, 1);
      }
    }
    ctx.restore();
  }

  private drawRainstormFloor(
    ctx: CanvasRenderingContext2D,
    stage: StageConfig,
    rainSurge = 1,
  ): void {
    const w = stage.wallThickness;
    const surge = Math.max(0.05, Math.min(1, rainSurge));
    const pulse = (0.20 + Math.sin(this.visualTime * 3.8) * 0.04) * surge;
    ctx.save();
    // Rising storm-flooded stone gorge water sheet (surges visibly across the arena over 3.5s!)
    ctx.fillStyle = `rgba(38, 168, 238, ${pulse.toFixed(3)})`;
    ctx.fillRect(w, w, stage.width - w * 2, stage.height - w * 2);

    // Expanding rainwater pools swelling across the stone gorge floor as rainSurge ramps 0 -> 1!
    const poolCenters = [
      { x: stage.width * 0.5, y: stage.height * 0.5 },
      { x: stage.width * 0.24, y: stage.height * 0.30 },
      { x: stage.width * 0.76, y: stage.height * 0.30 },
      { x: stage.width * 0.24, y: stage.height * 0.72 },
      { x: stage.width * 0.76, y: stage.height * 0.72 },
      { x: stage.width * 0.5, y: stage.height * 0.82 },
    ];
    for (let i = 0; i < poolCenters.length; i++) {
      const pc = poolCenters[i];
      const rx = (52 + surge * 215) * (0.92 + Math.sin(this.visualTime * 2.4 + i) * 0.04);
      const ry = rx * 0.66;
      ctx.fillStyle = `rgba(32, 148, 224, ${(0.18 * surge).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(Math.round(pc.x), Math.round(pc.y), rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (surge < 0.98) {
        ctx.strokeStyle = `rgba(176, 242, 255, ${(0.55 * (1 - surge * 0.5)).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Animated rushing rainwater glint bars when arena is flooded
    if (surge > 0.3) {
      ctx.fillStyle = `rgba(186, 246, 255, ${(0.34 * surge).toFixed(3)})`;
      const offset = Math.floor(this.visualTime * 34) % 64;
      for (let y = w + 18; y < stage.height - w - 12; y += 42) {
        for (let x = w + ((offset + y) % 64); x < stage.width - w - 16; x += 64) {
          ctx.fillRect(x, y, 11, 1);
          ctx.fillRect(x + 3, y + 2, 5, 1);
        }
      }
    }

    // Zero-allocation deterministic rain puddle ripples across the stone floor
    ctx.strokeStyle = 'rgba(186, 244, 255, 0.48)';
    ctx.lineWidth = 1;
    const step = 84;
    for (let y = w + 30; y < stage.height - w - 22; y += step) {
      for (let x = w + 34; x < stage.width - w - 22; x += step) {
        const seed = (x * 7 + y * 13) % 100;
        const phase = (this.visualTime * 1.65 + seed * 0.01) % 1;
        const rx = Math.round(x + ((seed * 3) % 28) - 14);
        const ry = Math.round(y + ((seed * 5) % 22) - 11);
        const r = 2 + phase * (7 + surge * 4);
        ctx.globalAlpha = (1 - phase) * (0.35 + surge * 0.3);
        ctx.beginPath();
        ctx.ellipse(rx, ry, r, r * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawDynamicWallWarning(ctx: CanvasRenderingContext2D, dw: DynamicWallState): void {
    const progress = dw.maxDelay > 0 ? 1 - dw.delay / dw.maxDelay : 0.5;
    const flash = progress > 0.68 && Math.floor(this.visualTime * 20) % 2 === 0;
    const left = Math.round(dw.x - dw.w / 2);
    const top = Math.round(dw.y - dw.h / 2);
    ctx.save();
    ctx.fillStyle = flash ? 'rgba(255, 198, 86, 0.42)' : 'rgba(222, 138, 42, 0.24)';
    ctx.fillRect(left, top, dw.w, dw.h);
    ctx.strokeStyle = flash ? '#fff0a6' : '#f2a846';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(left + 0.5, top + 0.5, dw.w - 1, dw.h - 1);
    ctx.setLineDash([]);
    // Expanding inner rumble bar showing exact wall eruption timing
    const iw = Math.max(4, Math.round(dw.w * progress));
    const ih = Math.max(4, Math.round(dw.h * progress));
    ctx.fillStyle = 'rgba(255, 224, 128, 0.32)';
    ctx.fillRect(Math.round(dw.x - iw / 2), Math.round(dw.y - ih / 2), iw, ih);
    ctx.restore();
  }

  private drawDynamicEarthWall(ctx: CanvasRenderingContext2D, dw: DynamicWallState): void {
    const left = Math.round(dw.x - dw.w / 2);
    const top = Math.round(dw.y - dw.h / 2 - 10);
    const totalH = dw.h + 10;
    ctx.save();
    // Soft blink in final 1.2s before wall crumbles
    if (dw.ttl < 1.2 && Math.floor(this.visualTime * 10) % 2 === 0) {
      ctx.globalAlpha = 0.62;
    }
    // Shadow
    ctx.fillStyle = 'rgba(24, 14, 6, 0.48)';
    ctx.fillRect(left + 2, top + totalH - 3, dw.w, 6);
    // Dark outline
    ctx.fillStyle = '#24160a';
    ctx.fillRect(left, top, dw.w, totalH);
    // Stratified ochre-gold conjured earth front face
    ctx.fillStyle = '#875422';
    ctx.fillRect(left + 2, top + totalH - 13, dw.w - 4, 11);
    ctx.fillStyle = '#c48332';
    ctx.fillRect(left + 2, top + totalH - 9, dw.w - 4, 2);
    // Conjured ochre-amber top mesa surface
    ctx.fillStyle = '#bd7f30';
    ctx.fillRect(left + 2, top + 2, dw.w - 4, totalH - 15);
    ctx.fillStyle = '#f2c15e';
    ctx.fillRect(left + 3, top + 2, dw.w - 6, 3);
    // Glowing golden earth-mana veins pulsing along the conjured wall
    ctx.fillStyle = 'rgba(255, 232, 138, 0.72)';
    if (dw.w >= dw.h) {
      for (let bx = left + 14; bx < left + dw.w - 10; bx += 22) {
        ctx.fillRect(bx, top + 5, 2, totalH - 9);
      }
    } else {
      for (let by = top + 14; by < top + totalH - 10; by += 20) {
        ctx.fillRect(left + 4, by, dw.w - 8, 2);
      }
    }
    ctx.restore();
  }

  private drawRainstormOverlay(ctx: CanvasRenderingContext2D, rainSurge = 1): void {
    const surge = Math.max(0.25, Math.min(1, rainSurge));
    ctx.save();
    // Cool dramatic storm cast across the stone gorge
    ctx.fillStyle = `rgba(18, 48, 86, ${(0.08 + surge * 0.08).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Zero-allocation crisp diagonal pixel rain streaks intensifying as the storm builds!
    ctx.strokeStyle = 'rgba(186, 240, 255, 0.56)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const t = this.visualTime;
    const count = Math.round(22 + surge * 34);
    for (let i = 0; i < count; i++) {
      const speed = 270 + (i % 4) * 44;
      const rx = ((i * 53 + Math.floor(t * (speed * 0.28) * -1)) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;
      const ry = ((i * 37 + Math.floor(t * speed)) % (VIEW_H + 32)) - 16;
      const len = 8 + (i % 3) * 3;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - Math.round(len * 0.3), ry + len);
    }
    ctx.stroke();

    // Specular rain splash flecks
    ctx.fillStyle = 'rgba(225, 252, 255, 0.62)';
    const splashCount = Math.round(8 + surge * 10);
    for (let i = 0; i < splashCount; i++) {
      const phase = (t * 2.8 + i * 0.19) % 1;
      if (phase > 0.24) continue;
      const sx = (i * 97 + Math.floor(t * 17) * 29) % (VIEW_W - 24) + 12;
      const sy = (i * 61 + Math.floor(t * 13) * 31) % (VIEW_H - 24) + 12;
      ctx.fillRect(sx, sy, 2, 1);
    }
    ctx.restore();
  }

  private drawBarrierShatterFlash(ctx: CanvasRenderingContext2D): void {
    const ratio = Math.max(0, Math.min(1, this.barrierFlashTimer / 0.72));
    ctx.save();
    // Bright sky-cleaving white-cyan flash as the pale barrier shatters!
    ctx.fillStyle = `rgba(224, 250, 255, ${(ratio * 0.68).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Radiant crystalline fracture lines across the upper sky during the peak moment
    if (ratio > 0.35) {
      const crackAlpha = ((ratio - 0.35) / 0.65) * 0.9;
      ctx.strokeStyle = `rgba(255, 255, 255, ${crackAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5, 0);
      ctx.lineTo(VIEW_W * 0.43, 62);
      ctx.lineTo(VIEW_W * 0.22, 118);
      ctx.moveTo(VIEW_W * 0.43, 62);
      ctx.lineTo(VIEW_W * 0.64, 96);
      ctx.lineTo(VIEW_W * 0.84, 52);
      ctx.moveTo(VIEW_W * 0.64, 96);
      ctx.lineTo(VIEW_W * 0.76, 152);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRiverFlowFx(ctx: CanvasRenderingContext2D, river: RiverPathDef): void {
    // Flowing pixel sparkles drifting smoothly along creek segments
    ctx.fillStyle = '#c4f6ff';
    for (let i = 0; i < river.points.length - 1; i++) {
      const a = river.points[i];
      const b = river.points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;
      for (let k = 0; k < 5; k++) {
        const t = ((this.visualTime * 0.22 + k * 0.2 + i * 0.13) % 1);
        const lateral = Math.sin(k * 2.4 + i) * (river.halfWidth * 0.45);
        const sx = Math.round(a.x + dx * t + nx * lateral);
        const sy = Math.round(a.y + dy * t + ny * lateral);
        ctx.fillRect(sx, sy, 3, 1);
      }
    }
  }

  private drawHazardWarning(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    progress: number,
  ): void {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const clamped = Math.max(0, Math.min(1, progress));
    const flash = clamped > 0.72 && Math.floor(this.visualTime * 20) % 2 === 0;

    ctx.save();
    // Outer pulsing crimson danger ring
    ctx.strokeStyle = flash ? '#fff099' : 'rgba(255, 76, 98, 0.92)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius, Math.round(radius * 0.78), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner expanding fill showing exact detonation timing
    const innerR = Math.max(3, Math.round(radius * clamped));
    ctx.fillStyle = flash ? 'rgba(255, 118, 102, 0.42)' : 'rgba(255, 62, 88, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, innerR, Math.round(innerR * 0.78), 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pixel crosshair center
    ctx.fillStyle = 'rgba(255, 224, 150, 0.85)';
    ctx.fillRect(cx - 3, cy, 7, 1);
    ctx.fillRect(cx, cy - 3, 1, 7);
    ctx.restore();
  }

  private drawEnemyTelegraph(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
    const progress = enemy.telegraphMax > 0 ? 1 - enemy.telegraphTimer / enemy.telegraphMax : 0.5;
    const flash = Math.floor(this.visualTime * 18) % 2 === 0;
    ctx.save();
    if (enemy.isBoss) {
      if (enemy.bossAttackKind === 'charge' || enemy.bossAttackKind === 'frost_dive') {
        const isFrostDive = enemy.bossAttackKind === 'frost_dive';
        const ang = Math.atan2(enemy.telegraphTargetY - enemy.y, enemy.telegraphTargetX - enemy.x);
        const dashLen = isFrostDive
          ? enemy.bossPhase >= 3
            ? 235
            : 205
          : enemy.bossPhase >= 2
            ? 185
            : 168;
        const tx = enemy.x + Math.cos(ang) * dashLen;
        const ty = enemy.y + Math.sin(ang) * dashLen;
        // Wide danger lane telegraph for Boss charge OR Frost Wyrm gliding wing swoop!
        ctx.strokeStyle = isFrostDive
          ? flash
            ? 'rgba(116, 232, 255, 0.42)'
            : 'rgba(255, 92, 138, 0.34)'
          : flash
            ? 'rgba(255, 74, 96, 0.35)'
            : 'rgba(255, 198, 92, 0.26)';
        ctx.lineWidth = isFrostDive ? 20 : 16;
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.strokeStyle = isFrostDive
          ? flash
            ? '#c8fbff'
            : '#ff6e94'
          : flash
            ? '#ff4d63'
            : '#ffe27a';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bold overhead '!' warning alert
        ctx.fillStyle = '#141320';
        ctx.fillRect(Math.round(enemy.x - 3), Math.round(enemy.y - 34), 6, 13);
        ctx.fillStyle = isFrostDive ? (flash ? '#9bf2ff' : '#ff6688') : flash ? '#ff4d63' : '#ffe27a';
        ctx.fillRect(Math.round(enemy.x - 1), Math.round(enemy.y - 32), 2, 6);
        ctx.fillRect(Math.round(enemy.x - 1), Math.round(enemy.y - 24), 2, 2);
      } else if (
        enemy.bossAttackKind === 'fan_barrage' ||
        enemy.bossAttackKind === 'frost_breath' ||
        enemy.bossAttackKind === 'stone_volley'
      ) {
        const r = Math.max(12, Math.round(38 * (1 - progress * 0.55)));
        ctx.strokeStyle =
          enemy.bossAttackKind === 'frost_breath'
            ? flash
              ? '#c8fbff'
              : '#42b8ff'
            : enemy.bossAttackKind === 'stone_volley'
              ? flash
                ? '#fff0b8'
                : '#e89b48'
              : flash
                ? '#7df2ff'
                : '#c996ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
        ctx.stroke();
        if (enemy.bossAttackKind === 'frost_breath' || enemy.bossAttackKind === 'stone_volley') {
          // Aiming cone indicator toward target
          const ang = Math.atan2(enemy.telegraphTargetY - enemy.y, enemy.telegraphTargetX - enemy.x);
          ctx.strokeStyle =
            enemy.bossAttackKind === 'stone_volley'
              ? 'rgba(242, 188, 107, 0.62)'
              : 'rgba(130, 232, 255, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y);
          ctx.lineTo(enemy.x + Math.cos(ang - 0.5) * 95, enemy.y + Math.sin(ang - 0.5) * 95);
          ctx.moveTo(enemy.x, enemy.y);
          ctx.lineTo(enemy.x + Math.cos(ang + 0.5) * 95, enemy.y + Math.sin(ang + 0.5) * 95);
          ctx.stroke();
        }
      } else if (
        enemy.bossAttackKind === 'crystal_channel' ||
        enemy.bossAttackKind === 'earth_bastion'
      ) {
        const r = Math.round(28 + progress * 24);
        ctx.strokeStyle =
          enemy.bossAttackKind === 'earth_bastion'
            ? flash
              ? '#ffe89a'
              : '#e0863a'
            : flash
              ? '#ffe875'
              : '#80f2ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (
        enemy.bossAttackKind === 'nova_barrage' ||
        enemy.bossAttackKind === 'boulder_ring'
      ) {
        // 360-degree radial nova/boulder burst warning ring + spoke ticks!
        const cx = Math.round(enemy.x);
        const cy = Math.round(enemy.y);
        const r = Math.round(20 + progress * 26);
        ctx.strokeStyle =
          enemy.bossAttackKind === 'boulder_ring'
            ? flash
              ? '#ffe588'
              : '#de823a'
            : flash
              ? '#ff78d8'
              : '#7df2ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI * 2) / 10;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
          ctx.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7));
          ctx.stroke();
        }
      } else {
        // slam_ring shockwave windup
        const r = Math.round(24 + progress * 20);
        ctx.strokeStyle = flash ? '#ff5768' : '#ffe07a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(Math.round(enemy.x), Math.round(enemy.y + 8), r, Math.round(r * 0.65), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (enemy.type === 'dash_wolf' || enemy.type === 'canyon_hawk') {
      const ang = Math.atan2(enemy.telegraphTargetY - enemy.y, enemy.telegraphTargetX - enemy.x);
      const dashLen = enemy.type === 'canyon_hawk' ? 104 : 84;
      const tx = enemy.x + Math.cos(ang) * dashLen;
      const ty = enemy.y + Math.sin(ang) * dashLen;
      ctx.strokeStyle = flash ? 'rgba(255, 82, 98, 0.92)' : 'rgba(255, 196, 112, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      // Bright pixel '!' alert over charging wolf / diving hawk
      ctx.fillStyle = '#ff4d63';
      ctx.fillRect(Math.round(enemy.x - 1), Math.round(enemy.y - 18), 2, 5);
      ctx.fillRect(Math.round(enemy.x - 1), Math.round(enemy.y - 12), 2, 2);
    } else if (enemy.type === 'swamp_toad') {
      // Glowing lime telegraph on Swamp Toad AND dotted landing preview where acid will splash!
      const r = Math.max(7, Math.round(22 * (1 - progress * 0.55)));
      ctx.strokeStyle = flash ? '#b8ff66' : '#8e4cff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = flash ? 'rgba(168, 255, 86, 0.8)' : 'rgba(116, 224, 72, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(
        Math.round(enemy.telegraphTargetX),
        Math.round(enemy.telegraphTargetY),
        38,
        28,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (enemy.type === 'phantom_eye') {
      // Glowing violet-gold focusing ring on Phantom Eye before launching homing orb!
      const r = Math.max(7, Math.round(23 * (1 - progress * 0.56)));
      ctx.strokeStyle = flash ? '#ff7ae0' : '#ffe078';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (enemy.type === 'aqueduct_wisp') {
      // Contracting spectral teal-violet wisp ring before firing ghostly orb
      const r = Math.max(7, Math.round(24 * (1 - progress * 0.58)));
      ctx.strokeStyle = flash ? '#80f5ff' : '#b28cff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Contracting crimson rune ring on Elite Golem before firing orb
      const r = Math.max(8, Math.round(30 * (1 - progress * 0.6)));
      ctx.strokeStyle = flash ? '#ff5768' : '#ffd866';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.round(enemy.x), Math.round(enemy.y), r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSupplyCrate(ctx: CanvasRenderingContext2D, crate: SupplyCrateState): void {
    const cx = Math.round(crate.x);
    const cy = Math.round(crate.y);
    const pulse = 13 + Math.sin(this.visualTime * 6) * 2;
    const sprite = this.atlas.pickups.supply_crate;
    const bob = Math.round(Math.sin(this.visualTime * 4 + crate.id) * 1.5);

    ctx.save();
    // Blink subtly in last 4 seconds before despawn
    if (crate.ttl < 4 && Math.floor(this.visualTime * 8) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, pulse, Math.round(pulse * 0.55), 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(cx - 6, cy + 4, 12, 3);
    ctx.drawImage(sprite, Math.round(cx - sprite.width / 2), Math.round(cy - sprite.height / 2 + bob));
    ctx.restore();
  }

  private drawOffscreenPointers(
    ctx: CanvasRenderingContext2D,
    snapshot: RoomSnapshot,
    camX: number,
    camY: number,
    localPlayerId: string,
  ): void {
    const targets: Array<{ x: number; y: number; color: string }> = [];
    for (const p of snapshot.players) {
      if (p.id === localPlayerId) continue;
      const color = p.downed
        ? Math.sin(this.visualTime * 12) > 0
          ? '#ff4f64'
          : '#ffe066'
        : p.characterId === 'kanne'
          ? '#4ed4ff'
          : '#b4c2ff';
      targets.push({ x: p.x, y: p.y, color });
    }
    for (const c of snapshot.supplyCrates) {
      targets.push({ x: c.x, y: c.y, color: '#ffe066' });
    }
    for (const e of snapshot.enemies) {
      if (e.type === 'frost_core' && e.hp > 0) {
        targets.push({ x: e.x, y: e.y, color: '#7cfaff' });
      } else if (e.isElite && e.hp > 0) {
        targets.push({ x: e.x, y: e.y, color: '#ff5c70' });
      }
    }

    const pad = 16;
    for (const t of targets) {
      const sx = t.x - camX;
      const sy = t.y - camY;
      if (sx >= 10 && sx <= VIEW_W - 10 && sy >= 10 && sy <= VIEW_H - 10) continue;

      const cx = VIEW_W / 2;
      const cy = VIEW_H / 2;
      const ang = Math.atan2(sy - cy, sx - cx);
      let px = Math.max(pad, Math.min(VIEW_W - pad, sx));
      let py = Math.max(48, Math.min(VIEW_H - 42, sy));
      // Keep clear of top-left HUD player card & bottom-right minimap
      if (px < 126 && py < 66) py = 68;
      if (px > VIEW_W - 102 && py > VIEW_H - 72) py = VIEW_H - 74;

      ctx.save();
      ctx.translate(Math.round(px), Math.round(py));
      ctx.rotate(ang);
      ctx.fillStyle = '#141320';
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-3, -3.5);
      ctx.lineTo(-3, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    snapshot: RoomSnapshot,
    stage: StageConfig,
    localPlayerId: string,
  ): void {
    const mw = 74;
    const mh = Math.round((stage.height / stage.width) * mw);
    const mx = VIEW_W - mw - 6;
    const my = VIEW_H - mh - 6;
    const sx = mw / stage.width;
    const sy = mh / stage.height;

    ctx.save();
    // Semi-transparent retro minimap so bottom-right sightlines stay legible!
    ctx.fillStyle = 'rgba(14, 16, 28, 0.54)';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.strokeStyle = 'rgba(201, 167, 106, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - 1.5, my - 1.5, mw + 3, mh + 3);

    // Inner playable bounds
    const wx = stage.wallThickness * sx;
    const wy = stage.wallThickness * sy;
    ctx.strokeStyle = 'rgba(104, 210, 255, 0.35)';
    ctx.strokeRect(mx + wx, my + wy, mw - wx * 2, mh - wy * 2);

    // Water zones (fountain / basins / geothermal vents; frozen vent turns frosty silver!)
    for (const wz of stage.waterZones) {
      const isFrozen = snapshot.frozenWaterZoneId === wz.id;
      ctx.fillStyle = isFrozen ? 'rgba(216, 236, 250, 0.72)' : 'rgba(72, 200, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(mx + wz.x * sx, my + wz.y * sy, Math.max(3, wz.buffRadius * sx), 0, Math.PI * 2);
      ctx.fill();
      if (isFrozen) {
        ctx.strokeStyle = '#5a7899';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // River creeks
    if (stage.riverPaths) {
      ctx.strokeStyle = '#38b2f5';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const rv of stage.riverPaths) {
        ctx.beginPath();
        rv.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(mx + pt.x * sx, my + pt.y * sy);
          else ctx.lineTo(mx + pt.x * sx, my + pt.y * sy);
        });
        ctx.stroke();
      }
    }

    // Flood or surging rainstorm tint on minimap!
    if (snapshot.floodActive || snapshot.barrierBroken) {
      const alpha = snapshot.barrierBroken ? 0.1 + snapshot.rainSurge * 0.26 : 0.28;
      ctx.fillStyle = `rgba(56, 186, 245, ${alpha.toFixed(2)})`;
      ctx.fillRect(mx + wx, my + wy, mw - wx * 2, mh - wy * 2);
    }

    // Dynamic rising earth walls on minimap (bright ochre-gold!)
    for (const dw of snapshot.dynamicWalls) {
      ctx.fillStyle = dw.delay > 0 ? 'rgba(255, 212, 110, 0.5)' : 'rgba(235, 174, 68, 0.92)';
      const rw = Math.max(2, Math.round(dw.w * sx));
      const rh = Math.max(2, Math.round(dw.h * sy));
      ctx.fillRect(Math.round(mx + (dw.x - dw.w / 2) * sx), Math.round(my + (dw.y - dw.h / 2) * sy), rw, rh);
    }

    // Obstacles (draw ruin_wall, canyon_rock, river_ledge & ice_pillar accurately!)
    for (const obs of stage.obstacles) {
      if ((obs.kind === 'ruin_wall' || obs.kind === 'canyon_rock' || obs.kind === 'river_ledge') && obs.w && obs.h) {
        ctx.fillStyle =
          obs.kind === 'canyon_rock'
            ? 'rgba(196, 138, 90, 0.82)'
            : obs.kind === 'river_ledge'
              ? stage.theme === 'frost_ruins'
                ? 'rgba(116, 168, 224, 0.82)'
                : 'rgba(124, 162, 168, 0.8)'
              : 'rgba(155, 168, 190, 0.72)';
        const rw = Math.max(2, Math.round(obs.w * sx));
        const rh = Math.max(2, Math.round(obs.h * sy));
        ctx.fillRect(Math.round(mx + (obs.x - obs.w / 2) * sx), Math.round(my + (obs.y - obs.h / 2) * sy), rw, rh);
      } else if (obs.kind === 'ice_pillar') {
        ctx.fillStyle = 'rgba(155, 232, 255, 0.88)';
        ctx.fillRect(Math.round(mx + obs.x * sx - 1.5), Math.round(my + obs.y * sy - 1.5), 3, 3);
      } else {
        ctx.fillStyle = 'rgba(155, 168, 190, 0.72)';
        ctx.fillRect(Math.round(mx + obs.x * sx - 1), Math.round(my + obs.y * sy - 1), 2, 2);
      }
    }

    // Enemies
    for (const e of snapshot.enemies) {
      if (e.isBoss) {
        const bx = Math.round(mx + e.x * sx);
        const by = Math.round(my + e.y * sy);
        ctx.fillStyle = '#ffe566';
        ctx.fillRect(bx - 3, by - 3, 6, 6);
        ctx.fillStyle = '#ff2e4c';
        ctx.fillRect(bx - 2, by - 2, 4, 4);
      } else if (e.type === 'frost_core') {
        const fx = Math.round(mx + e.x * sx);
        const fy = Math.round(my + e.y * sy);
        ctx.fillStyle = '#ffe566';
        ctx.fillRect(fx - 2, fy - 2, 5, 5);
        ctx.fillStyle = '#7cfaff';
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
      } else if (e.isElite) {
        ctx.fillStyle = '#ff4a62';
        ctx.fillRect(Math.round(mx + e.x * sx - 2), Math.round(my + e.y * sy - 2), 4, 4);
      } else {
        ctx.fillStyle =
          e.type === 'aqueduct_wisp'
            ? '#7ef0ff'
            : e.type === 'rock_beetle'
              ? '#e0a960'
              : e.type === 'canyon_hawk'
                ? '#ff7040'
                : e.type === 'swamp_toad'
                  ? '#82f556'
                  : e.type === 'phantom_eye'
                    ? '#ee78ff'
                    : e.type === 'obsidian_golem'
                      ? '#a985ff'
                      : e.type === 'dash_wolf'
                    ? '#ff9c59'
                    : 'rgba(255, 118, 128, 0.85)';
        ctx.fillRect(Math.round(mx + e.x * sx), Math.round(my + e.y * sy), 1, 1);
      }
    }

    // Supply crates (flashing gold!)
    if (Math.floor(this.visualTime * 5) % 2 === 0 || true) {
      ctx.fillStyle = '#ffe566';
      for (const c of snapshot.supplyCrates) {
        ctx.fillRect(Math.round(mx + c.x * sx - 1), Math.round(my + c.y * sy - 1), 3, 3);
      }
    }

    // Players (local = bright white/aqua, coop partner = ice blue)
    for (const p of snapshot.players) {
      ctx.fillStyle = p.id === localPlayerId ? '#ffffff' : '#8ce3ff';
      ctx.fillRect(Math.round(mx + p.x * sx - 1), Math.round(my + p.y * sy - 1), 3, 3);
    }

    ctx.restore();
  }

  private drawWaterOrbWarning(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    progress: number,
    empowered: boolean,
  ): void {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const p = Math.max(0, Math.min(1, progress));
    ctx.save();
    ctx.strokeStyle = empowered ? 'rgba(92, 232, 255, 0.92)' : 'rgba(64, 184, 240, 0.78)';
    ctx.lineWidth = empowered ? 1.5 : 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius, Math.round(radius * 0.72), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Growing dark-aqua shadow beneath the incoming giant water sphere
    const inner = Math.max(4, Math.round(radius * (0.25 + p * 0.75)));
    ctx.fillStyle = empowered ? 'rgba(42, 188, 255, 0.28)' : 'rgba(30, 134, 214, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, inner, Math.round(inner * 0.72), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFallingWaterOrbs(ctx: CanvasRenderingContext2D, snapshot: RoomSnapshot): void {
    for (const wo of snapshot.waterOrbs) {
      const progress = Math.max(0, Math.min(1, 1 - wo.delay / wo.maxDelay));
      // Swells overhead and accelerates downward to crush the target zone!
      const dropY = wo.y - Math.pow(1 - progress, 1.45) * 76 - 10;
      const baseR = wo.empowered
        ? Math.min(20, Math.max(12, Math.round(wo.radius * 0.34)))
        : Math.min(15, Math.max(9, Math.round(wo.radius * 0.28)));
      const orbR = Math.max(5, Math.round(baseR * (0.55 + progress * 0.55)));
      const cx = Math.round(wo.x);
      const cy = Math.round(dropY);

      ctx.save();
      // Empowered swirling aqua corona!
      if (wo.empowered) {
        ctx.strokeStyle = 'rgba(150, 244, 255, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, orbR + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Crisp 16-bit layered giant water sphere
      ctx.fillStyle = PALETTE.outline;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR + 1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.waterDeep;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.waterMid;
      ctx.beginPath();
      ctx.arc(cx - 1, cy - 1, Math.max(3, orbR - 2), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.waterBright;
      ctx.beginPath();
      ctx.arc(cx - Math.round(orbR * 0.28), cy - Math.round(orbR * 0.28), Math.max(2, Math.round(orbR * 0.36)), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - Math.round(orbR * 0.38), cy - Math.round(orbR * 0.38), 2, 2);
      ctx.restore();
    }
  }

  private drawIcicleWarning(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    progress: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(154, 232, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), radius, Math.round(radius * 0.72), 0, 0, Math.PI * 2);
    ctx.stroke();

    const inner = Math.max(2, Math.round(radius * progress));
    ctx.fillStyle = 'rgba(148, 228, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), inner, Math.round(inner * 0.72), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFallingIcicles(ctx: CanvasRenderingContext2D, snapshot: RoomSnapshot): void {
    for (const ic of snapshot.icicles) {
      const progress = 1 - ic.delay / ic.maxDelay;
      if (progress < 0.35) continue;
      const dropY = ic.y - (1 - progress) * 95;
      ctx.save();
      ctx.fillStyle = PALETTE.outline;
      ctx.fillRect(Math.round(ic.x - 4), Math.round(dropY - 22), 8, 22);
      ctx.fillStyle = PALETTE.iceDeep;
      ctx.fillRect(Math.round(ic.x - 3), Math.round(dropY - 21), 6, 18);
      ctx.fillStyle = PALETTE.iceBright;
      ctx.fillRect(Math.round(ic.x - 1), Math.round(dropY - 20), 2, 16);
      ctx.fillStyle = PALETTE.iceMid;
      ctx.fillRect(Math.round(ic.x - 2), Math.round(dropY - 4), 4, 4);
      ctx.restore();
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    showTag = false,
    isLocal = true,
    exhaustTier: 0 | 1 | 2 | 3 = 0,
  ): void {
    const sprites = this.atlas.characters[player.characterId];
    const isMoving = Math.hypot(player.vx, player.vy) > 4;
    const frameIdx = isMoving ? ((Math.floor(player.animTime * 9) % 2) + 1) : 0;

    const px = Math.round(player.x);
    const py = Math.round(player.y);

    // Kanne's active natural water-source aura OR carried 5s drawn-water momentum aura at feet!
    if (player.characterId === 'kanne' && !player.downed && (player.inWaterSource || player.waterChargeTimer > 0)) {
      const inWater = player.inWaterSource;
      const pulse = (inWater ? 13 : 11) + Math.sin(this.visualTime * 6) * 1.5;
      ctx.save();
      ctx.strokeStyle = inWater ? 'rgba(72, 224, 255, 0.92)' : 'rgba(110, 214, 255, 0.72)';
      ctx.lineWidth = inWater ? 1.5 : 1;
      if (!inWater) {
        ctx.setLineDash([4, 3]);
        ctx.lineDashOffset = -Math.floor(this.visualTime * 14);
      }
      ctx.beginPath();
      ctx.ellipse(px, py + 7, pulse, Math.round(pulse * 0.52), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Golden speed-rush aura from supply crate!
    if (player.rushTimer > 0 && !player.downed) {
      const pulse = 15 + Math.cos(this.visualTime * 9) * 1.5;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.88)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, pulse, Math.round(pulse * 0.55), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Low-HP critical danger halo at feet for local player (single-stage <= 30% HP)
    const isLowHpLocal =
      isLocal && !player.downed && player.maxHp > 0 && player.hp / player.maxHp <= 0.3;
    if (isLowHpLocal) {
      const pulse = 0.5 + 0.5 * Math.sin(this.visualTime * 6.5);
      const r = 12.5 + pulse * 2;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 62, 86, ${(0.55 + pulse * 0.38).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, r, Math.round(r * 0.52), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(px, py + 8, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Downed revive circle (multiplayer ready!)
    if (player.downed) {
      ctx.strokeStyle = '#ff7b8a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 20, 0, Math.PI * 2);
      ctx.stroke();
      if (player.reviveProgress > 0) {
        ctx.strokeStyle = '#6eff9c';
        ctx.beginPath();
        ctx.arc(px, py, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.reviveProgress);
        ctx.stroke();
      }
    }

    const useFlash = player.hurtFlashTicks > 0 && player.hurtFlashTicks % 2 === 1;
    const img =
      player.facing >= 0
        ? useFlash
          ? sprites.flashRight[frameIdx]
          : sprites.right[frameIdx]
        : useFlash
          ? sprites.flashLeft[frameIdx]
          : sprites.left[frameIdx];

    ctx.save();
    if (player.downed) ctx.globalAlpha = 0.55;
    else if (exhaustTier >= 3) ctx.globalAlpha = 0.72;
    ctx.drawImage(img, Math.round(px - img.width / 2), Math.round(py - img.height + 9));
    ctx.restore();

    // Lightweight deterministic mana-drain wisps when boss exhaustion is active (zero allocations!)
    if (exhaustTier >= 1 && !player.downed) {
      const moteColor =
        exhaustTier >= 3 ? '#ff6b8a' : exhaustTier === 2 ? '#d07aff' : '#8cb8ff';
      ctx.fillStyle = moteColor;
      for (let i = 0; i < 3; i++) {
        const phase = (this.visualTime * (1.2 + exhaustTier * 0.4) + i * 0.33) % 1;
        const mx = Math.round(px + Math.sin(this.visualTime * 4 + i * 2.1) * 7);
        const my = Math.round(py + 4 - phase * 18);
        ctx.fillRect(mx, my, 2, 2);
      }
    }

    // Hexagonal Frieren-inspired defense barrier shield!
    if (player.shieldActive && !player.downed) {
      this.drawHexShield(ctx, px, py - 2, 14);
    }

    // Compact under-foot HP bar when injured (pulsing bright crimson when local player <= 30% HP)
    if (player.hp < player.maxHp && !player.downed) {
      const ratio = Math.max(0, player.hp / player.maxHp);
      const bw = isLowHpLocal ? 22 : 18;
      const pulseBright = isLowHpLocal && Math.sin(this.visualTime * 9) > 0;
      ctx.fillStyle = isLowHpLocal && pulseBright ? '#68121f' : '#141320';
      ctx.fillRect(px - bw / 2 - 1, py + 11, bw + 2, isLowHpLocal ? 5 : 4);
      ctx.fillStyle =
        ratio > 0.3 ? '#4fe07e' : pulseBright ? '#ff8e99' : '#ff3d56';
      ctx.fillRect(px - bw / 2, py + 12, Math.max(1, Math.round(bw * ratio)), isLowHpLocal ? 3 : 2);
    }

    // Overhead player nickname / downed / paralyzed tags are rendered in crisp native HD DOM via syncOverheadTags()
    void showTag;
  }

  private drawHexShield(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
    const rot = this.visualTime * 0.8;
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 232, 255, 0.85)';
    ctx.fillStyle = 'rgba(104, 212, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = rot + (i * Math.PI) / 3;
      const hx = cx + Math.cos(ang) * r;
      const hy = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
    const set = this.atlas.enemies[enemy.type];
    const frameIdx =
      enemy.freezeTimer > 0 || enemy.stunTimer > 0 ? 0 : Math.floor(enemy.animPhase) % 2;
    const ex = Math.round(enemy.x);
    const ey = Math.round(enemy.y);
    const isWisp = enemy.type === 'aqueduct_wisp';
    const isFrostCore = enemy.type === 'frost_core';
    const isFloating = isWisp || enemy.type === 'phantom_eye' || isFrostCore;
    const floatBob = isFloating ? Math.round(Math.sin(this.visualTime * 5 + enemy.id) * 2.5) : 0;

    // Shadow (softer translucent shadow for airborne flyers so hovering over walls reads naturally)
    const isAirborne = this.isAirborneEnemy(enemy);
    ctx.fillStyle =
      isWisp || isFrostCore
        ? 'rgba(18, 52, 74, 0.35)'
        : isAirborne
          ? 'rgba(14, 16, 28, 0.34)'
          : PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(
      ex,
      ey + enemy.radius - 1,
      Math.round(enemy.radius * (isWisp ? 0.65 : 0.85)),
      enemy.isBoss ? 5 : 3,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Boss menacing aura, Frost Core high-priority beacon ring, OR Elite golden ground aura
    if (enemy.isBoss) {
      const pulse = 2 + Math.sin(this.visualTime * (enemy.bossPhase >= 2 ? 9 : 4.5)) * 2;
      ctx.strokeStyle =
        enemy.channelTimer > 0
          ? 'rgba(124, 250, 255, 0.95)'
          : enemy.bossPhase >= 3
            ? 'rgba(255, 84, 210, 0.92)'
            : enemy.bossPhase === 2
              ? 'rgba(255, 68, 92, 0.85)'
              : 'rgba(255, 198, 72, 0.72)';
      ctx.lineWidth = enemy.bossPhase >= 2 || enemy.channelTimer > 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.ellipse(ex, ey + enemy.radius - 1, enemy.radius + 6 + pulse, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isFrostCore) {
      const pulse = 1.8 + Math.sin(this.visualTime * 8 + enemy.id) * 1.8;
      ctx.strokeStyle = 'rgba(124, 250, 255, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(ex, ey + enemy.radius - 1, enemy.radius + 4 + pulse, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (enemy.isElite) {
      ctx.strokeStyle = 'rgba(255, 198, 72, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(ex, ey + enemy.radius - 1, enemy.radius + 4, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const useFlash = enemy.hitFlashTicks > 0;
    const img =
      enemy.facing >= 0
        ? useFlash
          ? set.flashRight[frameIdx]
          : set.right[frameIdx]
        : useFlash
          ? set.flashLeft[frameIdx]
          : set.left[frameIdx];

    ctx.save();
    if (isWisp) {
      ctx.globalAlpha = 0.86;
    }
    ctx.drawImage(
      img,
      Math.round(ex - img.width / 2),
      Math.round(ey - img.height + enemy.radius + 1 + floatBob),
    );
    ctx.restore();

    // Wet droplets indicator
    if (enemy.wetTimer > 0 && enemy.freezeTimer <= 0) {
      const dropY = Math.round(Math.sin(this.visualTime * 8 + enemy.id) * 2);
      ctx.fillStyle = PALETTE.waterBright;
      ctx.fillRect(ex - enemy.radius - 1, ey - 4 + dropY, 2, 3);
      ctx.fillStyle = PALETTE.waterMid;
      ctx.fillRect(ex + enemy.radius, ey - 2 - dropY, 2, 3);
    }

    // Stage 10 Earth Mage Renewable Earth-Yellow Protective Barrier (thick ochre-gold hex dome with cracks!)
    if (enemy.shield > 0 && enemy.shieldMax > 0) {
      const shieldRatio = Math.max(0, Math.min(1, enemy.shield / enemy.shieldMax));
      const domeR = enemy.radius + 7;
      const rot = this.visualTime * 0.55;
      ctx.save();
      ctx.fillStyle =
        enemy.hitFlashTicks > 0 ? 'rgba(255, 232, 145, 0.38)' : 'rgba(214, 152, 42, 0.24)';
      ctx.strokeStyle = enemy.hitFlashTicks > 0 ? '#fff6bd' : '#f2be52';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = rot + (i * Math.PI) / 3;
        const hx = ex + Math.cos(ang) * domeR;
        const hy = ey + 1 + Math.sin(ang) * domeR;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner warm ochre trim
      ctx.strokeStyle = 'rgba(148, 92, 22, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = rot + (i * Math.PI) / 3;
        const hx = ex + Math.cos(ang) * (domeR - 2.5);
        const hy = ey + 1 + Math.sin(ang) * (domeR - 2.5);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      // Visible shield fracture cracks as the Earth Shield wears down (< 65% and < 35%)!
      if (shieldRatio < 0.65) {
        ctx.strokeStyle = '#3b2009';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ex - domeR * 0.65, ey - 5);
        ctx.lineTo(ex - 3, ey + 1);
        ctx.lineTo(ex - domeR * 0.3, ey + 11);
        if (shieldRatio < 0.35) {
          ctx.moveTo(ex + domeR * 0.6, ey - 7);
          ctx.lineTo(ex + 4, ey + 2);
          ctx.lineTo(ex + domeR * 0.45, ey + 10);
          ctx.moveTo(ex - 3, ey + 1);
          ctx.lineTo(ex + 4, ey + 2);
        }
        ctx.stroke();
      }

      // Orbiting ochre earthen plates reinforcing the protective barrier
      for (let k = 0; k < 3; k++) {
        const a = -this.visualTime * 1.9 + (k * Math.PI * 2) / 3;
        const px = Math.round(ex + Math.cos(a) * (domeR + 2));
        const py = Math.round(ey + 1 + Math.sin(a) * (domeR + 2));
        ctx.fillStyle = '#2b1908';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = '#f5c75c';
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
      ctx.restore();
    } else if (enemy.isBoss && enemy.bossPhase >= 2 && enemy.stunTimer <= 0) {
      // Boss Phase 2/3 Armor shimmer (visibly shatters while stunned!)
      ctx.save();
      const shieldR = enemy.radius + 5;
      const isEarthMage = enemy.type === 'boss_earth_mage';
      ctx.strokeStyle =
        enemy.phaseInvulnTimer > 0
          ? 'rgba(255, 240, 140, 0.95)'
          : isEarthMage
            ? enemy.bossPhase >= 3
              ? 'rgba(255, 118, 72, 0.85)'
              : 'rgba(242, 188, 107, 0.78)'
            : enemy.bossPhase >= 3
              ? 'rgba(232, 118, 255, 0.72)'
              : 'rgba(104, 224, 255, 0.68)';
      ctx.lineWidth = enemy.phaseInvulnTimer > 0 ? 2 : 1.2;
      ctx.setLineDash([4, 3]);
      ctx.lineDashOffset = -Math.floor(this.visualTime * 18);
      ctx.beginPath();
      ctx.arc(ex, ey + 2, shieldR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Frost Wyrm Active Crystal Channeling Shield & Countdown Gauge!
    if (enemy.isBoss && enemy.channelTimer > 0 && enemy.channelMax > 0) {
      const remRatio = Math.max(0, Math.min(1, enemy.channelTimer / enemy.channelMax));
      ctx.save();
      ctx.strokeStyle = 'rgba(116, 232, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, enemy.radius + 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = remRatio < 0.3 ? '#ff667a' : '#ffe875';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, enemy.radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remRatio);
      ctx.stroke();
      ctx.restore();
    }

    // Orbiting golden dizzy stars when Boss is stunned!
    if (enemy.stunTimer > 0) {
      const topY = Math.round(ey - img.height + enemy.radius - 2);
      for (let s = 0; s < 3; s++) {
        const ang = this.visualTime * 7 + (s * Math.PI * 2) / 3;
        const sx = Math.round(ex + Math.cos(ang) * 11);
        const sy = Math.round(topY + Math.sin(ang) * 3.5);
        ctx.fillStyle = '#141320';
        ctx.fillRect(sx - 1, sy - 1, 4, 4);
        ctx.fillStyle = '#ffe866';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Frozen crystal block overlay!
    if (enemy.freezeTimer > 0) {
      const fw = img.width + 2;
      const fh = img.height + 1;
      const fx = Math.round(ex - fw / 2);
      const fy = Math.round(ey - fh + enemy.radius + 2 + floatBob);
      ctx.fillStyle = 'rgba(142, 232, 255, 0.36)';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = '#d6fbff';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
      // Diagonal ice shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillRect(fx + 2, fy + 2, 3, 1);
      ctx.fillRect(fx + 2, fy + 3, 1, 2);
    }

    // Discrete crystal hit-pip bar on Frost Cores (8 crisp segments in solo, 12 in co-op!)
    if (isFrostCore) {
      const totalPips = Math.max(1, Math.round(enemy.maxHp));
      const remPips = Math.max(0, Math.ceil(enemy.hp));
      const pipW = totalPips <= 8 ? 3 : 2;
      const gap = 1;
      const totalW = totalPips * pipW + (totalPips - 1) * gap;
      const startX = Math.round(ex - totalW / 2);
      const barY = Math.round(ey - img.height + enemy.radius - 7 + floatBob);
      ctx.fillStyle = '#0e1628';
      ctx.fillRect(startX - 1, barY - 1, totalW + 2, 5);
      for (let k = 0; k < totalPips; k++) {
        const px = startX + k * (pipW + gap);
        ctx.fillStyle = k < remPips ? '#7cf6ff' : '#25334d';
        ctx.fillRect(px, barY, pipW, 3);
        if (k < remPips) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, barY, pipW, 1);
        }
      }
    } else if (enemy.isBoss || enemy.isElite || (enemy.hp < enemy.maxHp && enemy.maxHp >= 35)) {
      const bw = enemy.isBoss ? 34 : enemy.isElite ? 26 : 14;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      const barY = Math.round(
        ey - img.height + enemy.radius - (enemy.isBoss ? 7 : 4) + floatBob,
      );
      ctx.fillStyle = '#141320';
      ctx.fillRect(ex - bw / 2 - 1, barY, bw + 2, enemy.isBoss ? 4 : 3);
      ctx.fillStyle = enemy.isBoss
        ? enemy.bossPhase >= 3
          ? '#d94dff'
          : enemy.bossPhase === 2
            ? '#ff3b5c'
            : '#ff704d'
        : enemy.isElite
          ? '#ff5768'
          : '#ffb84d';
      ctx.fillRect(
        ex - bw / 2,
        barY + 1,
        Math.max(1, Math.round(bw * ratio)),
        enemy.isBoss ? 2 : 1,
      );
      // Thin golden-ochre overhead Earth Shield gauge right above Boss HP bar!
      if (enemy.shield > 0 && enemy.shieldMax > 0) {
        const sRatio = Math.max(0, Math.min(1, enemy.shield / enemy.shieldMax));
        ctx.fillStyle = '#241608';
        ctx.fillRect(ex - bw / 2 - 1, barY - 4, bw + 2, 3);
        ctx.fillStyle = '#f2be52';
        ctx.fillRect(ex - bw / 2, barY - 3, Math.max(1, Math.round(bw * sRatio)), 2);
      }
    }
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    snapshot: RoomSnapshot,
    snapAgeSec = 0,
  ): void {
    for (const p of snapshot.projectiles) {
      const x = Math.round(p.x + p.vx * snapAgeSec);
      const y = Math.round(p.y + p.vy * snapAgeSec);
      if (p.skillId === 'ice_arrow') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        // Sharp crystalline pixel ice lance
        ctx.fillStyle = PALETTE.outline;
        ctx.fillRect(-8, -3, 16, 6);
        ctx.fillStyle = PALETTE.iceDeep;
        ctx.fillRect(-7, -2, 12, 4);
        ctx.fillStyle = PALETTE.iceMid;
        ctx.fillRect(-4, -1, 10, 2);
        ctx.fillStyle = PALETTE.iceBright;
        ctx.fillRect(2, -1, 5, 2);
        ctx.restore();
      } else {
        // Rounded 16-bit pixel water orb
        this.drawPixelWaterOrb(ctx, x, y);
      }
    }
  }

  private drawPixelWaterOrb(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = PALETTE.outline;
    ctx.fillRect(x - 3, y - 5, 6, 10);
    ctx.fillRect(x - 5, y - 3, 10, 6);
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.fillRect(x - 3, y - 4, 6, 8);
    ctx.fillRect(x - 4, y - 3, 8, 6);
    ctx.fillStyle = PALETTE.waterMid;
    ctx.fillRect(x - 2, y - 3, 4, 6);
    ctx.fillRect(x - 3, y - 2, 6, 4);
    ctx.fillStyle = PALETTE.waterBright;
    ctx.fillRect(x - 2, y - 2, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, y - 2, 1, 1);
  }

  private drawOrbitOrbs(ctx: CanvasRenderingContext2D, snapshot: RoomSnapshot): void {
    for (const orb of snapshot.orbitOrbs) {
      this.drawPixelWaterOrb(ctx, Math.round(orb.x), Math.round(orb.y));
    }
  }

  private drawEnemyProjectiles(
    ctx: CanvasRenderingContext2D,
    snapshot: RoomSnapshot,
    snapAgeSec = 0,
  ): void {
    for (const ep of snapshot.enemyProjectiles) {
      const x = Math.round(ep.x + ep.vx * snapAgeSec);
      const y = Math.round(ep.y + ep.vy * snapAgeSec);
      const r = Math.max(4, Math.round(ep.radius));
      if (ep.variant === 'frost') {
        // Razor-sharp crystalline Frost Wyrm shard rotated along its velocity vector!
        const ang = Math.atan2(ep.vy, ep.vx);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = '#0c1c36';
        ctx.beginPath();
        ctx.moveTo(r + 3, 0);
        ctx.lineTo(0, -r + 0.5);
        ctx.lineTo(-r - 2, 0);
        ctx.lineTo(0, r - 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#38a8f5';
        ctx.beginPath();
        ctx.moveTo(r + 2, 0);
        ctx.lineTo(0, -r + 1.5);
        ctx.lineTo(-r - 1, 0);
        ctx.lineTo(0, r - 1.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#d4faff';
        ctx.fillRect(-2, -1, 5, 2);
        ctx.restore();
      } else if (ep.variant === 'earth') {
        // Chunky jagged sandstone boulder hurled by the Earth Mage!
        ctx.fillStyle = '#1c130d';
        ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
        ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
        ctx.fillStyle = '#784824';
        ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#d48d46';
        ctx.fillRect(x - r + 2, y - r + 1, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4));
        ctx.fillStyle = '#f5ca76';
        ctx.fillRect(x - r + 2, y - r + 1, Math.max(2, r - 1), 2);
        ctx.fillStyle = '#fff2c4';
        ctx.fillRect(x - 1, y - 1, 2, 1);
      } else if (ep.variant === 'wisp') {
        ctx.fillStyle = PALETTE.outline;
        ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
        ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
        ctx.fillStyle = '#1e78a6';
        ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#7ef2ff';
        ctx.fillRect(x - r + 2, y - r + 2, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4));
        ctx.fillStyle = '#f2e8ff';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (ep.variant === 'homing') {
        // Distinct violet-gold swirling homing orb from Phantom Eye!
        ctx.fillStyle = PALETTE.outline;
        ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
        ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 118, 0.78)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r + 2 + Math.sin(this.visualTime * 14 + ep.id) * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#7a26c9';
        ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#f07dff';
        ctx.fillRect(x - r + 2, y - r + 2, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4));
        ctx.fillStyle = '#fff3a8';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else {
        ctx.fillStyle = PALETTE.outline;
        ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
        ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
        ctx.fillStyle = '#d92b48';
        ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#ff9157';
        ctx.fillRect(x - r + 2, y - r + 2, Math.max(2, r * 2 - 4), Math.max(2, r * 2 - 4));
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  private drawBeams(ctx: CanvasRenderingContext2D, snapshot: RoomSnapshot): void {
    for (const b of snapshot.beams) {
      const alpha = Math.max(0, b.ttl / b.maxTtl);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = PALETTE.arcaneGold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.arcaneWhite;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRings(ctx: CanvasRenderingContext2D): void {
    for (const r of this.rings) {
      const progress = 1 - r.ttl / r.maxTtl;
      const curR = Math.max(3, r.maxRadius * progress);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(r.x), Math.round(r.y), curR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t.ttl / t.maxTtl) * 1.4);
      ctx.font = t.bold ? 'bold 9px monospace' : '8px monospace';
      const tx = Math.round(t.x);
      const ty = Math.round(t.y);
      ctx.fillStyle = '#141320';
      ctx.fillText(t.text, tx + 1, ty + 1);
      ctx.fillText(t.text, tx - 1, ty);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, tx, ty);
      ctx.restore();
    }
  }
}
