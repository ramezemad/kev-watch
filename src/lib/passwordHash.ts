import { base64ToBytes, bytesToBase64, timingSafeEqual } from "./encoding";

/**
 * OWASP's current recommendation for PBKDF2-HMAC-SHA256 is 600,000
 * iterations. Tests use a low count so the suite stays fast; the count is
 * stored with every hash, so verification always uses the right value.
 */
export const PBKDF2_ITERATIONS = import.meta.env.MODE === "test" ? 1_000 : 600_000;

const SALT_BYTES = 16;
const HASH_BITS = 256;

export interface PasswordHash {
  algorithm: "PBKDF2-SHA256";
  iterations: number;
  salt: string; // base64
  hash: string; // base64
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(
  password: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, iterations);
  return {
    algorithm: "PBKDF2-SHA256",
    iterations,
    salt: bytesToBase64(salt),
    hash: bytesToBase64(hash),
  };
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  const candidate = await derive(password, base64ToBytes(stored.salt), stored.iterations);
  return timingSafeEqual(candidate, base64ToBytes(stored.hash));
}

export function isPasswordHash(value: unknown): value is PasswordHash {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.algorithm === "PBKDF2-SHA256" &&
    typeof v.iterations === "number" &&
    Number.isInteger(v.iterations) &&
    v.iterations > 0 &&
    typeof v.salt === "string" &&
    typeof v.hash === "string"
  );
}
