import type { ServerConfig } from './config.js';

export interface AuthResult {
  ok: boolean;
  reason?: string;
}

/**
 * Lightweight zero-database host passcode authentication.
 * Only the room host needs a valid passcode; invited P2 joins via 6-char room code.
 */
export function verifyHostPasscode(passcode: string | undefined, config: ServerConfig): AuthResult {
  if (!passcode || passcode.trim().length === 0) {
    return { ok: false, reason: '需要輸入雙人連線通行碼才能建立房間。' };
  }
  if (!config.authPasscodes.has(passcode.trim())) {
    return { ok: false, reason: '通行碼無效或已過期。' };
  }
  return { ok: true };
}
