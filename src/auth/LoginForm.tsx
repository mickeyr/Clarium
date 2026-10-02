import { type SubmitEvent, useState } from "react";
import { type Location, Navigate, useLocation } from "react-router";
import { errorMessage } from "../api";
import { AlertIcon, BookIcon } from "../icons";
import { ThemeToggle } from "../ThemeToggle";
import {
  card,
  errorText,
  inputClass,
  labelText,
  linkText,
  primaryButton,
} from "../ui";
import { useAuth } from "./AuthContext";

export function LoginForm() {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    const from = (location.state as { from?: Location } | null)?.from;
    return (
      <Navigate to={from ? from.pathname + from.search : "/books"} replace />
    );
  }

  const isLogin = mode === "login";

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await (isLogin ? login : register)(username, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen px-4 pt-4 pb-16">
      <div className="mb-8 flex justify-end">
        <ThemeToggle />
      </div>
      <p className="mb-6 flex items-center justify-center gap-2.5 font-serif text-3xl font-semibold">
        <span className="text-accent">
          <BookIcon />
        </span>
        My Library
      </p>
      <main className={`mx-auto max-w-sm ${card} sm:p-8`}>
        <h1 className="mb-5 font-serif text-3xl font-medium">
          {isLogin ? "Sign in" : "Create account"}
        </h1>
        <form onSubmit={submit} className="space-y-5">
          <label className="block">
            <span className={labelText}>Username</span>
            <input
              className={inputClass}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-error" : undefined}
              required
            />
          </label>
          <label className="block">
            <span className={labelText}>Password</span>
            <input
              className={inputClass}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={isLogin ? undefined : 12}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-error" : undefined}
              required
            />
          </label>
          {error && (
            <p id="login-error" role="alert" className={errorText}>
              <AlertIcon />
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className={`${primaryButton} w-full`}
          >
            {isLogin ? "Sign in" : "Create account"}
          </button>
        </form>
        <button
          type="button"
          className={`mt-5 min-h-11 ${linkText}`}
          onClick={() => {
            setMode(isLogin ? "register" : "login");
            setError(null);
          }}
        >
          {isLogin ? "Need an account? Register" : "Have an account? Sign in"}
        </button>
      </main>
    </div>
  );
}
