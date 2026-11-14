export default function RecipeCard({ recipe, action }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
      {recipe.image ? (
        <img src={recipe.image} alt={recipe.title} className="h-48 w-full object-cover" />
      ) : (
        <div className="flex h-48 items-center justify-center bg-chalk text-4xl" aria-hidden="true">🍲</div>
      )}
      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug">{recipe.title}</h3>
          {recipe.cookTime && (
            <span className="shrink-0 rounded-full bg-butter/30 px-2.5 py-1 text-xs font-semibold text-ink/80">
              {recipe.cookTime}
            </span>
          )}
        </div>
        <p className="text-sm leading-6 text-ink/70">{recipe.description}</p>

        <details className="group">
          <summary className="cursor-pointer text-sm font-semibold text-basil">View ingredients and steps</summary>
          <h4 className="mt-3 text-sm font-bold">Ingredients</h4>
          <ul className="ml-5 list-disc space-y-1 text-sm text-ink/75">
            {recipe.ingredients?.map((i, n) => <li key={n}>{i}</li>)}
          </ul>
          <h4 className="mt-3 text-sm font-bold">Steps</h4>
          <ol className="ml-5 list-decimal space-y-1 text-sm text-ink/75">
            {recipe.steps?.map((s, n) => <li key={n}>{s}</li>)}
          </ol>
        </details>

        {action}
      </div>
    </article>
  );
}
