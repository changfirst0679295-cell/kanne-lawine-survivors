import { randomUUID } from 'node:crypto';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { Duplex } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { STAGES } from '../shared/config/stages.js';
import { GameEngine } from '../shared/engine.js';
import {
  SIM_TICK_RATE,
  type CharacterId,
  type ClientCommand,
  type RoomSnapshot,
  type SkillId,
  type StatId,
} from '../shared/types.js';
import { encodeWireSnapshot } from '../shared/wire.js';
import {
  IpRateLimiter,
  sanitizePlayerName,
  signSessionToken,
  verifyPasscode,
  verifySessionToken,
  type SessionPayload,
} from './auth.js';
import { loadServerConfig, type ServerConfig } from './config.js';

const VALID_CHARS = new Set<CharacterId>(['kanne', 'lawine']);
const VALID_SKILLS = new Set<SkillId>([
  'water_bolt',
  'tidal_orb',
  'aqua_orbit',
  'ice_arrow',
  'frost_nova',
  'icicle_drop',
  'zoltraak',
  'defense_barrier',
]);
const VALID_STATS = new Set<StatId>(['power', 'haste', 'area', 'speed', 'vitality', 'magnet']);

export interface ManagedRoom {
  code: string;
  engine: GameEngine;
  createdAt: number;
  lastActivityAt: number;
  sockets: Map<string, WebSocket>;
}

export interface RoomActionError {
  ok: false;
  code: 'SERVER_FULL' | 'ROOM_NOT_FOUND' | 'ROOM_FULL' | 'ROOM_IN_PROGRESS';
  reason: string;
}

export type RoomActionResult = { ok: true; room: ManagedRoom } | RoomActionError;

export function parseClientCommand(raw: unknown): ClientCommand | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  switch (obj.type) {
    case 'select_character':
      return typeof obj.characterId === 'string' && VALID_CHARS.has(obj.characterId as CharacterId)
        ? { type: 'select_character', characterId: obj.characterId as CharacterId }
        : null;
    case 'set_story_enabled':
      return typeof obj.enabled === 'boolean'
        ? { type: 'set_story_enabled', enabled: obj.enabled }
        : null;
    case 'set_start_stage':
      return typeof obj.stageId === 'string' && Boolean(STAGES[obj.stageId])
        ? { type: 'set_start_stage', stageId: obj.stageId }
        : null;
    case 'start_game':
      return { type: 'start_game' };
    case 'input':
      return typeof obj.dx === 'number' &&
        typeof obj.dy === 'number' &&
        Number.isFinite(obj.dx) &&
        Number.isFinite(obj.dy)
        ? { type: 'input', dx: obj.dx, dy: obj.dy }
        : null;
    case 'pick_quick_perk':
      return obj.index === 0 || obj.index === 1 || obj.index === 2
        ? { type: 'pick_quick_perk', index: obj.index }
        : null;
    case 'cutscene_advance':
      return { type: 'cutscene_advance' };
    case 'cutscene_skip':
      return { type: 'cutscene_skip' };
    case 'prep_learn_skill':
      return typeof obj.skillId === 'string' && VALID_SKILLS.has(obj.skillId as SkillId)
        ? { type: 'prep_learn_skill', skillId: obj.skillId as SkillId }
        : null;
    case 'prep_upgrade_skill':
      return typeof obj.skillId === 'string' && VALID_SKILLS.has(obj.skillId as SkillId)
        ? { type: 'prep_upgrade_skill', skillId: obj.skillId as SkillId }
        : null;
    case 'prep_allocate_stat':
      return typeof obj.statId === 'string' && VALID_STATS.has(obj.statId as StatId)
        ? { type: 'prep_allocate_stat', statId: obj.statId as StatId }
        : null;
    case 'prep_ready':
      return typeof obj.ready === 'boolean' ? { type: 'prep_ready', ready: obj.ready } : null;
    case 'return_lobby':
      return { type: 'return_lobby' };
    case 'restart_run':
      return { type: 'restart_run' };
    default:
      return null;
  }
}

/**
 * Authoritative 2P Room Manager running headless shared/GameEngine at 30Hz.
 * Starts its tick loop only while >= 1 room exists (zero idle CPU).
 */
export class CoopRoomManager {
  private readonly config: ServerConfig;
  private readonly rooms = new Map<string, ManagedRoom>();
  private tickHandle: ReturnType<typeof setInterval> | null = null;

  constructor(config: ServerConfig) {
    this.config = config;
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public createRoom(
    hostPlayerId: string,
    hostName: string,
    ws: WebSocket,
    storyEnabled = true,
    seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0,
  ): RoomActionResult {
    if (this.rooms.size >= this.config.maxRooms) {
      return {
        ok: false,
        code: 'SERVER_FULL',
        reason: `Server reached max room limit (${this.config.maxRooms}).`,
      };
    }

    const code = this.generateRoomCode();
    const engine = new GameEngine({ mode: 'coop', seed, storyEnabled });
    engine.addPlayer(hostPlayerId, hostName, 'kanne');

    const now = Date.now();
    const room: ManagedRoom = {
      code,
      engine,
      createdAt: now,
      lastActivityAt: now,
      sockets: new Map([[hostPlayerId, ws]]),
    };
    this.rooms.set(code, room);
    this.ensureTickLoop();
    return { ok: true, room };
  }

  public joinRoom(
    rawCode: string,
    playerId: string,
    playerName: string,
    ws: WebSocket,
  ): RoomActionResult {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, code: 'ROOM_NOT_FOUND', reason: 'Room code not found.' };
    }
    if (room.sockets.size >= 2) {
      return { ok: false, code: 'ROOM_FULL', reason: 'Room is already full (2/2).' };
    }
    if (room.engine.getSnapshot().phase !== 'LOBBY') {
      return {
        ok: false,
        code: 'ROOM_IN_PROGRESS',
        reason: 'This room is already in a run. Wait until players return to lobby.',
      };
    }

    room.engine.addPlayer(playerId, playerName, 'lawine');
    room.sockets.set(playerId, ws);
    room.lastActivityAt = Date.now();
    return { ok: true, room };
  }

  public removePlayer(code: string, playerId: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    room.sockets.delete(playerId);
    room.engine.removePlayer(playerId);
    room.lastActivityAt = Date.now();

    if (room.sockets.size === 0) {
      this.rooms.delete(code);
      this.stopTickLoopIfIdle();
      return;
    }

    this.broadcastSnapshot(room, room.engine.getSnapshot());
  }

  public handleCommand(code: string, playerId: string, cmd: ClientCommand): void {
    const room = this.rooms.get(code);
    if (!room || !room.sockets.has(playerId)) return;
    room.lastActivityAt = Date.now();
    const prevPhase = room.engine.getSnapshot().phase;
    room.engine.handleCommand(playerId, cmd);
    const snap = room.engine.getSnapshot();

    // Broadcast immediately for non-movement UI actions & phase changes (0ms menu latency)
    if (cmd.type !== 'input' || prevPhase !== 'PLAYING' || snap.phase !== 'PLAYING') {
      this.broadcastSnapshot(room, snap);
    }
  }

  public broadcastSnapshot(
    room: ManagedRoom,
    snapshot: RoomSnapshot,
    allowDropIfCongested = false,
  ): void {
    const payload = JSON.stringify({ type: 'w', d: encodeWireSnapshot(snapshot) });
    for (const sock of room.sockets.values()) {
      if (sock.readyState !== WebSocket.OPEN) continue;
      // Backpressure guard: prevent TCP bufferbloat queueing multi-second lag on slow links
      if (allowDropIfCongested && sock.bufferedAmount > 48 * 1024) continue;
      sock.send(payload);
    }
  }

  public shutdown(): void {
    if (this.tickHandle) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
    for (const room of this.rooms.values()) {
      for (const sock of room.sockets.values()) {
        try {
          sock.close(1001, 'Server shutting down');
        } catch {
          // ignore
        }
      }
    }
    this.rooms.clear();
  }

  private ensureTickLoop(): void {
    if (this.tickHandle !== null) return;
    const intervalMs = Math.round(1000 / SIM_TICK_RATE);
    this.tickHandle = setInterval(() => {
      this.tickAll();
    }, intervalMs);
    this.tickHandle.unref?.();
  }

  private stopTickLoopIfIdle(): void {
    if (this.rooms.size === 0 && this.tickHandle !== null) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  private tickAll(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (room.sockets.size === 0 || now - room.lastActivityAt > this.config.idleRoomTimeoutMs) {
        for (const sock of room.sockets.values()) {
          try {
            sock.close(4008, 'Room closed due to inactivity');
          } catch {
            // ignore
          }
        }
        this.rooms.delete(code);
        continue;
      }

      const prevPhase = room.engine.getSnapshot().phase;
      if (prevPhase !== 'PLAYING') {
        continue;
      }

      const snap = room.engine.step();
      room.lastActivityAt = now;
      const phaseChanged = snap.phase !== 'PLAYING';
      // Compact wire + zlib frames are ~1.4 KB -> full 30Hz sync stays under ~0.4 Mbps!
      this.broadcastSnapshot(room, snap, !phaseChanged && snap.events.length === 0);
    }
    this.stopTickLoopIfIdle();
  }

  private generateRoomCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }
}

function getClientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim().length > 0) {
      return xff.split(',')[0].trim();
    }
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function isOriginAllowed(origin: string | undefined, config: ServerConfig): boolean {
  if (!config.allowedOrigins) return true;
  if (!origin) return false;
  return config.allowedOrigins.has(origin.replace(/\/+$/, ''));
}

function applyCorsHeaders(req: IncomingMessage, res: ServerResponse, config: ServerConfig): void {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin, config)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!config.allowedOrigins) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readBoundedJsonBody(req: IncomingMessage, maxBytes = 2048): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text.length > 0 ? JSON.parse(text) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function rejectUpgrade(socket: Duplex, statusCode: number, statusText: string): void {
  socket.write(`HTTP/1.1 ${statusCode} ${statusText}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

export interface CoopServerInstance {
  server: http.Server;
  wss: WebSocketServer;
  manager: CoopRoomManager;
  config: ServerConfig;
  start(): Promise<{ port: number; host: string }>;
  close(): Promise<void>;
}

export function createCoopServer(overrides?: Partial<ServerConfig>): CoopServerInstance {
  const config: ServerConfig = {
    ...loadServerConfig(),
    ...overrides,
  };

  const manager = new CoopRoomManager(config);
  const rateLimiter = new IpRateLimiter(config.rateLimitMaxFailures, config.rateLimitWindowMs);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 2048,
    perMessageDeflate: {
      zlibDeflateOptions: { level: 1 },
      threshold: 256,
    },
  });
  let activeConnections = 0;

  const server = http.createServer(async (req, res) => {
    applyCorsHeaders(req, res, config);

    const urlObj = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' && urlObj.pathname === '/health') {
      sendJson(res, 200, {
        ok: true,
        rooms: manager.getRoomCount(),
        maxRooms: config.maxRooms,
        connections: activeConnections,
        maxConnections: config.maxConnections,
      });
      return;
    }

    if (req.method === 'POST' && urlObj.pathname === '/api/auth') {
      if (!isOriginAllowed(req.headers.origin, config)) {
        sendJson(res, 403, { ok: false, code: 'ORIGIN_FORBIDDEN', error: 'Origin not allowed.' });
        return;
      }

      const ip = getClientIp(req, config.trustProxy);
      const rl = rateLimiter.check(ip);
      if (rl.blocked) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        sendJson(res, 429, {
          ok: false,
          code: 'RATE_LIMITED',
          retryAfterSec: rl.retryAfterSec,
          error: `Too many failed attempts. Retry in ${rl.retryAfterSec}s.`,
        });
        return;
      }

      let body: unknown;
      try {
        body = await readBoundedJsonBody(req, 2048);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'BAD_REQUEST';
        sendJson(res, msg === 'PAYLOAD_TOO_LARGE' ? 413 : 400, {
          ok: false,
          code: 'BAD_REQUEST',
          error: 'Invalid request body.',
        });
        return;
      }

      const rec = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
      const passcode = typeof rec.passcode === 'string' ? rec.passcode : '';
      const playerName = sanitizePlayerName(rec.playerName);
      const check = verifyPasscode(passcode, config);
      if (!check.ok) {
        rateLimiter.recordFailure(ip);
        sendJson(res, 401, {
          ok: false,
          code: check.code ?? 'INVALID_PASSCODE',
          error: check.reason ?? 'Unauthorized.',
        });
        return;
      }

      rateLimiter.recordSuccess(ip);
      const playerId = `p_${randomUUID().slice(0, 10)}`;
      const exp = Date.now() + config.tokenTtlMs;
      const token = signSessionToken({ sub: playerId, name: playerName, exp }, config.tokenSecret);

      sendJson(res, 200, {
        ok: true,
        token,
        playerId,
        playerName,
        expiresAt: exp,
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  });

  // Strict pre-upgrade verification: unauthorized traffic never upgrades to WebSocket!
  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    if (!isOriginAllowed(req.headers.origin, config)) {
      rejectUpgrade(socket, 403, 'Forbidden');
      return;
    }
    if (activeConnections >= config.maxConnections) {
      rejectUpgrade(socket, 503, 'Service Unavailable');
      return;
    }

    const urlObj = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (urlObj.pathname !== '/ws' && urlObj.pathname !== '/') {
      rejectUpgrade(socket, 404, 'Not Found');
      return;
    }

    const token = urlObj.searchParams.get('token');
    const session = verifySessionToken(token, config.tokenSecret);
    if (!session) {
      rejectUpgrade(socket, 401, 'Unauthorized');
      return;
    }

    const action = urlObj.searchParams.get('action') === 'join' ? 'join' : 'create';
    const roomCode = urlObj.searchParams.get('roomCode') ?? '';
    const storyEnabled = urlObj.searchParams.get('story') !== '0';

    // Disable TCP Nagle buffering so small input/snapshot packets flush immediately
    req.socket.setNoDelay?.(true);

    wss.handleUpgrade(req, socket, head, (ws) => {
      handleAuthenticatedSocket(ws, session, action, roomCode, storyEnabled);
    });
  });

  // Keepalive ping prevents idle proxy/Cloud Run drops
  const keepaliveHandle = setInterval(() => {
    for (const client of wss.clients) {
      const alive = (client as WebSocket & { isAlive?: boolean }).isAlive;
      if (alive === false) {
        client.terminate();
        continue;
      }
      (client as WebSocket & { isAlive?: boolean }).isAlive = false;
      client.ping();
    }
  }, 25_000);
  keepaliveHandle.unref?.();

  function handleAuthenticatedSocket(
    ws: WebSocket,
    session: SessionPayload,
    action: 'create' | 'join',
    requestedCode: string,
    storyEnabled: boolean,
  ): void {
    activeConnections += 1;
    (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
    ws.on('pong', () => {
      (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
    });

    const result =
      action === 'join'
        ? manager.joinRoom(requestedCode, session.sub, session.name, ws)
        : manager.createRoom(session.sub, session.name, ws, storyEnabled);

    if (!result.ok) {
      ws.send(
        JSON.stringify({
          type: 'error',
          code: result.code,
          message: result.reason,
        }),
      );
      ws.close(4000, result.code);
      ws.once('close', () => {
        activeConnections = Math.max(0, activeConnections - 1);
      });
      return;
    }

    const room = result.room;
    const initialSnap = room.engine.getSnapshot();
    ws.send(
      JSON.stringify({
        type: 'welcome',
        roomCode: room.code,
        playerId: session.sub,
        w: encodeWireSnapshot(initialSnap),
      }),
    );
    // Notify the other player in the room immediately if someone just joined
    if (room.sockets.size > 1) {
      manager.broadcastSnapshot(room, initialSnap);
    }

    ws.on('message', (raw) => {
      try {
        const text = typeof raw === 'string' ? raw : raw.toString('utf8');
        const msg = JSON.parse(text) as { type?: string; command?: unknown; t?: unknown };
        if (msg.type === 'ping' && typeof msg.t === 'number') {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'pong', t: msg.t }));
          }
          return;
        }
        if (msg.type === 'cmd') {
          const cmd = parseClientCommand(msg.command);
          if (cmd) {
            manager.handleCommand(room.code, session.sub, cmd);
          }
        }
      } catch {
        // Ignore malformed packets safely
      }
    });

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      activeConnections = Math.max(0, activeConnections - 1);
      manager.removePlayer(room.code, session.sub);
    };

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  }

  return {
    server,
    wss,
    manager,
    config,
    start: () =>
      new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(config.port, config.host, () => {
          const addr = server.address();
          const boundPort = typeof addr === 'object' && addr ? addr.port : config.port;
          resolve({ port: boundPort, host: config.host });
        });
      }),
    close: async () => {
      clearInterval(keepaliveHandle);
      manager.shutdown();
      await new Promise<void>((resolve) => wss.close(() => resolve()));
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

// Launch server directly when invoked via `npm run server:dev` or Docker CMD
const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const coop = createCoopServer();
  coop
    .start()
    .then(({ host, port }) => {
      console.log(
        `[CoopServer] Listening on http://${host}:${port} (tick=${SIM_TICK_RATE}Hz, maxRooms=${coop.config.maxRooms}, maxConnections=${coop.config.maxConnections})`,
      );
    })
    .catch((err) => {
      console.error('[CoopServer] Failed to start:', err);
      process.exit(1);
    });
}
