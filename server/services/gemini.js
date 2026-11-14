import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-3.5-flash-lite";

export function getGeminiErrorResponse(error) {
  const status = Number(error?.status || error?.statusCode || error?.response?.status);
  const detail = `${error?.message || ""} ${error?.error?.message || ""}`;

  if ([401, 403].includes(status) || (status === 400 && /api.?key|credentials|unauthorized/i.test(detail)))
    return { status: 503, message: "Gemini rejected the API key or its permissions. Check GEMINI_API_KEY in server/.env." };
  if (status === 429)
    return { status: 429, message: "Gemini's request limit or quota was reached. Check the API project's quota and try again later." };
  if (status === 404)
    return { status: 503, message: "The configured Gemini model is unavailable. Check the model name and API access." };
  if (status === 400)
    return { status: 502, message: "Gemini could not process this request. Try a clear JPG, PNG, or WebP image under 5 MB." };
  if ([500, 501, 504].includes(status))
    return { status: 503, message: "Gemini is temporarily unavailable. Please try again shortly." };
  return null;
}

let ai;
function client() {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error("GEMINI_API_KEY is not set");
    err.status = 503;
    throw err;
  }
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return ai;
}

const parseJson = (text) => {
  if (typeof text !== "string" || !text.trim()) throw new Error("AI returned an empty response");
  const cleaned = text.replace(/```(?:json)?|```/gi, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("AI response did not contain a JSON list");
  return JSON.parse(cleaned.slice(start, end + 1));
};

export async function scanImage(base64, mimeType) {
  const res = await client().models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: base64 } },
          {
            text: 'List the food ingredients visible in this image. Respond ONLY with a JSON array of lowercase strings, e.g. ["tomato","cheese"]. If there is no food, respond with [].',
          },
        ],
      },
    ],
    config: { responseMimeType: "application/json" },
  });
  let items;
  try {
    items = parseJson(res.text);
  } catch {
    throw Object.assign(new Error("Could not read food names from the scan response"), { status: 502 });
  }
  if (!Array.isArray(items))
    throw Object.assign(new Error("AI response was not a list of food names"), { status: 502 });
  return [...new Set(items
    .filter((item) => typeof item === "string")
    .map((item) => item.trim().toLowerCase().slice(0, 60))
    .filter(Boolean))].slice(0, 30);
}

export async function generateRecipes({
  ingredients,
  favoriteCuisines,
  dietaryPreferences,
  healthConcerns,
  count,
  excludeTitles,
  searchTerm = "",
}) {
  const preferences = [
    favoriteCuisines && `cuisines: ${favoriteCuisines}`,
    dietaryPreferences && `dietary preferences: ${dietaryPreferences}`,
    healthConcerns && `allergies or health concerns: ${healthConcerns}`,
  ].filter(Boolean).join("; ");
  const res = await client().models.generateContent({
    model: MODEL,
    contents: `Return exactly ${count} distinct, practical recipe ideas using these pantry ingredients: ${ingredients.join(", ")}.
Dietary preferences and health or allergy concerns to follow: ${preferences || "none provided"}.
Treat stated allergies as strict exclusions. Do not claim that recipes treat, prevent, or cure medical conditions.
${searchTerm ? `Prioritize recipes for this search: "${searchTerm}". Suggest close alternatives if needed while using the pantry ingredients.` : ""}
Do not repeat these recipe titles: ${excludeTitles.join(", ") || "none"}.
Respond only as a JSON array with this shape: [{"title":"","description":"","cookTime":"","ingredients":[""],"steps":[""]}].`,
    config: { responseMimeType: "application/json" },
  });
  let recipes;
  try {
    recipes = parseJson(res.text);
  } catch {
    throw Object.assign(new Error("Could not read recipe ideas from the AI response"), { status: 502 });
  }
  if (!Array.isArray(recipes)) throw Object.assign(new Error("AI response was not a recipe list"), { status: 502 });
  return recipes.filter((recipe) => recipe && typeof recipe.title === "string").slice(0, count);
}
