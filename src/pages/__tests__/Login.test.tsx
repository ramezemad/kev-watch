import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import Login from "../Login";
import { renderWithProviders } from "../../test/utils";
import { registerUser } from "../../auth/authService";

const PASSWORD = "tidal-lantern-orbit-42";

function renderLogin() {
  renderWithProviders(
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/dashboard" element={<p>Dashboard page</p>} />
    </Routes>,
  );
}

function submit(username: string, password: string) {
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: username } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("Login", () => {
  beforeEach(async () => {
    await registerUser({ username: "ramez", email: "r@example.com", password: PASSWORD, confirmPassword: PASSWORD });
  });

  it("renders labelled fields with password-manager hints", () => {
    renderLogin();
    expect(screen.getByLabelText("Username")).toHaveAttribute("autocomplete", "username");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  });

  it("asks for both fields before submitting", () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your username and password");
  });

  it("navigates to the dashboard on success", async () => {
    renderLogin();
    submit("ramez", PASSWORD);
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
  });

  it("shows a generic error and clears the password on failure", async () => {
    renderLogin();
    submit("ramez", "wrong-password-123");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password");
    await waitFor(() => expect(screen.getByLabelText("Password")).toHaveValue(""));
  });
});
