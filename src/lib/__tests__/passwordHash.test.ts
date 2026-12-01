import { describe, expect, it } from "vitest";
import { hashPassword, isPasswordHash, verifyPassword } from "../passwordHash";
import { timingSafeEqual } from "../encoding";

describe("passwordHash", () => {
  it("never includes the password in the stored record", async () => {
    const record = await hashPassword("correct horse battery staple");
    expect(JSON.stringify(record)).not.toContain("correct horse");
    expect(record.algorithm).toBe("PBKDF2-SHA256");
  });

  it("uses a random salt, so equal passwords give different hashes", async () => {
    const a = await hashPassword("same password here");
    const b = await hashPassword("same password here");
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });

  it("verifies the right password and rejects a wrong one", async () => {
    const record = await hashPassword("correct horse battery staple");
    await expect(verifyPassword("correct horse battery staple", record)).resolves.toBe(true);
    await expect(verifyPassword("correct horse battery stapler", record)).resolves.toBe(false);
  });

  it("verifies with the iteration count stored in the record", async () => {
    const record = await hashPassword("an older hash", 2_000);
    expect(record.iterations).toBe(2_000);
    await expect(verifyPassword("an older hash", record)).resolves.toBe(true);
  });

  it("recognises well-formed hash records only", async () => {
    expect(isPasswordHash(await hashPassword("whatever123456"))).toBe(true);
    expect(isPasswordHash({ password: "plaintext" })).toBe(false);
    expect(isPasswordHash(null)).toBe(false);
  });
});

describe("timingSafeEqual", () => {
  it("compares byte arrays", () => {
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
  });
});
