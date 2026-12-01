import { isPasswordHash, type PasswordHash } from "../lib/passwordHash";
import { readJson, writeJson } from "../lib/storage";

/**
 * Demo user store kept in localStorage. Only salted PBKDF2 hashes are
 * stored, never passwords. In a real deployment this lives on a server;
 * see "Security model" in the README.
 */
export const USERS_KEY = "kevwatch.users.v1";
export const ATTEMPTS_KEY = "kevwatch.loginAttempts.v1";

// Keys written by the first version of this app, which stored plaintext
// passwords. They are deleted on startup.
export const LEGACY_KEYS = ["users", "loggedUser", "user"] as const;

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 5 * 60 * 1000;

export interface StoredUser {
  username: string;
  email: string;
  password: PasswordHash;
  createdAt: string;
}

interface AttemptRecord {
  failures: number;
  lockedUntil: number | null;
}

function isStoredUser(value: unknown): value is StoredUser {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.username === "string" &&
    typeof v.email === "string" &&
    typeof v.createdAt === "string" &&
    isPasswordHash(v.password)
  );
}

function readUsers(): Record<string, StoredUser> {
  const data = readJson(localStorage, USERS_KEY);
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  const users: Record<string, StoredUser> = {};
  for (const [key, value] of Object.entries(data)) {
    if (isStoredUser(value)) users[key] = value;
  }
  return users;
}

export function purgeLegacyPlaintextData(): void {
  for (const key of LEGACY_KEYS) localStorage.removeItem(key);
}

export function findUser(usernameKey: string): StoredUser | null {
  return readUsers()[usernameKey] ?? null;
}

export function saveUser(usernameKey: string, user: StoredUser): void {
  const users = readUsers();
  users[usernameKey] = user;
  writeJson(localStorage, USERS_KEY, users);
}

function readAttempts(): Record<string, AttemptRecord> {
  const data = readJson(localStorage, ATTEMPTS_KEY);
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  return data as Record<string, AttemptRecord>;
}

/** Milliseconds until the account unlocks, or 0 if it is not locked. */
export function lockoutRemaining(usernameKey: string, now = Date.now()): number {
  const record = readAttempts()[usernameKey];
  if (!record?.lockedUntil) return 0;
  return Math.max(0, record.lockedUntil - now);
}

export function recordFailedAttempt(usernameKey: string, now = Date.now()): void {
  const attempts = readAttempts();
  const previous = attempts[usernameKey];
  const expired = previous?.lockedUntil != null && previous.lockedUntil <= now;
  const failures = (expired ? 0 : (previous?.failures ?? 0)) + 1;
  attempts[usernameKey] = {
    failures,
    lockedUntil: failures >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : null,
  };
  writeJson(localStorage, ATTEMPTS_KEY, attempts);
}

export function clearFailedAttempts(usernameKey: string): void {
  const attempts = readAttempts();
  delete attempts[usernameKey];
  writeJson(localStorage, ATTEMPTS_KEY, attempts);
}
