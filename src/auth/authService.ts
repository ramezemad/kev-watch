import { hashPassword, verifyPassword, type PasswordHash } from "../lib/passwordHash";
import { createSession, type Session } from "./session";
import {
  clearFailedAttempts,
  findUser,
  lockoutRemaining,
  recordFailedAttempt,
  saveUser,
} from "./userStore";
import { normalizeUsername, validateRegistration, type RegistrationInput } from "./validation";

export type AuthErrorCode = "invalid_credentials" | "locked" | "username_taken" | "invalid_input";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

// One message for "no such user" and "wrong password", so the login form
// does not reveal which usernames exist.
const INVALID_CREDENTIALS = "Invalid username or password";

// Hash checked when the user does not exist, so a missing account takes as
// long to reject as a wrong password (no timing side channel).
let dummyHash: Promise<PasswordHash> | null = null;
function getDummyHash(): Promise<PasswordHash> {
  dummyHash ??= hashPassword("dummy-password-for-timing");
  return dummyHash;
}

export async function registerUser(input: RegistrationInput): Promise<void> {
  const errors = validateRegistration(input);
  const first = Object.values(errors)[0];
  if (first) throw new AuthError("invalid_input", first);

  const key = normalizeUsername(input.username);
  if (findUser(key)) {
    throw new AuthError("username_taken", "That username is not available");
  }

  saveUser(key, {
    username: input.username.trim(),
    email: input.email.trim(),
    password: await hashPassword(input.password),
    createdAt: new Date().toISOString(),
  });
}

export async function loginUser(username: string, password: string): Promise<Session> {
  const key = normalizeUsername(username);

  const remaining = lockoutRemaining(key);
  if (remaining > 0) {
    const minutes = Math.ceil(remaining / 60_000);
    throw new AuthError(
      "locked",
      `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    );
  }

  const user = findUser(key);
  const valid = await verifyPassword(password, user?.password ?? (await getDummyHash()));

  if (!user || !valid) {
    recordFailedAttempt(key);
    throw new AuthError("invalid_credentials", INVALID_CREDENTIALS);
  }

  clearFailedAttempts(key);
  return createSession(user.username);
}
