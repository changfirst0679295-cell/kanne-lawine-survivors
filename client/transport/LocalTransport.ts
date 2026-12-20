import { GameEngine } from '@shared/engine.js';
import type { GameTransport, SnapshotListener } from '@shared/transport.js';
import { SIM_DT, type ClientCommand, type RoomSnapshot } from '@shared/types.js';

/**
 * Zero-server solo transport: runs the exact same headless `shared/GameEngine`
 * directly inside the browser at a fixed 30Hz timestep.
 */
export class LocalTransport implements GameTransport {
  public readonly mode = 'solo' as const;
  public readonly localPlayerId = 'local_p1';
  public readonly roomCode = null;

  private engine: GameEngine;
  private listeners = new Set<SnapshotListener>();
  private latestSnapshot: RoomSnapshot | null = null;
  private accumulator = 0;
  private lastTimeMs = 0;
  private rafId: number | null = null;

  constructor(storyEnabled = true) {
    this.engine = new GameEngine({
      mode: 'solo',
      seed: (Date.now() ^ 0x5f3759df) >>> 0,
      storyEnabled,
    });
    this.engine.addPlayer(this.localPlayerId, 'Player 1', 'kanne');
  }

  public async connect(): Promise<void> {
    this.latestSnapshot = this.engine.getSnapshot();
    this.emit(this.latestSnapshot);
    this.lastTimeMs = performance.now();
    this.loop(this.lastTimeMs);
  }

  public disconnect(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.listeners.clear();
  }

  public send(command: ClientCommand): void {
    this.engine.handleCommand(this.localPlayerId, command);
    // Immediately emit state updates for responsive UI clicks (lobby, cutscene, prep)
    const snap = this.engine.getSnapshot();
    this.latestSnapshot = snap;
    this.emit(snap);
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

  public getLatestSnapshot(): RoomSnapshot | null {
    return this.latestSnapshot;
  }

  /** Helper for local dev fast-forwarding without touching production gameplay. */
  public debugStepOnce(): RoomSnapshot {
    const snap = this.engine.step();
    this.latestSnapshot = snap;
    this.emit(snap);
    return snap;
  }

  public debugJumpStage(stageId: string): RoomSnapshot {
    this.engine.jumpToStageForDebug(stageId);
    const snap = this.engine.getSnapshot();
    this.latestSnapshot = snap;
    this.emit(snap);
    return snap;
  }

  private loop = (nowMs: number): void => {
    const dtSec = Math.min(0.1, Math.max(0, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    this.accumulator += dtSec;

    let stepped = false;
    while (this.accumulator >= SIM_DT) {
      this.accumulator -= SIM_DT;
      const snap = this.engine.step();
      this.latestSnapshot = snap;
      this.emit(snap);
      stepped = true;
    }

    if (!stepped && !this.latestSnapshot) {
      this.latestSnapshot = this.engine.getSnapshot();
      this.emit(this.latestSnapshot);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private emit(snap: RoomSnapshot): void {
    for (const listener of this.listeners) {
      listener(snap);
    }
  }
}
