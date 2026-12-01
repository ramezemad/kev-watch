import { describe, expect, it } from "vitest";
import { AuthError, loginUser, registerUser } from "../authService";
import { MAX_FAILED_ATTEMPTS, USERS_KEY, purgeLegacyPlaintextData } from "../userStore";
import { getSession } from "../session";

const PASSWORD = "tidal-lantern-orbit-42";

const register = (username = "ramez") =>
  registerUser({ username, email: `${username}@example.com`, password: PASSWORD, confirmPassword: PASSWORD });

async function expectAuthError(promise: Promise<unknown>, code: AuthError["code"]) {
  const err = await promise.catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).code).toBe(code);
  return err as AuthError;
}

describe("registerUser", () => {
  it("stores a salted hash and never the password", async () => {
    await register();
    const raw = localStorage.getItem(USERS_KEY)!;
    expect(raw).not.toContain(PASSWORD);
    expect(raw).toContain("PBKDF2-SHA256");
  });

  it("rejects a username that differs only in case", async () => {
    await register("ramez");
    await expectAuthError(register("RAMEZ"), "username_taken");
  });

  it("re-validates input instead of trusting the form", async () => {
    await expectAuthError(
      registerUser({ username: "ramez", email: "a@b.co", password: "short", confirmPassword: "short" }),
      "invalid_input",
    );
  });
});

describe("loginUser", () => {
  it("creates a session for valid credentials", async () => {
    await register();
    const session = await loginUser("Ramez", PASSWORD);
    expect(session.username).toBe("ramez");
    expect(getSession()?.id).toBe(session.id);
  });

  it("gives the same error for a wrong password and an unknown user", async () => {
    await register();
    const wrong = await expectAuthError(loginUser("ramez", "wrong-password-123"), "invalid_credentials");
    const unknown = await expectAuthError(loginUser("nobody", PASSWORD), "invalid_credentials");
    expect(wrong.message).toBe(unknown.message);
  });

  it("locks the account after repeated failures, even for the right password", async () => {
    await register();
    for (let i = 0; i < MAX_FAILED_ATTEMPTS; i++) {
      await expectAuthError(loginUser("ramez", "wrong-password-123"), "invalid_credentials");
    }
    const err = await expectAuthError(loginUser("ramez", PASSWORD), "locked");
    expect(err.message).toMatch(/try again in 5 minutes/i);
  });

  it("resets the failure count after a successful login", async () => {
    await register();
    for (let i = 0; i < MAX_FAILED_ATTEMPTS - 1; i++) {
      await loginUser("ramez", "wrong-password-123").catch(() => {});
    }
    await loginUser("ramez", PASSWORD);
    await loginUser("ramez", "wrong-password-123").catch(() => {});
    await expect(loginUser("ramez", PASSWORD)).resolves.toBeTruthy();
  });
});

describe("purgeLegacyPlaintextData", () => {
  it("deletes plaintext records left by the first version of the app", () => {
    localStorage.setItem("users", JSON.stringify([{ username: "old", password: "plaintext" }]));
    localStorage.setItem("loggedUser", JSON.stringify({ username: "old" }));
    purgeLegacyPlaintextData();
    expect(localStorage.getItem("users")).toBeNull();
    expect(localStorage.getItem("loggedUser")).toBeNull();
  });
});
