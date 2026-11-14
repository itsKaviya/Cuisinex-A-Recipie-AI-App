export default function RecipeCard({ recipe, action }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
      <div className="grid sm:grid-cols-[14rem_minmax(0,1fr)]">
        {recipe.image ? (
          <img src={recipe.image} alt={recipe.title} className="h-52 w-full object-cover sm:h-56" />
        ) : (
          <div className="flex h-52 items-center justify-center bg-chalk text-4xl sm:h-56" aria-hidden="true">🍲</div>
        )}
        <div className="min-w-0 space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold leading-snug">{recipe.title}</h3>
            {recipe.cookTime && (
              <span className="shrink-0 rounded-full bg-butter/30 px-2.5 py-1 text-xs font-semibold text-ink/80">
                {recipe.cookTime}
              </span>
            )}
          </div>
          <p className="text-sm leading-6 text-ink/70">{recipe.description}</p>
          {action}
        </div>
        <details className="border-t border-ink/10 bg-chalk/45 sm:col-span-2">
          <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-basil">
            View ingredients and steps
          </summary>
          <div className="grid gap-6 px-5 pb-5 sm:grid-cols-2">
            <section>
              <h4 className="text-sm font-bold">Ingredients</h4>
              <ul className="ml-5 mt-2 list-disc space-y-1 text-sm text-ink/75">
                {recipe.ingredients?.map((ingredient, index) => <li key={index}>{ingredient}</li>)}
              </ul>
            </section>
            <section>
              <h4 className="text-sm font-bold">Steps</h4>
              <ol className="ml-5 mt-2 list-decimal space-y-1 text-sm text-ink/75">
                {recipe.steps?.map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            </section>
          </div>
        </details>
      </div>
    </article>
  );
}
