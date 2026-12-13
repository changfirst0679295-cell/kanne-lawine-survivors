import type { ClientCommand, RoomSnapshot } from './types.js';

export type SnapshotListener = (snapshot: RoomSnapshot) => void;

/**
 * Unified client-to-simulation boundary.
 * - Solo mode uses LocalTransport (runs shared/ GameEngine in browser, $0 server cost).
 * - Online 2P mode uses WsTransport (authenticated WebSocket to authoritative server).
 */
export interface GameTransport {
  readonly mode: 'solo' | 'coop';
  readonly localPlayerId: string;
  connect(): Promise<void>;
  disconnect(): void;
  send(command: ClientCommand): void;
  onSnapshot(listener: SnapshotListener): () => void;
  getLatestSnapshot(): RoomSnapshot | null;
}
