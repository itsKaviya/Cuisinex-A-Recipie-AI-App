import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import { useAuth } from "../AuthContext.jsx";
import RecipeCard from "../components/RecipeCard.jsx";

export default function Generate() {
  const { user, refreshUser } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [saved, setSaved] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setError("");
    setBusy(true);
    setSaved({});
    try {
      const { data } = await api.post("/recipes/generate");
      setRecipes(data);
      refreshUser();
    } catch (e) {
      setError(errorMessage(e, "Could not generate recipes"));
    } finally {
      setBusy(false);
    }
  };

  const save = async (r, idx) => {
    try {
      await api.post("/recipes", r);
      setSaved((s) => ({ ...s, [idx]: true }));
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">A little inspiration</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Recipe ideas</h1>
      <p className="mt-2 text-ink/65">Good things to make with what’s already in your pantry.</p>
      {user?.limits && (
        <p className="mt-3 text-sm text-ink/55">
          Requests used this month: {user.usage.recipeRequests} of {user.limits.recipeRequests}
        </p>
      )}

      <button
        onClick={generate} disabled={busy}
        className="mt-5 rounded-full bg-tomato px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-basil disabled:opacity-60"
      >
        {busy ? "Cooking up ideas…" : "Suggest 3 recipes"}
      </button>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-tomato">
          {error} {error.includes("pantry") && <Link to="/" className="underline">Go to pantry</Link>}
        </p>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {recipes.map((r, idx) => (
          <RecipeCard
            key={idx} recipe={r}
            action={
              <button
                onClick={() => save(r, idx)} disabled={saved[idx]}
                className="w-full rounded-lg bg-basil py-2.5 text-sm font-bold text-white transition-colors hover:bg-basil-dark disabled:bg-ink/10 disabled:text-ink/45"
              >
                {saved[idx] ? "Saved" : "Save recipe"}
              </button>
            }
          />
        ))}
      </div>
    </div>
  );
}
