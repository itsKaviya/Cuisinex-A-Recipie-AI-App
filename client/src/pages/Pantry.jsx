import { useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../api";
import { useAuth } from "../AuthContext.jsx";

export default function Pantry() {
  const { user, refreshUser } = useAuth();
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  useEffect(() => {
    api.get("/pantry").then((r) => setItems(r.data)).catch((e) => setError(errorMessage(e)));
  }, []);

  const scan = async (file) => {
    if (!file) return;
    setError("");
    setScanning(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await api.post("/pantry/scan", form);
      setItems((prev) => [...data, ...prev]);
      refreshUser();
    } catch (e) {
      setError(errorMessage(e, "Scan failed"));
    } finally {
      setScanning(false);
      fileRef.current.value = "";
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const { data } = await api.post("/pantry", { name });
      setItems((prev) => [data, ...prev]);
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (id) => {
    await api.delete(`/pantry/${id}`);
    setItems((prev) => prev.filter((i) => i._id !== id));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">Make something good</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Your pantry</h1>
          <p className="mt-2 text-ink/65">Keep track of what you have. Find something lovely to make.</p>
        </div>
        {user?.limits && (
          <p className="rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-sm text-ink/65">
            Photo scans <span className="font-semibold text-ink">{user.usage.scans} / {user.limits.scans}</span>
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl bg-basil p-6 text-white sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/65">Quick add</p>
          <h2 className="text-lg font-bold">Scan a photo</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-white/75">Take a picture of your fridge or shelf and we’ll add what we find.</p>
          <input
            ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" id="scan"
            onChange={(e) => scan(e.target.files[0])}
          />
          <label
            htmlFor="scan"
            className={`mt-5 inline-block cursor-pointer rounded-full bg-butter px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white ${scanning ? "opacity-60" : ""}`}
          >
            {scanning ? "Scanning…" : "Choose photo"}
          </label>
        </section>

        <form onSubmit={add} className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tomato">Add an ingredient</p>
          <h2 className="text-lg font-bold">Add by hand</h2>
          <p className="mt-1 text-sm leading-6 text-ink/65">Missed something? Add it to your list.</p>
          <div className="mt-4 flex gap-2">
            <input
              value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. basmati rice"
              className="min-w-0 flex-1 rounded-lg border border-ink/15 bg-chalk/50 px-3 py-2.5 text-sm placeholder:text-ink/40" aria-label="Ingredient name"
            />
            <button className="rounded-lg bg-tomato px-5 text-sm font-bold text-white transition-colors hover:bg-basil">Add</button>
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
            {i.name}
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
    </div>
  );
}
