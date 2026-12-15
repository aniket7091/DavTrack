import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../context/Auth";
import { Brand } from "../components/Layout";

export default function SignIn({ register = false }) {
  const { message, signIn } = useAuth();
  const navigate = useNavigate();
  const [visible, show] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { name, email, password, confirm } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (register && !name.trim()) return setError("Enter your full name.");
    if (
      !password.trim() ||
      Array.from(password).length < 8 ||
      new Blob([password]).size > 72
    )
      return setError("Use at least 8 characters and at most 72 bytes.");
    if (register && password !== confirm)
      return setError("Passwords do not match.");
    setError("");
    setBusy(true);
    try {
      await signIn(register ? "register" : "login", {
        ...(register ? { name } : {}),
        email,
        password,
      });
      navigate("/", {
        replace: true,
        state: {
          notice: register
            ? "Account created. Welcome to DevTrack."
            : "Signed in successfully.",
        },
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  const action = register ? "Create account" : "Sign in";
  return (
    <main className="auth">
      <section>
        <Brand />
        <form className="panel stack" onSubmit={submit}>
          <div>
            <h1>{register ? "Create your account" : "Welcome back"}</h1>
            <p>
              {register
                ? "Set up your DevTrack workspace."
                : "Sign in to your DevTrack workspace."}
            </p>
          </div>
          {register && (
            <label>
              Full name
              <input name="name" autoComplete="name" required maxLength={80} />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          <label>
            Password
            <span className="password">
              <input
                name="password"
                aria-label="Password"
                type={visible ? "text" : "password"}
                placeholder={
                  register ? "At least 8 characters" : "Enter your password"
                }
                autoComplete={register ? "new-password" : "current-password"}
                required
              />
              <button
                className="icon"
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {register && (
            <label>
              Confirm password
              <input
                name="confirm"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {(error || message) && <div role="alert">{error || message}</div>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : action}
            <ArrowRight />
          </button>
        </form>
        <p>
          {register ? "Already registered?" : "New to DevTrack?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
