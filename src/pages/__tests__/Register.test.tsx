import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import Register from "../Register";
import Login from "../Login";
import { renderWithProviders } from "../../test/utils";
import { USERS_KEY } from "../../auth/userStore";
import { pwnedPasswordCount } from "../../lib/pwnedPasswords";

vi.mock("../../lib/pwnedPasswords");

const PASSWORD = "tidal-lantern-orbit-42";

function renderRegister() {
  renderWithProviders(
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Routes>,
    { route: "/register" },
  );
}

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

describe("Register", () => {
  beforeEach(() => {
    vi.mocked(pwnedPasswordCount).mockResolvedValue(0);
  });

  it("shows field errors inline instead of using alert()", () => {
    renderRegister();
    fill({ Username: "ab", Email: "nope", Password: "short", "Confirm password": "other" });
    expect(screen.getByLabelText("Username")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/at least 12 characters/)).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
  });

  it("creates the account without storing the password and returns to sign in", async () => {
    renderRegister();
    fill({ Username: "ramez", Email: "r@example.com", Password: PASSWORD, "Confirm password": PASSWORD });
    expect(await screen.findByText("Account created. Sign in to continue.")).toBeInTheDocument();
    expect(localStorage.getItem(USERS_KEY)).not.toContain(PASSWORD);
  });

  it("blocks a password found in known breaches", async () => {
    vi.mocked(pwnedPasswordCount).mockResolvedValue(52_256);
    renderRegister();
    fill({ Username: "ramez", Email: "r@example.com", Password: PASSWORD, "Confirm password": PASSWORD });
    expect(await screen.findByText(/appeared in 52,256 known data breaches/)).toBeInTheDocument();
    expect(localStorage.getItem(USERS_KEY)).toBeNull();
  });

  it("still registers when the breach check is unavailable", async () => {
    vi.mocked(pwnedPasswordCount).mockResolvedValue(null);
    renderRegister();
    fill({ Username: "ramez", Email: "r@example.com", Password: PASSWORD, "Confirm password": PASSWORD });
    expect(await screen.findByText("Account created. Sign in to continue.")).toBeInTheDocument();
  });
});
