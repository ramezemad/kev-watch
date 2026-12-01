import { describe, expect, it } from "vitest";
import { validatePassword, validateRegistration } from "../validation";

const valid = {
  username: "ramez",
  email: "ramez@example.com",
  password: "tidal-lantern-orbit-42",
  confirmPassword: "tidal-lantern-orbit-42",
};

describe("validatePassword", () => {
  it("accepts a long passphrase without composition rules", () => {
    expect(validatePassword("tidal lantern orbit")).toBeNull();
  });

  it("rejects short, common, repeated or username-based passwords", () => {
    expect(validatePassword("Short1")).toMatch(/at least 12/);
    expect(validatePassword("password1234")).toMatch(/too common/);
    expect(validatePassword("aaaaaaaaaaaaaa")).toMatch(/repeated/);
    expect(validatePassword("ramez-is-great-1", "Ramez")).toMatch(/username/);
    expect(validatePassword("x".repeat(129) + "y")).toMatch(/at most 128/);
  });
});

describe("validateRegistration", () => {
  it("returns no errors for valid input", () => {
    expect(validateRegistration(valid)).toEqual({});
  });

  it("reports each invalid field", () => {
    const errors = validateRegistration({
      username: "a b",
      email: "not-an-email",
      password: "short",
      confirmPassword: "different",
    });
    expect(Object.keys(errors).sort()).toEqual(["confirmPassword", "email", "password", "username"]);
  });
});
