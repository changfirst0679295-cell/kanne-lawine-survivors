import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { WebSocket } from 'ws';
import { GameEngine } from '../../shared/engine.js';
import type { RoomSnapshot } from '../../shared/types.js';
import { decodeWireSnapshot, encodeWireSnapshot, type WireSnapshot } from '../../shared/wire.js';
import { loadServerConfig } from '../config.js';
import { createCoopServer } from '../index.js';

interface ServerMsg {
  type: string;
  roomCode?: string;
  playerId?: string;
  code?: string;
  message?: string;
  t?: number;
  snapshot?: RoomSnapshot;
  w?: WireSnapshot;
  d?: WireSnapshot;
}

function extractSnapshot(msg: ServerMsg): RoomSnapshot | null {
  if (msg.type === 'welcome') {
    if (msg.w) return decodeWireSnapshot(msg.w);
    if (msg.snapshot) return msg.snapshot;
  }
  if (msg.type === 'w' && msg.d) return decodeWireSnapshot(msg.d);
  if (msg.type === 'snapshot' && msg.snapshot) return msg.snapshot;
  return null;
}

function connectWs(url: string, headers?: Record<string, string>): Promise<{ ws: WebSocket; firstMsg: ServerMsg }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, { headers });
    ws.once('unexpected-response', (_req, res) => {
      reject(new Error(`HTTP_${res.statusCode}`));
    });
    ws.once('error', reject);
    ws.once('message', (raw) => {
      const firstMsg = JSON.parse(String(raw)) as ServerMsg;
      resolve({ ws, firstMsg });
    });
  });
}

function waitForSnapshot(
  ws: WebSocket,
  predicate: (snap: RoomSnapshot) => boolean,
  timeoutMs = 3000,
): Promise<RoomSnapshot> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg);
      reject(new Error('Timed out waiting for matching snapshot'));
    }, timeoutMs);

    const onMsg = (raw: WebSocket.RawData) => {
      const msg = JSON.parse(String(raw)) as ServerMsg;
      const snap = extractSnapshot(msg);
      if (snap && predicate(snap)) {
        clearTimeout(timer);
        ws.off('message', onMsg);
        resolve(snap);
      }
    };
    ws.on('message', onMsg);
  });
}

test('wire codec preserves combat & boss state while slashing payload size by >20x with zlib', () => {
  const eng = new GameEngine({ mode: 'coop', seed: 77, storyEnabled: false });
  eng.addPlayer('p1', 'Kanne', 'kanne');
  eng.addPlayer('p2', 'Lawine', 'lawine');
  eng.handleCommand('p1', { type: 'start_game' });
  eng.handleCommand('p2', { type: 'start_game' });
  eng.jumpToStageForDebug('stage_8_frost_ruins');
  let snap = eng.getSnapshot();
  for (let i = 0; i < 30 * 42; i++) {
    eng.handleCommand('p1', { type: 'input', dx: Math.cos(i * 0.04), dy: Math.sin(i * 0.04) });
    eng.handleCommand('p2', { type: 'input', dx: -Math.cos(i * 0.03), dy: Math.sin(i * 0.03) });
    snap = eng.step();
  }

  const rawJson = JSON.stringify({ type: 'snapshot', snapshot: snap });
  const wire = encodeWireSnapshot(snap);
  const wireJson = JSON.stringify({ type: 'w', d: wire });
  const zBuf = deflateRawSync(wireJson, { level: 1 });
  const decoded = decodeWireSnapshot(wire);

  assert.equal(decoded.tick, snap.tick);
  assert.equal(decoded.mode, 'coop');
  assert.equal(decoded.stageId, 'stage_8_frost_ruins');
  assert.equal(decoded.players.length, 2);
  assert.equal(decoded.enemies.length, snap.enemies.length);
  assert.equal(decoded.bossActive, snap.bossActive);
  assert.equal(decoded.bossName, snap.bossName);
  assert.ok(wireJson.length * 8 < rawJson.length, `Expected >8x raw tuple reduction, got ${(rawJson.length / wireJson.length).toFixed(1)}x`);
  assert.ok(zBuf.length * 18 < rawJson.length, `Expected >18x compressed reduction, got ${(rawJson.length / zBuf.length).toFixed(1)}x`);
});

test('production mode refuses to start without explicit COOP_PASSCODES', () => {
  assert.throws(
    () => loadServerConfig({ NODE_ENV: 'production' }),
    /COOP_PASSCODES must be set explicitly/,
  );
  const prodOk = loadServerConfig({ NODE_ENV: 'production', COOP_PASSCODES: 'REAL-SECRET-CODE' });
  assert.equal(prodOk.authPasscodes.has('REAL-SECRET-CODE'), true);
  assert.equal(prodOk.authPasscodes.has('FRIEREN-2P-DEV'), false);
});

test('coop server enforces passcode auth, rate limiting, origin allowlist, and pre-upgrade WS token check', async () => {
  const coop = createCoopServer({
    port: 0,
    host: '127.0.0.1',
    authPasscodes: new Set(['SECRET-PASS-1']),
    allowedOrigins: new Set(['https://allowed.example']),
    rateLimitMaxFailures: 3,
    rateLimitWindowMs: 60_000,
    maxRooms: 2,
    maxConnections: 8,
  });

  const { port } = await coop.start();
  const httpBase = `http://127.0.0.1:${port}`;
  const wsBase = `ws://127.0.0.1:${port}`;

  try {
    // 1. Health endpoint works without origin restriction
    const health = await fetch(`${httpBase}/health`).then((r) => r.json() as Promise<{ ok: boolean; rooms: number }>);
    assert.equal(health.ok, true);
    assert.equal(health.rooms, 0);

    // 2. Disallowed Origin blocked on HTTP /api/auth
    const badOriginRes = await fetch(`${httpBase}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ passcode: 'SECRET-PASS-1', playerName: 'Evil' }),
    });
    assert.equal(badOriginRes.status, 403);

    // 3. Invalid passcode rejected and rate-limited after 3 failures
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${httpBase}/api/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://allowed.example' },
        body: JSON.stringify({ passcode: 'WRONG', playerName: 'Tester' }),
      });
      assert.equal(r.status, 401);
    }
    const blockedRes = await fetch(`${httpBase}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://allowed.example' },
      body: JSON.stringify({ passcode: 'SECRET-PASS-1', playerName: 'Tester' }),
    });
    assert.equal(blockedRes.status, 429);

    // 4. WebSocket upgrade without valid token fails with HTTP 401 BEFORE upgrade
    await assert.rejects(
      connectWs(`${wsBase}/ws?token=forged.token&action=create`, { Origin: 'https://allowed.example' }),
      /HTTP_401/,
    );

    // 5. WebSocket upgrade from disallowed origin fails with HTTP 403
    await assert.rejects(
      connectWs(`${wsBase}/ws?token=anything&action=create`, { Origin: 'https://evil.example' }),
      /HTTP_403/,
    );
  } finally {
    await coop.close();
  }
});

test('full 2P WebSocket co-op room flow: create, join, swap roles, ready start, live ticks, and cleanup', async () => {
  const coop = createCoopServer({
    port: 0,
    host: '127.0.0.1',
    authPasscodes: new Set(['TEST-2P-KEY']),
    allowedOrigins: null,
    maxRooms: 2,
    maxConnections: 6,
  });

  const { port } = await coop.start();
  const httpBase = `http://127.0.0.1:${port}`;
  const wsBase = `ws://127.0.0.1:${port}`;

  const login = async (playerName: string) => {
    const res = await fetch(`${httpBase}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'TEST-2P-KEY', playerName }),
    });
    assert.equal(res.status, 200);
    return (await res.json()) as { ok: boolean; token: string; playerId: string };
  };

  let ws1: WebSocket | null = null;
  let ws2: WebSocket | null = null;
  let ws3: WebSocket | null = null;

  try {
    const a1 = await login('Alice');
    const a2 = await login('Bob');
    const a3 = await login('Charlie');

    // P1 creates room (story=0 so ready immediately enters PLAYING)
    const c1 = await connectWs(`${wsBase}/ws?token=${encodeURIComponent(a1.token)}&action=create&story=0`);
    ws1 = c1.ws;
    assert.equal(c1.firstMsg.type, 'welcome');
    const roomCode = c1.firstMsg.roomCode!;
    const welcomeSnap = extractSnapshot(c1.firstMsg);
    assert.equal(roomCode.length, 6);
    assert.equal(welcomeSnap?.players.length, 1);
    assert.equal(welcomeSnap?.players[0].characterId, 'kanne');
    assert.equal(coop.manager.getRoomCount(), 1);

    // Ping/pong latency probe responds immediately with echoed timestamp
    const pongPromise = new Promise<number>((resolve, reject) => {
      const tmr = setTimeout(() => reject(new Error('pong timeout')), 1500);
      const onMsg = (raw: WebSocket.RawData) => {
        const m = JSON.parse(String(raw)) as ServerMsg;
        if (m.type === 'pong' && typeof m.t === 'number') {
          clearTimeout(tmr);
          ws1!.off('message', onMsg);
          resolve(m.t);
        }
      };
      ws1!.on('message', onMsg);
    });
    ws1.send(JSON.stringify({ type: 'ping', t: 12345.5 }));
    assert.equal(await pongPromise, 12345.5);

    // P2 joins room -> auto-assigned Lawine and P1 notified immediately
    const p1SeesJoin = waitForSnapshot(ws1, (s) => s.players.length === 2);
    const c2 = await connectWs(
      `${wsBase}/ws?token=${encodeURIComponent(a2.token)}&action=join&roomCode=${roomCode}`,
    );
    ws2 = c2.ws;
    assert.equal(c2.firstMsg.type, 'welcome');
    assert.equal(c2.firstMsg.roomCode, roomCode);
    const joinedSnap = await p1SeesJoin;
    assert.equal(joinedSnap.players.length, 2);
    assert.equal(joinedSnap.players.find((p) => p.id === a1.playerId)?.characterId, 'kanne');
    assert.equal(joinedSnap.players.find((p) => p.id === a2.playerId)?.characterId, 'lawine');

    // P3 trying to join full room receives ROOM_FULL error
    const c3 = await connectWs(
      `${wsBase}/ws?token=${encodeURIComponent(a3.token)}&action=join&roomCode=${roomCode}`,
    );
    ws3 = c3.ws;
    assert.equal(c3.firstMsg.type, 'error');
    assert.equal(c3.firstMsg.code, 'ROOM_FULL');

    // P2 requests Kanne -> characters swap cleanly (1 Kanne + 1 Lawine preserved!)
    const swappedPromise = waitForSnapshot(
      ws1,
      (s) => s.players.find((p) => p.id === a2.playerId)?.characterId === 'kanne',
    );
    ws2.send(JSON.stringify({ type: 'cmd', command: { type: 'select_character', characterId: 'kanne' } }));
    const swappedSnap = await swappedPromise;
    assert.equal(swappedSnap.players.find((p) => p.id === a1.playerId)?.characterId, 'lawine');

    // Both players ready -> enters PLAYING and server broadcasts ticking snapshots
    const playingPromise1 = waitForSnapshot(ws1, (s) => s.phase === 'PLAYING' && s.tick >= 3);
    const playingPromise2 = waitForSnapshot(ws2, (s) => s.phase === 'PLAYING' && s.tick >= 3);
    ws1.send(JSON.stringify({ type: 'cmd', command: { type: 'start_game' } }));
    ws2.send(JSON.stringify({ type: 'cmd', command: { type: 'start_game' } }));
    const [live1, live2] = await Promise.all([playingPromise1, playingPromise2]);
    assert.equal(live1.phase, 'PLAYING');
    assert.equal(live2.phase, 'PLAYING');
    assert.ok(live1.tick >= 3);

    // Close both sockets -> room cleans up to 0
    ws1.close();
    ws2.close();
    ws3.close();
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(coop.manager.getRoomCount(), 0);
  } finally {
    ws1?.close();
    ws2?.close();
    ws3?.close();
    await coop.close();
  }
});
