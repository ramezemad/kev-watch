import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import App from "../App";
import { renderWithProviders } from "../test/utils";
import { fetchKevCatalog } from "../api/kev";

vi.mock("../api/kev");
vi.mock("../lib/pwnedPasswords", () => ({ pwnedPasswordCount: vi.fn().mockResolvedValue(0) }));

const PASSWORD = "tidal-lantern-orbit-42";

describe("App", () => {
  it("redirects signed-out users from the dashboard to sign in", () => {
    renderWithProviders(<App />, { route: "/dashboard" });
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("supports register, sign in and logout end to end", async () => {
    vi.mocked(fetchKevCatalog).mockResolvedValue({ catalogVersion: "test", dateReleased: "", vulnerabilities: [], rejected: 0 });
    renderWithProviders(<App />, { route: "/register" });

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ramez" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "r@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: PASSWORD } });
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: PASSWORD } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await screen.findByText("Account created. Sign in to continue.");
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ramez" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: PASSWORD } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("button", { name: "Logout" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("sends signed-in users away from the sign-in page", () => {
    renderWithProviders(<App />, { route: "/", user: "ramez" });
    expect(screen.queryByRole("heading", { name: "Sign in" })).not.toBeInTheDocument();
  });
});
