import { useCallback, useEffect, useRef, useState } from "react";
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
  const [foodType, setFoodType] = useState("");
  const [recipeFocus, setRecipeFocus] = useState("");
  const [saved, setSaved] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recipesRef = useRef([]);
  const requestId = useRef(0);
  const lastAutoKey = useRef(null);
  const previousSearch = useRef(null);
  const searchTimer = useRef(null);

  const generate = useCallback(async (loadMore, searchTerm = "", selectedFoodType = "", selectedFocus = "") => {
    const currentRequestId = ++requestId.current;
    setError("");
    setBusy(true);
    if (!loadMore) {
      setSaved({});
      recipesRef.current = [];
      setRecipes([]);
    }

    try {
      const { data } = await api.post("/recipes/generate", {
        count: 5,
        searchTerm: searchTerm.trim(),
        foodType: selectedFoodType,
        recipeFocus: selectedFocus,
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
    previousSearch.current = JSON.stringify(["", foodType, recipeFocus]);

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
    void generate(false, "", foodType, recipeFocus);
  }, [generate, refreshKey]);

  useEffect(() => {
    const searchTerm = query.trim();
    const searchState = JSON.stringify([searchTerm, foodType, recipeFocus]);
    if (previousSearch.current === null) {
      previousSearch.current = searchState;
      return;
    }

    const [previousTerm, previousFoodType, previousFocus] = JSON.parse(previousSearch.current);
    previousSearch.current = searchState;
    const filtersChanged = previousFoodType !== foodType || previousFocus !== recipeFocus;
    const termWasCleared = previousTerm.length >= 2 && !searchTerm;
    if (searchTerm.length < 2 && !foodType && !recipeFocus && !filtersChanged && !termWasCleared) return;

    requestId.current += 1;
    setBusy(false);
    searchTimer.current = window.setTimeout(() => {
      void generate(false, searchTerm, foodType, recipeFocus);
    }, 500);
    return () => window.clearTimeout(searchTimer.current);
  }, [foodType, generate, query, recipeFocus]);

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
          {recipes.length}{query.trim() ? ` matches for “${query.trim()}”` : " ideas"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.55fr)_minmax(12rem,0.55fr)]">
        <label className="sr-only" htmlFor="recipe-search">Search recipes</label>
        <input
          id="recipe-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Start typing a dish or ingredient"
          className="min-w-0 rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm placeholder:text-ink/40"
        />
        <label className="sr-only" htmlFor="recipe-food-type">Food type</label>
        <select
          id="recipe-food-type"
          value={foodType}
          onChange={(event) => setFoodType(event.target.value)}
          className="rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm"
        >
          <option value="">Any food type</option>
          <option value="vegetarian">Vegetarian</option>
          <option value="non-vegetarian">Non-vegetarian</option>
          <option value="vegan">Vegan</option>
        </select>
        <label className="sr-only" htmlFor="recipe-focus">Recipe category</label>
        <select
          id="recipe-focus"
          value={recipeFocus}
          onChange={(event) => setRecipeFocus(event.target.value)}
          className="rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm"
        >
          <option value="">Any recipe focus</option>
          <option value="high-protein">High-protein / gym</option>
          <option value="healthy">Health-conscious</option>
          <option value="low-sodium">Low sodium</option>
          <option value="low-carb">Low carb</option>
          <option value="gluten-free">Gluten-free</option>
          <option value="dairy-free">Dairy-free</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            window.clearTimeout(searchTimer.current);
            void generate(false, query, foodType, recipeFocus);
          }}
          disabled={busy}
          className="rounded-xl bg-tomato px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-basil disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Finding recipes…" : "Search with AI"}
        </button>
        <p className="self-center text-xs text-ink/55">Results update as you type. Search works even with an empty pantry.</p>
      </div>

      {error && (
        <p role="alert" className="mt-4 font-semibold text-tomato">
          {error} {error.toLowerCase().includes("pantry") && <Link to="/" className="underline">Go to pantry</Link>}
        </p>
      )}

      {query.trim().length >= 2 && recipes.length === 0 && !busy && !error && (
        <p className="mt-5 rounded-xl border border-ink/10 bg-white p-4 text-sm text-ink/65">
          No recipes came back for “{query}”. Try another search or adjust the food type and category.
        </p>
      )}
      {!recipes.length && busy && (
        <p className="mt-5 rounded-xl border border-ink/10 bg-white p-4 text-sm text-ink/65">
          {query.trim()
            ? `Searching for recipes matching “${query.trim()}”…`
            : "Putting together five ideas from your pantry…"}
        </p>
      )}

      <div className="mt-6 max-w-5xl space-y-4">
        {recipes.map((recipe, index) => (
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
      {recipes.length > 0 && (
        <button
          type="button"
          onClick={() => {
            window.clearTimeout(searchTimer.current);
            void generate(true, query, foodType, recipeFocus);
          }}
          disabled={busy}
          className="mt-5 rounded-full border border-basil px-5 py-2.5 text-sm font-bold text-basil transition-colors hover:bg-basil hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Finding recipes…" : "Find more matching recipes"}
        </button>
      )}
    </section>
  );
}
