import { describe, expect, it } from "vitest";
import {
  ABSOLUTE_TIMEOUT_MS,
  IDLE_TIMEOUT_MS,
  SESSION_KEY,
  createSession,
  getSession,
  touchSession,
} from "../session";

describe("session", () => {
  it("stores only non-secret data in sessionStorage", () => {
    createSession("ramez", 1_000);
    const raw = sessionStorage.getItem(SESSION_KEY)!;
    expect(Object.keys(JSON.parse(raw)).sort()).toEqual(["id", "issuedAt", "lastActiveAt", "username"]);
    expect(localStorage.length).toBe(0);
  });

  it("expires after the idle timeout", () => {
    createSession("ramez", 0);
    expect(getSession(IDLE_TIMEOUT_MS)).not.toBeNull();
    expect(getSession(IDLE_TIMEOUT_MS + 1)).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("activity extends the idle timeout but not the absolute one", () => {
    createSession("ramez", 0);
    let now = 0;
    while (now < ABSOLUTE_TIMEOUT_MS) {
      now += IDLE_TIMEOUT_MS / 2;
      touchSession(now);
    }
    expect(getSession(ABSOLUTE_TIMEOUT_MS + 1)).toBeNull();
  });

  it("treats tampered or malformed data as no session", () => {
    sessionStorage.setItem(SESSION_KEY, "{not json");
    expect(getSession()).toBeNull();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: "admin" }));
    expect(getSession()).toBeNull();
  });
});
