import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { createSession } from "../auth/session";

interface Options {
  route?: string;
  /** Start with a signed-in session for this username. */
  user?: string;
}

export function renderWithProviders(ui: ReactElement, { route = "/", user }: Options = {}) {
  if (user) createSession(user);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}
