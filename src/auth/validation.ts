export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

// A short local blocklist. The breached-password check covers the long tail.
const COMMON_PASSWORDS = new Set([
  "password1234",
  "password12345",
  "123456789012",
  "qwertyuiop12",
  "iloveyou1234",
  "letmein12345",
  "administrator",
  "welcome12345",
  "passwordpassword",
  "qwertyqwerty",
]);

export interface RegistrationInput {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type FieldErrors = Partial<Record<keyof RegistrationInput, string>>;

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/**
 * Password rules follow NIST SP 800-63B: favour length, reject known-bad
 * passwords, and skip arbitrary composition rules (an uppercase letter and a
 * digit), which push users toward predictable patterns like "Password1".
 */
export function validatePassword(password: string, username = ""): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters`;
  }
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return "This password is too common";
  }
  const name = normalizeUsername(username);
  if (name.length >= 3 && lower.includes(name)) {
    return "Password must not contain your username";
  }
  if (/^(.)\1+$/.test(password)) {
    return "Password must not be a single repeated character";
  }
  return null;
}

export function validateRegistration(input: RegistrationInput): FieldErrors {
  const errors: FieldErrors = {};

  if (!USERNAME_PATTERN.test(input.username.trim())) {
    errors.username = "Username must be 3 to 32 characters: letters, numbers, dot, dash or underscore";
  }
  if (input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  const passwordError = validatePassword(input.password, input.username);
  if (passwordError) errors.password = passwordError;
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  return errors;
}
