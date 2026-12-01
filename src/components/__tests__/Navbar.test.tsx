import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import Navbar from "../Navbar";
import { renderWithProviders } from "../../test/utils";
import { SESSION_KEY } from "../../auth/session";

describe("Navbar", () => {
  it("shows login and register links when signed out", () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  it("shows the username, dashboard link and logout when signed in", () => {
    renderWithProviders(<Navbar />, { user: "ramez" });
    expect(screen.getByText("ramez")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("clears the session on logout", () => {
    renderWithProviders(<Navbar />, { user: "ramez" });
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });
});
