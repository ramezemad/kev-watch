import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loginUser, registerUser } from "../auth/authService";
import { clearSession, getSession, touchSession } from "../auth/session";
import { purgeLegacyPlaintextData } from "../auth/userStore";
import type { RegistrationInput } from "../auth/validation";

export interface AuthUser {
  username: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  /** Set when the last session ended because it timed out. */
  sessionExpired: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (input: RegistrationInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const EXPIRY_CHECK_MS = 30_000;
const ACTIVITY_EVENTS = ["pointerdown", "keydown"] as const;

function currentUser(): AuthUser | null {
  const session = getSession();
  return session ? { username: session.username } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    purgeLegacyPlaintextData();
    return currentUser();
  });
  const [sessionExpired, setSessionExpired] = useState(false);

  const login = useCallback(async (username: string, password: string) => {
    const session = await loginUser(username, password);
    setSessionExpired(false);
    setUser({ username: session.username });
  }, []);

  const register = useCallback((input: RegistrationInput) => registerUser(input), []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  // Extend the session on activity and end it once it has expired.
  useEffect(() => {
    if (!user) return;

    const onActivity = () => touchSession();
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity);

    const timer = window.setInterval(() => {
      if (!getSession()) {
        setSessionExpired(true);
        setUser(null);
      }
    }, EXPIRY_CHECK_MS);

    return () => {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity);
      window.clearInterval(timer);
    };
  }, [user]);

  const value = useMemo(
    () => ({ user, sessionExpired, login, register, logout }),
    [user, sessionExpired, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
