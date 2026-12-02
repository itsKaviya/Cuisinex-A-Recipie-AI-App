import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import RecipeSuggestions from "../components/RecipeSuggestions.jsx";

export default function Pantry() {
  const [items, setItems] = useState([]);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const uploadRef = useRef();
  const cameraRef = useRef();

  useEffect(() => {
    api.get("/pantry")
      .then((response) => setItems(response.data))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setItemsLoaded(true));
  }, []);

  const scan = async (file, input) => {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      input.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      input.value = "";
      return;
    }

    setScanning(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await api.post("/pantry/scan", form);
      setItems((prev) => [...data, ...prev]);
    } catch (e) {
      setError(errorMessage(e, "Scan failed"));
    } finally {
      setScanning(false);
      input.value = "";
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError("");
    try {
      const { data } = await api.post("/pantry", {
        name,
        ...(quantity ? { quantity: Number(quantity) } : {}),
        ...(unit ? { unit } : {}),
      });
      setItems((prev) => [data, ...prev]);
      setName("");
      setQuantity("");
      setUnit("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (id) => {
    setError("");
    try {
      await api.delete(`/pantry/${id}`);
      setItems((prev) => prev.filter((i) => i._id !== id));
    } catch (e) {
      setError(errorMessage(e, "Could not remove this item"));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">Make something good</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Your pantry</h1>
          <p className="mt-2 text-ink/65">Keep track of what you have. Find something lovely to make.</p>
        </div>
        <Link to="/activity" className="text-sm font-semibold text-basil underline-offset-4 hover:underline">
          View kitchen activity
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl bg-basil p-6 text-white sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/65">Quick add</p>
          <h2 className="text-lg font-bold">Scan a photo</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-white/75">Take a picture of your fridge or shelf, or choose an existing image. We’ll add the ingredients we find. JPG, PNG, or WebP up to 5 MB.</p>
          <p className="mt-1 text-xs text-white/60">The photo is sent to the AI service to identify ingredients.</p>
          <input
            ref={cameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
            className="sr-only" disabled={scanning}
            onChange={(e) => e.target.files?.[0] && scan(e.target.files[0], e.target)}
          />
          <input
            ref={uploadRef} type="file" accept="image/jpeg,image/png,image/webp"
            className="sr-only" disabled={scanning}
            onChange={(e) => e.target.files?.[0] && scan(e.target.files[0], e.target)}
          />
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button" onClick={() => cameraRef.current?.click()} disabled={scanning}
              className="rounded-full bg-butter px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-60"
            >
              {scanning ? "Scanning…" : "Take a picture"}
            </button>
            <button
              type="button" onClick={() => uploadRef.current?.click()} disabled={scanning}
              className="rounded-full border border-white/40 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
            >
              Choose an image
            </button>
          </div>
        </section>

        <form onSubmit={add} className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tomato">Add an ingredient</p>
          <h2 className="text-lg font-bold">Add by hand</h2>
          <p className="mt-1 text-sm leading-6 text-ink/65">Missed something? Add it to your list. </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="e.g. basmati rice"
              className="w-full rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 text-sm placeholder:text-ink/40 sm:col-span-2"
              aria-label="Ingredient name"
            />

            <button className="w-full rounded-lg bg-tomato px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-basil sm:col-span-1">
              Add
            </button>

            <div className="flex gap-2 sm:col-span-2">
              <input
                type="number"
                min="0.001"
                max="100000"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Amount"
                aria-label="Optional amount"
                className="w-1/2 min-w-0 rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 text-sm placeholder:text-ink/40"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                aria-label="Optional unit"
                className="w-1/2 min-w-0 rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 text-sm text-ink/75"
              >
                <option value="">Unit</option>
                <option value="pcs">pcs</option>
                <option value="g">g</option>
                <option value="kg">kg</option>
                <option value="ml">ml</option>
                <option value="L">L</option>
                <option value="cups">cups</option>
                <option value="tbsp">tbsp</option>
                <option value="tsp">tsp</option>
                <option value="oz">oz</option>
                <option value="lb">lb</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {error && <p role="alert" className="mt-4 font-semibold text-tomato">{error}</p>}

      <div className="mt-10 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">On hand <span className="ml-1 text-sm font-medium text-ink/45">{items.length}</span></h2>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i._id} className="flex items-center gap-2 rounded-full border border-ink/10 bg-white py-1.5 pl-4 pr-2 text-sm">
            <span>{[i.quantity, i.unit, i.name].filter((part) => part != null && part !== "").join(" ")}</span>
            <button
              onClick={() => remove(i._id)} aria-label={`Remove ${i.name}`}
              className="flex h-6 w-6 items-center justify-center rounded-full text-ink/45 transition-colors hover:bg-tomato hover:text-white"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {!items.length && <p className="mt-4 text-sm text-ink/55">Nothing here yet. Scan a photo or add an ingredient to get started.</p>}

      {itemsLoaded && items.length > 0 && (
        <RecipeSuggestions
          refreshKey={items.map((item) => item._id).join(",")}
          eyebrow="Cook something good"
          heading="Recipes from your pantry"
          description="Five fresh ideas using the ingredients you have right now."
        />
      )}
    </div>
  );
}
