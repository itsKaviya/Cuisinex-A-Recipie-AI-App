import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import RecipeCard from "../components/RecipeCard.jsx";

export default function Saved() {
  const [recipes, setRecipes] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/recipes").then((r) => setRecipes(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  const remove = async (id) => {
    await api.delete(`/recipes/${id}`);
    setRecipes((prev) => prev.filter((r) => r._id !== id));
  };

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">Your collection</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Saved recipes</h1>
      <p className="mt-2 text-ink/65">The ones you’ll want to make again.</p>
      {error && <p role="alert" className="mt-4 font-semibold text-tomato">{error}</p>}
      {recipes && !recipes.length && (
        <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-8 text-center">
          <p className="font-semibold">Nothing saved just yet.</p>
          <p className="mt-1 text-sm text-ink/60">Find a new favorite from your pantry.</p>
          <Link to="/generate" className="mt-4 inline-block rounded-full bg-basil px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-basil-dark">Get some ideas</Link>
        </div>
      )}
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {recipes?.map((r) => (
          <RecipeCard
            key={r._id} recipe={r}
            action={
              <button onClick={() => remove(r._id)} className="w-full rounded-lg border border-tomato/35 py-2.5 text-sm font-bold text-tomato transition-colors hover:bg-tomato hover:text-white">
                Delete
              </button>
            }
          />
        ))}
      </div>
    </div>
  );
}
