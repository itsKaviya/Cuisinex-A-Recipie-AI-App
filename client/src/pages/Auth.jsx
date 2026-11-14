import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { errorMessage } from "../api";

export default function Auth({ mode }) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authenticate(mode, email, password, displayName);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Could not reach the server"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[65vh] max-w-5xl items-center gap-8 py-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
      <section className="max-w-xl py-4 lg:py-10">
        <p className="mt-9 text-xs font-bold uppercase tracking-[0.16em] text-tomato">From pantry to plate</p>
        <h1 className="mt-3 max-w-lg text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Make something good with what you have.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-ink/65">
          A little help planning what to cook, using the ingredients already in your kitchen.
        </p>
        <ul className="mt-7 space-y-4">
          {[
            ["Keep your pantry organized", "Add ingredients and amounts by hand, or scan a photo."],
            ["Find your next favorite", "Get five recipe ideas at a time, with more when you need them."],
            ["Make it yours", "Save recipes and tailor suggestions to your preferences."],
          ].map(([title, description]) => (
            <li key={title} className="flex gap-3">
              <span aria-hidden="true" className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-butter/40 text-xs font-bold text-basil">✓</span>
              <div>
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="mt-0.5 text-sm leading-6 text-ink/60">{description}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-7 border-l-2 border-butter pl-3 text-xs leading-5 text-ink/55">
          Recipe suggestions are for inspiration and are not medical advice.
        </p>
      </section>

      <section className="w-full rounded-2xl border border-ink/10 bg-white p-7 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">
          {isLogin ? "Good to have you back" : "Get started"}
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight">
          {isLogin ? "Welcome back" : "Create your account"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink/65">
          {isLogin ? "Sign in to pick up where you left off." : "Your kitchen, your recipes, all in one place."}
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          {!isLogin && (
            <label className="block text-sm font-semibold">
              Your name <span className="font-normal text-ink/50">(optional)</span>
              <input
                type="text" autoComplete="name" maxLength={80} value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
              />
            </label>
          )}
          <label className="block text-sm font-semibold">
            Email
            <input
              type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
            />
          </label>
          <label className="block text-sm font-semibold">
            Password {!isLogin && <span className="font-normal text-ink/60">(at least 8 characters)</span>}
            <input
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required minLength={8} maxLength={100} value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
            />
            <button
              type="button" onClick={() => setShowPassword((shown) => !shown)}
              aria-pressed={showPassword}
              className="mt-2 text-xs font-semibold text-basil underline underline-offset-2"
            >
              {showPassword ? "Hide password" : "Show password"}
            </button>
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-tomato">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-basil px-4 py-3 font-bold text-white transition-colors hover:bg-basil-dark disabled:opacity-60"
          >
            {busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-sm">
          {isLogin ? "New to CuisiNex? " : "Already have an account? "}
          <Link className="font-semibold text-basil underline underline-offset-2" to={isLogin ? "/register" : "/login"}>
            {isLogin ? "Create an account" : "Log in"}
          </Link>
        </p>
      </section>
    </div>
  );
}
