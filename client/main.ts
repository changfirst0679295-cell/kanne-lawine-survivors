import './styles.css';
import type { RoomSnapshot } from '@shared/types.js';
import { AudioBus } from './audio/AudioBus.js';
import { applyDocumentLocale, getLocale, setLocale, toggleLocale } from './i18n.js';
import { GameCanvas } from './render/GameCanvas.js';
import { LocalTransport } from './transport/LocalTransport.js';
import { UIController } from './ui/UIController.js';

function loadStoryPreference(): boolean {
  try {
    const saved = localStorage.getItem('kl_story_enabled');
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
}

async function bootstrap(): Promise<void> {
  applyDocumentLocale();
  const canvasEl = document.getElementById('game-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const transport = new LocalTransport(loadStoryPreference());
  const audio = new AudioBus();
  const renderer = new GameCanvas(canvasEl);
  const ui = new UIController(uiRoot, transport.localPlayerId, (cmd) => transport.send(cmd));

  let latestSnapshot: RoomSnapshot | null = null;

  transport.onSnapshot((snap) => {
    latestSnapshot = snap;
    renderer.ingestSnapshot(snap);
    audio.handleEvents(snap.events);
    ui.update(snap);
  });

  await transport.connect();

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__KL_DEV__ = {
      transport,
      getLocale,
      setLocale,
      toggleLocale,
      fastForwardTicks: (ticks: number) => {
        for (let i = 0; i < ticks; i++) {
          transport.debugStepOnce();
        }
      },
    };
  }

  // Keyboard input controller (WASD / Arrow movement + 1/2/3 non-pausing perks + Cutscene Space/Esc)
  const pressedKeys = new Set<string>();
  let lastSentDx = 0;
  let lastSentDy = 0;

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
      transport.send({ type: 'input', dx, dy });
    }
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (latestSnapshot?.phase === 'PLAYING') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') {
        transport.send({ type: 'pick_quick_perk', index: 0 });
        return;
      }
      if (e.code === 'Digit2' || e.code === 'Numpad2') {
        transport.send({ type: 'pick_quick_perk', index: 1 });
        return;
      }
      if (e.code === 'Digit3' || e.code === 'Numpad3') {
        transport.send({ type: 'pick_quick_perk', index: 2 });
        return;
      }
    }

    if (latestSnapshot?.phase === 'CUTSCENE') {
      if (e.code === 'Space' || e.code === 'Enter') {
        transport.send({ type: 'cutscene_advance' });
        return;
      }
      if (e.code === 'Escape') {
        transport.send({ type: 'cutscene_skip' });
        return;
      }
    }

    pressedKeys.add(e.code);
    syncMovementInput();
  });

  window.addEventListener('keyup', (e) => {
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
    renderer.render(latestSnapshot, transport.localPlayerId, dtSec);
    requestAnimationFrame(renderLoop);
  };
  requestAnimationFrame(renderLoop);
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap game:', err);
});
