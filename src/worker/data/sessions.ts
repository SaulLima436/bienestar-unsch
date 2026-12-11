import type { AuthContext } from "../auth";
import { createSessionRecord, revokeSession } from "./queries";

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export function newSessionExpiry(now = new Date()): string {
  return new Date(now.getTime() + SESSION_TTL_MS).toISOString();
}

export async function storeSession(
  db: D1Database,
  userId: string,
  token: string,
  now = new Date(),
): Promise<string> {
  const expiresAt = newSessionExpiry(now);
  await createSessionRecord(db, userId, token, expiresAt, now.toISOString());
  return expiresAt;
}

export async function removeSession(db: D1Database, session: AuthContext): Promise<void> {
  await revokeSession(db, session.tokenHash);
}
