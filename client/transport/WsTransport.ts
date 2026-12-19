import type { GameTransport, SnapshotListener } from '@shared/transport.js';
import type { ClientCommand, RoomSnapshot } from '@shared/types.js';
import { getLocale } from '../i18n.js';

export interface WsConnectOptions {
  endpointUrl: string;
  passcode?: string;
  roomCode?: string;
  playerName: string;
}

/**
 * Authenticated WebSocket transport adapter reserved for Milestone 2 (Online 2P Co-op).
 * Implements the exact same `GameTransport` contract as `LocalTransport` so the UI
 * and pixel renderer require zero rewrites when online co-op goes live.
 */
export class WsTransport implements GameTransport {
  public readonly mode = 'coop' as const;
  public readonly localPlayerId = 'remote_pending';

  private readonly options: WsConnectOptions;
  private listeners = new Set<SnapshotListener>();
  private latestSnapshot: RoomSnapshot | null = null;

  constructor(options: WsConnectOptions) {
    this.options = options;
  }

  public async connect(): Promise<void> {
    throw new Error(
      getLocale() === 'en'
        ? `Online 2P co-op server (${this.options.endpointUrl}) is coming soon. Play offline solo mode in the meantime!`
        : `雙人認證伺服器 (${this.options.endpointUrl}) 即將開放，目前請先暢玩本機單人冒險！`,
    );
  }

  public disconnect(): void {
    this.listeners.clear();
  }

  public send(_command: ClientCommand): void {
    // Milestone 2: serialize ClientCommand over WebSocket
  }

  public onSnapshot(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getLatestSnapshot(): RoomSnapshot | null {
    return this.latestSnapshot;
  }
}
