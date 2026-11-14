import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import RecipeCard from "./RecipeCard.jsx";

export default function RecipeSuggestions({
  refreshKey,
  eyebrow = "A little inspiration",
  heading = "Recipe ideas",
  description = "Five ideas to start, made for what’s already in your pantry.",
}) {
  const [recipes, setRecipes] = useState([]);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recipesRef = useRef([]);
  const requestId = useRef(0);
  const lastAutoKey = useRef(null);

  const generate = useCallback(async (loadMore, searchTerm = "") => {
    const currentRequestId = ++requestId.current;
    setError("");
    setBusy(true);
    if (!loadMore) setSaved({});

    try {
      const { data } = await api.post("/recipes/generate", {
        count: 5,
        searchTerm: searchTerm.trim(),
        excludeTitles: loadMore ? recipesRef.current.slice(-30).map((recipe) => recipe.title) : [],
      });
      if (currentRequestId !== requestId.current) return;
      const nextRecipes = loadMore ? [...recipesRef.current, ...data] : data;
      recipesRef.current = nextRecipes;
      setRecipes(nextRecipes);
    } catch (e) {
      if (currentRequestId === requestId.current) setError(errorMessage(e, "Could not generate recipes"));
    } finally {
      if (currentRequestId === requestId.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (refreshKey === null) return;
    const autoKey = refreshKey === undefined ? "__initial__" : refreshKey;
    if (lastAutoKey.current === autoKey) return;
    lastAutoKey.current = autoKey;

    if (refreshKey === "") {
      requestId.current += 1;
      recipesRef.current = [];
      setRecipes([]);
      setSaved({});
      setError("");
      setBusy(false);
      return;
    }

    setQuery("");
    void generate(false);
  }, [generate, refreshKey]);

  const visibleRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return recipes;
    return recipes.filter((recipe) =>
      [recipe.title, recipe.description, ...(recipe.ingredients || [])]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [query, recipes]);

  const save = async (recipe) => {
    try {
      await api.post("/recipes", recipe);
      setSaved((current) => ({ ...current, [recipe.title]: true }));
    } catch (e) {
      setError(errorMessage(e, "Could not save this recipe"));
    }
  };

  return (
    <section className="mt-12 border-t border-ink/10 pt-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">{eyebrow}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h2>
          <p className="mt-2 text-sm text-ink/65">{description}</p>
        </div>
        <span className="rounded-full bg-butter/30 px-3 py-1.5 text-xs font-semibold text-ink/75">
          {recipes.length} ideas
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="recipe-search">Search recipes</label>
        <input
          id="recipe-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a dish or ingredient"
          className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm placeholder:text-ink/40"
        />
        <button
          type="button"
          onClick={() => generate(recipes.length > 0, query)}
          disabled={busy}
          className="shrink-0 rounded-xl bg-tomato px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-basil disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Finding recipes…" : "Show more recipes"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 font-semibold text-tomato">
          {error} {error.toLowerCase().includes("pantry") && <Link to="/" className="underline">Go to pantry</Link>}
        </p>
      )}

      {recipes.length > 0 && visibleRecipes.length === 0 && (
        <p className="mt-5 rounded-xl border border-ink/10 bg-white p-4 text-sm text-ink/65">
          No current ideas match “{query}”. Choose “Show more recipes” to look for it.
        </p>
      )}
      {!recipes.length && busy && (
        <p className="mt-5 rounded-xl border border-ink/10 bg-white p-4 text-sm text-ink/65">
          Putting together five ideas from your pantry…
        </p>
      )}

      <div className="mt-6 max-w-5xl space-y-4">
        {visibleRecipes.map((recipe, index) => (
          <RecipeCard
            key={`${recipe.title}-${index}`}
            recipe={recipe}
            action={
              <button
                type="button"
                onClick={() => save(recipe)}
                disabled={saved[recipe.title]}
                className="w-full rounded-lg bg-basil py-2.5 text-sm font-bold text-white transition-colors hover:bg-basil-dark disabled:bg-ink/10 disabled:text-ink/45"
              >
                {saved[recipe.title] ? "Saved" : "Save recipe"}
              </button>
            }
          />
        ))}
      </div>
    </section>
  );
}
