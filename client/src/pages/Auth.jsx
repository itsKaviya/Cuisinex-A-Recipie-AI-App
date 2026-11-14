import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { errorMessage } from "../api";

export default function Auth({ mode }) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authenticate(mode, email, password);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Could not reach the server"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto mt-4 max-w-md rounded-2xl border border-ink/10 bg-white p-7 sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">Pantry Chef</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        {isLogin ? "Welcome back" : "Make yourself at home"}
      </h1>
      <p className="mt-2 text-sm text-ink/65">Snap your pantry, get dinner ideas.</p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <label className="block text-sm font-semibold">
          Email
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold">
          Password {!isLogin && <span className="font-normal text-ink/60">(8+ characters)</span>}
          <input
            type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 font-normal"
          />
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-tomato">{error}</p>}
        <button
          disabled={busy}
          className="w-full rounded-lg bg-basil px-4 py-3 font-bold text-white transition-colors hover:bg-basil-dark disabled:opacity-60"
        >
          {busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-sm">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link className="font-semibold text-basil underline underline-offset-2" to={isLogin ? "/register" : "/login"}>
          {isLogin ? "Create an account" : "Log in"}
        </Link>
      </p>
    </div>
  );
}
