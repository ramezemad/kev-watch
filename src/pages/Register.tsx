import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthError } from "../auth/authService";
import {
  PASSWORD_MIN_LENGTH,
  validateRegistration,
  type FieldErrors,
  type RegistrationInput,
} from "../auth/validation";
import Field from "../components/Field";
import { pwnedPasswordCount } from "../lib/pwnedPasswords";

const EMPTY_FORM: RegistrationInput = { username: "", email: "", password: "", confirmPassword: "" };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<RegistrationInput>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (key: keyof RegistrationInput) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setFieldErrors((errs) => ({ ...errs, [key]: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateRegistration(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const breaches = await pwnedPasswordCount(form.password);
      if (breaches) {
        setFieldErrors({
          password: `This password has appeared in ${breaches.toLocaleString("en-US")} known data breaches. Choose a different one.`,
        });
        return;
      }
      await register(form);
      navigate("/", { replace: true, state: { registered: true } });
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <h1 id="register-title">Create an account</h1>
      <p className="subtitle">Use a long passphrase you don't use anywhere else.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="alert" role="alert">{formError}</p>}

        <Field
          label="Username"
          name="username"
          autoComplete="username"
          value={form.username}
          onChange={update("username")}
          error={fieldErrors.username}
          maxLength={32}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update("email")}
          error={fieldErrors.email}
          maxLength={254}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update("password")}
          error={fieldErrors.password}
          hint={`At least ${PASSWORD_MIN_LENGTH} characters. A few random words work well.`}
          maxLength={128}
        />
        <Field
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={update("confirmPassword")}
          error={fieldErrors.confirmPassword}
          maxLength={128}
        />

        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Checking..." : "Create account"}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/">Sign in</Link>
      </p>
    </section>
  );
}
