export default function RecipeCard({ recipe, action }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
      <div className="grid sm:grid-cols-[14rem_minmax(0,1fr)]">
        <img
          src={recipe.image || "/recipe-fallback.svg"}
          alt={`${recipe.title} recipe`}
          onError={(event) => {
            if (!event.currentTarget.src.endsWith("/recipe-fallback.svg"))
              event.currentTarget.src = "/recipe-fallback.svg";
          }}
          className="h-52 w-full bg-chalk object-cover sm:h-56"
        />
        <div className="min-w-0 space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold leading-snug">{recipe.title}</h3>
            {recipe.cookTime && (
              <span className="shrink-0 rounded-full bg-butter/30 px-2.5 py-1 text-xs font-semibold text-ink/80">
                {recipe.cookTime}
              </span>
            )}
          </div>
          {(recipe.foodType || recipe.category) && (
            <div className="flex flex-wrap gap-2">
              {recipe.foodType && (
                <span className="rounded-full bg-basil/10 px-2.5 py-1 text-xs font-semibold capitalize text-basil">
                  {recipe.foodType}
                </span>
              )}
              {recipe.category && (
                <span className="rounded-full bg-butter/30 px-2.5 py-1 text-xs font-semibold capitalize text-ink/80">
                  {recipe.category}
                </span>
              )}
            </div>
          )}
          <p className="text-sm leading-6 text-ink/70">{recipe.description}</p>
          {recipe.missingIngredients?.length > 0 && (
            <div role="status" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              <span className="font-bold">Missing ingredients:</span>{" "}
              {recipe.missingIngredients.join(", ")}
            </div>
          )}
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
