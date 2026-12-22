import type { GameTransport, SnapshotListener } from '@shared/transport.js';
import type { ClientCommand, RoomSnapshot } from '@shared/types.js';
import { decodeWireSnapshot, type WireSnapshot } from '@shared/wire.js';

export interface WsConnectOptions {
  serverUrl: string;
  passcode: string;
  playerName: string;
  action: 'create' | 'join';
  roomCode?: string;
  storyEnabled?: boolean;
}

export class CoopConnectError extends Error {
  public readonly code: string;
  public readonly retryAfterSec?: number;

  constructor(code: string, message: string, retryAfterSec?: number) {
    super(message);
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

export function normalizeServerUrls(raw: string): { httpBase: string; wsBase: string } {
  let trimmed = raw.trim().replace(/\/+$/, '').replace(/\/ws$/i, '');
  if (!trimmed) {
    throw new CoopConnectError('MISSING_SERVER_URL', 'Server URL is required.');
  }
  if (!/^(https?|wss?):\/\//i.test(trimmed)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(trimmed);
    trimmed = `${isLocal ? 'http' : 'https'}://${trimmed}`;
  }
  const parsed = new URL(trimmed);
  const httpProto = parsed.protocol === 'wss:' || parsed.protocol === 'https:' ? 'https:' : 'http:';
  const wsProto = httpProto === 'https:' ? 'wss:' : 'ws:';
  const basePath = parsed.pathname.replace(/\/+$/, '');
  return {
    httpBase: `${httpProto}//${parsed.host}${basePath}`,
    wsBase: `${wsProto}//${parsed.host}${basePath}`,
  };
}

/**
 * Authenticated WebSocket transport for 2-Player Online Co-op.
 * Uses compact wire snapshots + perMessageDeflate (~32x smaller than raw JSON)
 * plus live ping/pong RTT telemetry.
 */
export class WsTransport implements GameTransport {
  public readonly mode = 'coop' as const;
  public localPlayerId = 'remote_pending';
  public roomCode: string | null = null;

  private readonly options: WsConnectOptions;
  private ws: WebSocket | null = null;
  private listeners = new Set<SnapshotListener>();
  private disconnectListeners = new Set<(reason: string) => void>();
  private latestSnapshot: RoomSnapshot | null = null;
  private intentionalClose = false;
  private pingTimer: number | null = null;
  private pingMs: number | null = null;

  constructor(options: WsConnectOptions) {
    this.options = options;
  }

  public async connect(): Promise<void> {
    const { httpBase, wsBase } = normalizeServerUrls(this.options.serverUrl);

    if (this.options.action === 'join') {
      const cleanCode = (this.options.roomCode ?? '').trim().toUpperCase();
      if (cleanCode.length < 4) {
        throw new CoopConnectError('INVALID_ROOM_CODE', 'Please enter a valid 6-character room code.');
      }
    }

    // 1. Authenticate over HTTP first to obtain a short-lived signed session token
    let authResp: Response;
    try {
      authResp = await fetch(`${httpBase}/api/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: this.options.passcode,
          playerName: this.options.playerName,
        }),
      });
    } catch {
      throw new CoopConnectError('NETWORK_ERROR', 'Unable to reach co-op server.');
    }

    let authJson: {
      ok?: boolean;
      token?: string;
      playerId?: string;
      code?: string;
      error?: string;
      retryAfterSec?: number;
    };
    try {
      authJson = (await authResp.json()) as typeof authJson;
    } catch {
      throw new CoopConnectError('NETWORK_ERROR', 'Unexpected response from co-op server.');
    }

    if (!authResp.ok || !authJson.ok || !authJson.token) {
      throw new CoopConnectError(
        authJson.code ?? 'AUTH_FAILED',
        authJson.error ?? 'Authentication failed.',
        authJson.retryAfterSec,
      );
    }

    // 2. Open WebSocket with signed token + create/join intent
    const params = new URLSearchParams({
      token: authJson.token,
      action: this.options.action,
      story: this.options.storyEnabled === false ? '0' : '1',
    });
    if (this.options.action === 'join' && this.options.roomCode) {
      params.set('roomCode', this.options.roomCode.trim().toUpperCase());
    }

    const wsUrl = `${wsBase}/ws?${params.toString()}`;
    this.intentionalClose = false;
    this.pingMs = null;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        this.intentionalClose = true;
        ws.close();
        reject(new CoopConnectError('TIMEOUT', 'Connection timed out.'));
      }, 10_000);

      ws.addEventListener('message', (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'pong' && typeof msg.t === 'number') {
          const rtt = Math.max(0, performance.now() - msg.t);
          this.pingMs =
            this.pingMs === null ? Math.round(rtt) : Math.round(this.pingMs * 0.65 + rtt * 0.35);
          return;
        }

        if (msg.type === 'welcome' && (msg.w || msg.snapshot)) {
          this.localPlayerId = String(msg.playerId ?? authJson.playerId ?? 'p_remote');
          this.roomCode = String(msg.roomCode ?? '');
          this.latestSnapshot = msg.w
            ? decodeWireSnapshot(msg.w as WireSnapshot)
            : (msg.snapshot as RoomSnapshot);
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            this.startPingLoop();
            resolve();
          }
          this.emit(this.latestSnapshot);
          return;
        }

        if (msg.type === 'error') {
          const err = new CoopConnectError(
            String(msg.code ?? 'ROOM_ERROR'),
            String(msg.message ?? 'Room error.'),
          );
          if (!settled) {
            settled = true;
            window.clearTimeout(timeoutId);
            this.intentionalClose = true;
            ws.close();
            reject(err);
          }
          return;
        }

        if (msg.type === 'w' && msg.d) {
          this.latestSnapshot = decodeWireSnapshot(msg.d as WireSnapshot);
          this.emit(this.latestSnapshot);
          return;
        }

        if (msg.type === 'snapshot' && msg.snapshot) {
          this.latestSnapshot = msg.snapshot as RoomSnapshot;
          this.emit(this.latestSnapshot);
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timeoutId);
          reject(new CoopConnectError('NETWORK_ERROR', 'WebSocket connection failed.'));
        }
      });

      ws.addEventListener('close', (ev) => {
        window.clearTimeout(timeoutId);
        this.stopPingLoop();
        if (!settled) {
          settled = true;
          reject(
            new CoopConnectError(
              'DISCONNECTED',
              ev.reason || 'Disconnected from co-op server.',
            ),
          );
          return;
        }
        if (!this.intentionalClose) {
          for (const fn of this.disconnectListeners) {
            fn(ev.reason || 'DISCONNECTED');
          }
        }
      });
    });
  }

  public disconnect(): void {
    this.intentionalClose = true;
    this.stopPingLoop();
    this.pingMs = null;
    if (this.ws) {
      try {
        this.ws.close(1000, 'Client left room');
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.listeners.clear();
    this.disconnectListeners.clear();
  }

  public send(command: ClientCommand): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'cmd', command }));
  }

  public onSnapshot(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    if (this.latestSnapshot) {
      listener(this.latestSnapshot);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onDisconnect(listener: (reason: string) => void): () => void {
    this.disconnectListeners.add(listener);
    return () => {
      this.disconnectListeners.delete(listener);
    };
  }

  public getLatestSnapshot(): RoomSnapshot | null {
    return this.latestSnapshot;
  }

  public getPingMs(): number | null {
    return this.pingMs;
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    const sendPing = () => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping', t: performance.now() }));
      }
    };
    sendPing();
    this.pingTimer = window.setInterval(sendPing, 2000);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private emit(snap: RoomSnapshot): void {
    for (const fn of this.listeners) {
      fn(snap);
    }
  }
}
