import { bytesToHex } from "../lib/encoding";
import { readJson, writeJson } from "../lib/storage";

/**
 * Sessions live in sessionStorage, so they end when the tab closes, and
 * hold no secrets: only the username and timestamps. They expire after
 * 30 minutes without activity or 8 hours in total.
 */
export const SESSION_KEY = "kevwatch.session.v1";
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const ABSOLUTE_TIMEOUT_MS = 8 * 60 * 60 * 1000;

export interface Session {
  id: string;
  username: string;
  issuedAt: number;
  lastActiveAt: number;
}

function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.username === "string" &&
    typeof v.issuedAt === "number" &&
    typeof v.lastActiveAt === "number"
  );
}

export function isExpired(session: Session, now = Date.now()): boolean {
  return (
    now - session.lastActiveAt > IDLE_TIMEOUT_MS ||
    now - session.issuedAt > ABSOLUTE_TIMEOUT_MS
  );
}

export function createSession(username: string, now = Date.now()): Session {
  const session: Session = {
    id: bytesToHex(crypto.getRandomValues(new Uint8Array(16))),
    username,
    issuedAt: now,
    lastActiveAt: now,
  };
  writeJson(sessionStorage, SESSION_KEY, session);
  return session;
}

/** Returns the current session, clearing it if it is invalid or expired. */
export function getSession(now = Date.now()): Session | null {
  const data = readJson(sessionStorage, SESSION_KEY);
  if (!isSession(data) || isExpired(data, now)) {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
  return data;
}

export function touchSession(now = Date.now()): void {
  const session = getSession(now);
  if (session) writeJson(sessionStorage, SESSION_KEY, { ...session, lastActiveAt: now });
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}
