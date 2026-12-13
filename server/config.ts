/**
 * Server configuration with strict cost-cap guardrails for authenticated 2P rooms.
 */
export interface ServerConfig {
  port: number;
  host: string;
  maxRooms: number;
  idleRoomTimeoutMs: number;
  authPasscodes: Set<string>;
}

export function loadServerConfig(): ServerConfig {
  const rawCodes = process.env.COOP_PASSCODES ?? 'FRIEREN-2P-DEV';
  const authPasscodes = new Set(
    rawCodes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

  return {
    port: Number(process.env.PORT ?? 5189),
    host: process.env.HOST ?? '127.0.0.1',
    maxRooms: Number(process.env.MAX_ROOMS ?? 20),
    idleRoomTimeoutMs: Number(process.env.IDLE_ROOM_TIMEOUT_MS ?? 180_000),
    authPasscodes,
  };
}
