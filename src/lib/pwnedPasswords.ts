import { bytesToHex } from "./encoding";

const RANGE_URL = "https://api.pwnedpasswords.com/range/";

/**
 * Checks a password against Have I Been Pwned's Pwned Passwords corpus
 * using k-anonymity: only the first 5 hex characters of the password's
 * SHA-1 hash leave the browser. The API returns every suffix that shares
 * that prefix (hundreds of them), and the match happens locally.
 *
 * Returns how many breaches the password appears in (0 if none), or null
 * if the check could not be completed. Callers decide whether to fail
 * open or closed; registration fails open so an outage does not block
 * sign-ups.
 */
export async function pwnedPasswordCount(
  password: string,
  { fetchImpl = fetch, timeoutMs = 5_000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<number | null> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
  const hash = bytesToHex(new Uint8Array(digest)).toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  try {
    const response = await fetchImpl(RANGE_URL + prefix, {
      signal: AbortSignal.timeout(timeoutMs),
      referrerPolicy: "no-referrer",
      credentials: "omit",
    });
    if (!response.ok) return null;

    const body = await response.text();
    for (const line of body.split("\n")) {
      const [candidate, count] = line.trim().split(":");
      if (candidate === suffix) {
        const n = Number.parseInt(count ?? "", 10);
        return Number.isFinite(n) ? n : null;
      }
    }
    return 0;
  } catch {
    return null;
  }
}
