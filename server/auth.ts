import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { ServerConfig } from './config.js';

export interface AuthResult {
  ok: boolean;
  code?: 'MISSING_PASSCODE' | 'INVALID_PASSCODE';
  reason?: string;
}

export interface SessionPayload {
  sub: string;
  name: string;
  exp: number;
}

function sha256Buf(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Constant-time passcode check against server-only COOP_PASSCODES env var.
 * Secrets never live in client bundles.
 */
export function verifyPasscode(passcode: string | undefined, config: ServerConfig): AuthResult {
  const trimmed = passcode?.trim() ?? '';
  if (trimmed.length === 0) {
    return {
      ok: false,
      code: 'MISSING_PASSCODE',
      reason: 'Invite passcode is required.',
    };
  }

  const inputHash = sha256Buf(trimmed);
  let matched = false;
  for (const allowed of config.authPasscodes) {
    const allowedHash = sha256Buf(allowed);
    if (timingSafeEqual(inputHash, allowedHash)) {
      matched = true;
    }
  }

  if (!matched) {
    return {
      ok: false,
      code: 'INVALID_PASSCODE',
      reason: 'Invalid invite passcode.',
    };
  }
  return { ok: true };
}

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Mage';
  const cleaned = raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : 'Mage';
}

export function signSessionToken(payload: SessionPayload, secret: string): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0 || dot !== token.lastIndexOf('.')) return null;

  const encodedPayload = token.slice(0, dot);
  const sigStr = token.slice(dot + 1);
  if (!encodedPayload || !sigStr) return null;

  const expectedSig = createHmac('sha256', secret).update(encodedPayload).digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigStr, 'base64url');
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.name !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (nowMs >= parsed.exp) return null;
    return {
      sub: parsed.sub,
      name: sanitizePlayerName(parsed.name),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

interface FailureRecord {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory IP rate limiter blocking brute-force login attempts
 * before they can reach WebSocket upgrade or game simulation.
 */
export class IpRateLimiter {
  private readonly maxFailures: number;
  private readonly windowMs: number;
  private readonly records = new Map<string, FailureRecord>();

  constructor(maxFailures: number, windowMs: number) {
    this.maxFailures = Math.max(1, maxFailures);
    this.windowMs = Math.max(1000, windowMs);
  }

  public check(ip: string, nowMs = Date.now()): { blocked: boolean; retryAfterSec: number } {
    const rec = this.records.get(ip);
    if (!rec) return { blocked: false, retryAfterSec: 0 };
    if (nowMs >= rec.resetAt) {
      this.records.delete(ip);
      return { blocked: false, retryAfterSec: 0 };
    }
    if (rec.count >= this.maxFailures) {
      return {
        blocked: true,
        retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - nowMs) / 1000)),
      };
    }
    return { blocked: false, retryAfterSec: 0 };
  }

  public recordFailure(ip: string, nowMs = Date.now()): void {
    this.prune(nowMs);
    const existing = this.records.get(ip);
    if (!existing || nowMs >= existing.resetAt) {
      this.records.set(ip, { count: 1, resetAt: nowMs + this.windowMs });
    } else {
      existing.count += 1;
      existing.resetAt = nowMs + this.windowMs;
    }
  }

  public recordSuccess(ip: string): void {
    this.records.delete(ip);
  }

  private prune(nowMs: number): void {
    if (this.records.size < 256) return;
    for (const [key, rec] of this.records.entries()) {
      if (nowMs >= rec.resetAt) {
        this.records.delete(key);
      }
    }
  }
}
