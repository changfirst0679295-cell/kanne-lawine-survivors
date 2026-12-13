import { GameEngine } from '../shared/engine.js';
import { SIM_TICK_RATE, type ClientCommand, type RoomSnapshot } from '../shared/types.js';
import { verifyHostPasscode } from './auth.js';
import { loadServerConfig, type ServerConfig } from './config.js';

export interface ManagedRoom {
  code: string;
  engine: GameEngine;
  createdAt: number;
  lastActivityAt: number;
  playerIds: Set<string>;
}

/**
 * Authoritative 2P Room Manager skeleton.
 * Ready to bind to WebSocket (`ws` or Cloudflare Durable Objects) in Milestone 2
 * without changing a single line inside `shared/`.
 */
export class CoopRoomManager {
  private readonly config: ServerConfig;
  private readonly rooms = new Map<string, ManagedRoom>();

  constructor(config: ServerConfig) {
    this.config = config;
  }

  public createRoom(
    hostPlayerId: string,
    hostName: string,
    passcode: string,
    seed = Date.now() & 0xffffffff,
  ): { ok: true; room: ManagedRoom } | { ok: false; reason: string } {
    const auth = verifyHostPasscode(passcode, this.config);
    if (!auth.ok) {
      return { ok: false, reason: auth.reason ?? '認證失敗' };
    }
    if (this.rooms.size >= this.config.maxRooms) {
      return {
        ok: false,
        reason: `雙人伺服器已達上限 (${this.config.maxRooms} 房)，請稍候或先遊玩免伺服器單人模式。`,
      };
    }

    const code = this.generateRoomCode();
    const engine = new GameEngine({ mode: 'coop', seed, storyEnabled: true });
    engine.addPlayer(hostPlayerId, hostName, 'kanne');

    const now = Date.now();
    const room: ManagedRoom = {
      code,
      engine,
      createdAt: now,
      lastActivityAt: now,
      playerIds: new Set([hostPlayerId]),
    };
    this.rooms.set(code, room);
    return { ok: true, room };
  }

  public joinRoom(
    code: string,
    playerId: string,
    playerName: string,
  ): { ok: true; room: ManagedRoom } | { ok: false; reason: string } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) {
      return { ok: false, reason: '找不到此房間碼。' };
    }
    if (room.playerIds.size >= 2) {
      return { ok: false, reason: '此房間已滿（上限 2 人：康涅＋拉比涅）。' };
    }
    room.engine.addPlayer(playerId, playerName, 'lawine');
    room.playerIds.add(playerId);
    room.lastActivityAt = Date.now();
    return { ok: true, room };
  }

  public handleCommand(code: string, playerId: string, cmd: ClientCommand): void {
    const room = this.rooms.get(code);
    if (!room || !room.playerIds.has(playerId)) return;
    room.lastActivityAt = Date.now();
    room.engine.handleCommand(playerId, cmd);
  }

  public tickAll(): Map<string, RoomSnapshot> {
    const now = Date.now();
    const snapshots = new Map<string, RoomSnapshot>();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt > this.config.idleRoomTimeoutMs) {
        this.rooms.delete(code);
        continue;
      }
      snapshots.set(code, room.engine.step());
    }
    return snapshots;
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

// Entrypoint stub when launched directly with `npm run server:dev`
if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = loadServerConfig();
  console.log(
    `[CoopServer Skeleton] Ready for Milestone 2 WebSocket binding on ${cfg.host}:${cfg.port} (tick=${SIM_TICK_RATE}Hz, maxRooms=${cfg.maxRooms})`,
  );
}
