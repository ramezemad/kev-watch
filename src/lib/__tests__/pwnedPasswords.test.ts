import { describe, expect, it, vi } from "vitest";
import { pwnedPasswordCount } from "../pwnedPasswords";

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const PREFIX = "5BAA6";
const SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";

const respond = (body: string, ok = true) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(body, { status: ok ? 200 : 503 }));

describe("pwnedPasswordCount", () => {
  it("sends only the 5-character hash prefix", async () => {
    const fetchImpl = respond("");
    await pwnedPasswordCount("password", { fetchImpl });
    const url = String(fetchImpl.mock.calls[0]![0]);
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${PREFIX}`);
    expect(url).not.toContain(SUFFIX);
    expect(new URL(url).pathname).toBe(`/range/${PREFIX}`);
  });

  it("returns the breach count when the suffix matches", async () => {
    const fetchImpl = respond(`0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n${SUFFIX}:9659365\r\n`);
    await expect(pwnedPasswordCount("password", { fetchImpl })).resolves.toBe(9659365);
  });

  it("returns 0 when the suffix is not listed", async () => {
    const fetchImpl = respond("0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n");
    await expect(pwnedPasswordCount("password", { fetchImpl })).resolves.toBe(0);
  });

  it("returns null when the service fails, so callers can decide", async () => {
    await expect(pwnedPasswordCount("password", { fetchImpl: respond("", false) })).resolves.toBeNull();
    const failing = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("network"));
    await expect(pwnedPasswordCount("password", { fetchImpl: failing })).resolves.toBeNull();
  });
});
