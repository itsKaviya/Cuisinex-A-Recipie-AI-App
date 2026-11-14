import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";

const filters = [
  { value: "all", label: "All activity" },
  { value: "added", label: "Added" },
  { value: "removed", label: "Removed" },
  { value: "scanned", label: "Photo scans" },
];

const dateLabel = (value) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (first, second) =>
    first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();

  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
};

const entryTitle = (entry) => {
  if (entry.action === "scanned") {
    const count = Array.isArray(entry.items) ? entry.items.length : 0;
    return `Photo scan · ${count} ${count === 1 ? "ingredient" : "ingredients"} found`;
  }
  const item = [entry.quantity, entry.unit, entry.itemName]
    .filter((part) => part != null && part !== "")
    .join(" ");
  return `${entry.action === "added" ? "Added" : "Removed"} ${item}`;
};

export default function Activity() {
  const [activity, setActivity] = useState([]);
  const [pantryCount, setPantryCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadActivity = async () => {
      try {
        const [activityResponse, pantryResponse] = await Promise.all([
          api.get("/pantry/activity"),
          api.get("/pantry"),
        ]);
        setActivity(activityResponse.data);
        setPantryCount(pantryResponse.data.length);
      } catch (e) {
        setError(errorMessage(e, "Could not load your activity"));
      } finally {
        setLoading(false);
      }
    };
    loadActivity();
  }, []);

  const counts = useMemo(() => ({
    added: activity.filter((entry) => entry.action === "added").length,
    removed: activity.filter((entry) => entry.action === "removed").length,
    scanned: activity.filter((entry) => entry.action === "scanned").length,
  }), [activity]);

  const visibleActivity = useMemo(
    () => filter === "all" ? activity : activity.filter((entry) => entry.action === filter),
    [activity, filter]
  );

  return (
    <div>
      <section className="overflow-hidden rounded-3xl bg-basil text-white">
        <div className="grid gap-6 p-6 sm:p-9 lg:grid-cols-[minmax(0,1.5fr)_minmax(15rem,0.7fr)] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/65">Your kitchen, at a glance</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Pantry activity</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">
              A helpful record of what you added, removed, and identified from photos. Use it to keep your pantry up to date and plan what to cook next.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-5">
            <p className="text-sm font-semibold text-white/70">Currently on hand</p>
            <p className="mt-1 text-4xl font-bold">{loading ? "—" : pantryCount}</p>
            <p className="mt-1 text-sm text-white/65">{pantryCount === 1 ? "pantry item" : "pantry items"}</p>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="mt-5 font-semibold text-tomato">{error}</p>}

      <section className="mt-6 grid gap-3 sm:grid-cols-3" aria-label="Activity summary">
        {[
          { label: "Ingredients added", count: counts.added, color: "bg-butter/25" },
          { label: "Ingredients removed", count: counts.removed, color: "bg-tomato/10" },
          { label: "Photo scans", count: counts.scanned, color: "bg-basil/10" },
        ].map((stat) => (
          <div key={stat.label} className={`rounded-2xl border border-ink/10 ${stat.color} p-5`}>
            <p className="text-sm font-medium text-ink/65">{stat.label} <span className="text-xs">(latest 30)</span></p>
            <p className="mt-1 text-3xl font-bold">{loading ? "—" : stat.count}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(17rem,0.8fr)]">
        <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Activity timeline</h2>
              <p className="mt-1 text-sm text-ink/55">Your 30 most recent pantry updates.</p>
            </div>
            <span className="rounded-full bg-chalk px-3 py-1.5 text-xs font-semibold text-ink/65">
              {activity.length} {activity.length === 1 ? "event" : "events"}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2" aria-label="Filter activity">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                  filter === option.value
                    ? "bg-basil text-white"
                    : "bg-chalk text-ink/65 hover:bg-butter/25"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-ink/55">Loading your pantry history…</p>
          ) : visibleActivity.length ? (
            <ol className="mt-5 space-y-3">
              {visibleActivity.map((entry) => (
                <li key={entry._id} className="flex gap-3 rounded-xl border border-ink/10 p-4">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chalk text-lg"
                  >
                    {entry.action === "scanned" ? "📷" : entry.action === "added" ? "+" : "−"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{entryTitle(entry)}</p>
                    {entry.action === "scanned" && Array.isArray(entry.items) && entry.items.length > 0 && (
                      <p className="mt-1 text-sm leading-5 text-ink/60">{entry.items.join(", ")}</p>
                    )}
                    <p className="mt-1 text-xs text-ink/45">
                      {dateLabel(entry.createdAt)} · {new Date(entry.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-6 rounded-xl bg-chalk/70 p-6 text-center">
              <p className="font-semibold">{activity.length ? "No activity in this category yet" : "Your activity log is ready"}</p>
              <p className="mt-1 text-sm text-ink/60">
                {activity.length ? "Choose another filter to see more updates." : "Add a pantry item or scan a photo to start building your history."}
              </p>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tomato">A useful rhythm</p>
            <h2 className="mt-2 text-lg font-bold">Keep your list fresh</h2>
            <ul className="mt-4 space-y-3 text-sm leading-5 text-ink/70">
              <li><span className="font-bold text-basil">Add</span> ingredients when you shop or unpack groceries.</li>
              <li><span className="font-bold text-basil">Scan</span> a clear photo to quickly identify several items.</li>
              <li><span className="font-bold text-basil">Remove</span> ingredients as you use them, then find recipes from what remains.</li>
            </ul>
            <Link
              to="/"
              className="mt-5 inline-flex rounded-full bg-tomato px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-basil"
            >
              Open my pantry
            </Link>
          </section>
          <section className="rounded-2xl bg-butter/25 p-5">
            <p className="text-sm font-bold">A little planning goes a long way</p>
            <p className="mt-2 text-sm leading-6 text-ink/70">
              Add amounts when you know them. Your recipe ideas can then make better use of what you have on hand.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
