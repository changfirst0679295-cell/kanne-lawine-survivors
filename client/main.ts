import './styles.css';
import type { GameTransport } from '@shared/transport.js';
import type { RoomSnapshot } from '@shared/types.js';
import { AudioBus } from './audio/AudioBus.js';
import { applyDocumentLocale, getLocale, getUiStrings, setLocale, toggleLocale } from './i18n.js';
import { GameCanvas } from './render/GameCanvas.js';
import { LocalTransport } from './transport/LocalTransport.js';
import { WsTransport, type WsConnectOptions } from './transport/WsTransport.js';
import { UIController } from './ui/UIController.js';

function loadStoryPreference(): boolean {
  try {
    const saved = localStorage.getItem('kl_story_enabled');
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
}

function resolveInitialCoopSettings(): {
  serverUrl: string;
  roomCode: string;
  openModal: boolean;
} {
  const params = new URLSearchParams(window.location.search);
  const queryCoop = params.get('coop')?.trim() ?? '';
  const queryRoom = (params.get('room')?.trim() ?? '').toUpperCase();

  let savedUrl = '';
  try {
    if (queryCoop) {
      localStorage.setItem('kl_coop_url', queryCoop);
      savedUrl = queryCoop;
    } else {
      savedUrl = localStorage.getItem('kl_coop_url') ?? '';
    }
  } catch {
    savedUrl = queryCoop;
  }

  const envUrl = (import.meta.env.VITE_COOP_WS_URL as string | undefined)?.trim() ?? '';
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const fallbackLocal = isLocalHost ? 'http://127.0.0.1:5189' : '';

  return {
    serverUrl: queryCoop || savedUrl || envUrl || fallbackLocal,
    roomCode: queryRoom,
    openModal: Boolean(queryRoom),
  };
}

function isTypingInInput(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

async function bootstrap(): Promise<void> {
  applyDocumentLocale();
  const canvasEl = document.getElementById('game-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const initialCoop = resolveInitialCoopSettings();
  const audio = new AudioBus();
  const renderer = new GameCanvas(canvasEl);

  let activeTransport: GameTransport = new LocalTransport(loadStoryPreference());
  let unsubSnapshot: (() => void) | null = null;
  let unsubDisconnect: (() => void) | null = null;
  let latestSnapshot: RoomSnapshot | null = null;

  const pressedKeys = new Set<string>();
  let lastSentDx = 0;
  let lastSentDy = 0;

  const resetMovementState = () => {
    pressedKeys.clear();
    lastSentDx = 0;
    lastSentDy = 0;
    renderer.setLocalInput(0, 0);
  };

  let ui!: UIController;

  const attachTransport = (
    nextTransport: GameTransport,
    serverUrl?: string,
    notice: string | null = null,
  ) => {
    unsubSnapshot?.();
    unsubDisconnect?.();
    activeTransport.disconnect();

    activeTransport = nextTransport;
    resetMovementState();

    ui.setSessionContext({
      localPlayerId: nextTransport.localPlayerId,
      roomCode: nextTransport.roomCode ?? null,
      serverUrl,
      notice,
    });

    unsubSnapshot = nextTransport.onSnapshot((snap) => {
      latestSnapshot = snap;
      renderer.ingestSnapshot(snap, nextTransport.localPlayerId);
      audio.syncSnapshot(snap, nextTransport.localPlayerId);
      audio.handleEvents(snap.events, nextTransport.localPlayerId);
      ui.setPingMs(nextTransport.getPingMs?.() ?? null);
      ui.update(snap);
    });

    if (nextTransport.onDisconnect) {
      unsubDisconnect = nextTransport.onDisconnect(() => {
        void switchToSolo(getUiStrings().coopDisconnectedNotice);
      });
    } else {
      unsubDisconnect = null;
    }

    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__KL_DEV__ = {
        get transport() {
          return activeTransport;
        },
        getLocale,
        setLocale,
        toggleLocale,
        fastForwardTicks: (ticks: number) => {
          if (activeTransport instanceof LocalTransport) {
            for (let i = 0; i < ticks; i++) {
              activeTransport.debugStepOnce();
            }
          }
        },
      };
    }
  };

  const switchToSolo = async (notice: string | null = null): Promise<void> => {
    const local = new LocalTransport(loadStoryPreference());
    attachTransport(local, undefined, notice);
    await local.connect();
  };

  const connectCoop = async (options: WsConnectOptions): Promise<void> => {
    const ws = new WsTransport(options);
    await ws.connect();
    attachTransport(ws, options.serverUrl, null);
    const firstSnap = ws.getLatestSnapshot();
    if (firstSnap) {
      latestSnapshot = firstSnap;
      renderer.ingestSnapshot(firstSnap, ws.localPlayerId);
      ui.update(firstSnap);
    }
  };

  ui = new UIController(
    uiRoot,
    activeTransport.localPlayerId,
    (cmd) => activeTransport.send(cmd),
    {
      connectCoop,
      leaveCoop: () => {
        void switchToSolo(null);
      },
      defaultServerUrl: initialCoop.serverUrl,
      initialRoomCode: initialCoop.roomCode,
      openCoopOnBoot: initialCoop.openModal,
    },
    audio,
  );

  // Unlock Web Audio cleanly on first user interaction (browser autoplay policy)
  const unlockOnce = () => {
    audio.unlock();
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  // Connect initial offline solo transport
  unsubSnapshot = activeTransport.onSnapshot((snap) => {
    latestSnapshot = snap;
    renderer.ingestSnapshot(snap, activeTransport.localPlayerId);
    audio.syncSnapshot(snap, activeTransport.localPlayerId);
    audio.handleEvents(snap.events, activeTransport.localPlayerId);
    ui.update(snap);
  });
  await activeTransport.connect();
  audio.tryAutoplay();

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__KL_DEV__ = {
      get transport() {
        return activeTransport;
      },
      getLocale,
      setLocale,
      toggleLocale,
      fastForwardTicks: (ticks: number) => {
        if (activeTransport instanceof LocalTransport) {
          for (let i = 0; i < ticks; i++) {
            activeTransport.debugStepOnce();
          }
        }
      },
    };
  }

  // Keyboard input controller (WASD / Arrow movement + 1/2/3 non-pausing perks + Cutscene Space/Esc)
  const syncMovementInput = () => {
    let dx = 0;
    let dy = 0;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) dx -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) dx += 1;
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) dy -= 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) dy += 1;

    if (dx !== lastSentDx || dy !== lastSentDy) {
      lastSentDx = dx;
      lastSentDy = dy;
      renderer.setLocalInput(dx, dy);
      activeTransport.send({ type: 'input', dx, dy });
    }
  };

  window.addEventListener('keydown', (e) => {
    if (isTypingInInput(e.target)) return;

    if (e.code === 'Escape' && ui.closeTopModal()) {
      e.preventDefault();
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (latestSnapshot?.phase === 'PLAYING') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') {
        activeTransport.send({ type: 'pick_quick_perk', index: 0 });
        return;
      }
      if (e.code === 'Digit2' || e.code === 'Numpad2') {
        activeTransport.send({ type: 'pick_quick_perk', index: 1 });
        return;
      }
      if (e.code === 'Digit3' || e.code === 'Numpad3') {
        activeTransport.send({ type: 'pick_quick_perk', index: 2 });
        return;
      }
    }

    if (latestSnapshot?.phase === 'CUTSCENE') {
      if (e.code === 'Space' || e.code === 'Enter') {
        activeTransport.send({ type: 'cutscene_advance' });
        return;
      }
      if (e.code === 'Escape') {
        activeTransport.send({ type: 'cutscene_skip' });
        return;
      }
    }

    pressedKeys.add(e.code);
    syncMovementInput();
  });

  window.addEventListener('keyup', (e) => {
    if (isTypingInInput(e.target)) return;
    pressedKeys.delete(e.code);
    syncMovementInput();
  });

  window.addEventListener('blur', () => {
    pressedKeys.clear();
    syncMovementInput();
  });

  // 60 FPS pixel rendering loop decoupled from 30Hz simulation ticks
  let lastFrameMs = performance.now();
  const renderLoop = (nowMs: number) => {
    const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    renderer.render(latestSnapshot, activeTransport.localPlayerId, dtSec);
    requestAnimationFrame(renderLoop);
  };
  requestAnimationFrame(renderLoop);
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap game:', err);
});
