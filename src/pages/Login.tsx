import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthError } from "../auth/authService";
import Field from "../components/Field";

export default function Login() {
  const { login, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registered = (location.state as { registered?: boolean } | null)?.registered;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login(username, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Something went wrong. Try again.");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <h1 id="login-title">Sign in</h1>
      <p className="subtitle">Track vulnerabilities that attackers are exploiting right now.</p>

      {registered && !error && (
        <p className="alert alert-info" role="status">Account created. Sign in to continue.</p>
      )}
      {sessionExpired && !registered && !error && (
        <p className="alert alert-info" role="status">Your session expired. Sign in again.</p>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <p className="alert" role="alert">{error}</p>}

        <Field
          label="Username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={32}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          maxLength={128}
        />

        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="auth-footer">
        No account? <Link to="/register">Create one</Link>
      </p>
      <p className="demo-note">
        Demo app: accounts are stored in this browser only, as salted PBKDF2 hashes.
      </p>
    </section>
  );
}
