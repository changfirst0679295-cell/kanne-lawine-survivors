import { randomBytes } from 'node:crypto';

/**
 * Server configuration with strict cost-cap & anti-abuse guardrails
 * for authenticated 2P Co-op rooms (local dev & GCP Cloud Run ready).
 */
export interface ServerConfig {
  port: number;
  host: string;
  maxRooms: number;
  maxConnections: number;
  idleRoomTimeoutMs: number;
  authPasscodes: Set<string>;
  tokenSecret: string;
  tokenTtlMs: number;
  allowedOrigins: Set<string> | null;
  rateLimitMaxFailures: number;
  rateLimitWindowMs: number;
  trustProxy: boolean;
}

export function loadServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const isProd = env.NODE_ENV === 'production';
  const rawCodes = env.COOP_PASSCODES ?? (isProd ? '' : 'FRIEREN-2P-DEV');
  const authPasscodes = new Set(
    rawCodes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

  if (isProd && authPasscodes.size === 0) {
    throw new Error(
      'COOP_PASSCODES must be set explicitly when NODE_ENV=production (refusing to use dev default).',
    );
  }

  const rawOrigins = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    port: Number(env.PORT ?? 5189),
    host: env.HOST ?? '0.0.0.0',
    maxRooms: Number(env.MAX_ROOMS ?? 6),
    maxConnections: Number(env.MAX_CONNECTIONS ?? 16),
    idleRoomTimeoutMs: Number(env.IDLE_ROOM_TIMEOUT_MS ?? 300_000),
    authPasscodes,
    tokenSecret: env.COOP_TOKEN_SECRET?.trim() || randomBytes(32).toString('hex'),
    tokenTtlMs: Number(env.COOP_TOKEN_TTL_MS ?? 2 * 60 * 60 * 1000),
    allowedOrigins: rawOrigins.length > 0 ? new Set(rawOrigins) : null,
    rateLimitMaxFailures: Number(env.AUTH_RATE_LIMIT_MAX ?? 5),
    rateLimitWindowMs: Number(env.AUTH_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000),
    trustProxy: env.TRUST_PROXY !== '0',
  };
}
