import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-2.5-flash-lite"; // check Google's docs if this name is retired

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

const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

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
  });
  const items = parseJson(res.text);
  return Array.isArray(items)
    ? [...new Set(items.map((i) => String(i).trim().toLowerCase().slice(0, 60)).filter(Boolean))].slice(0, 30)
    : [];
}

export async function generateRecipes(ingredients) {
  const res = await client().models.generateContent({
    model: MODEL,
    contents: `Suggest 3 recipes using mostly these ingredients: ${ingredients.join(", ")}.
Respond ONLY with JSON in this shape: [{"title":"","description":"","cookTime":"","ingredients":[""],"steps":[""]}]`,
  });
  const recipes = parseJson(res.text);
  return Array.isArray(recipes) ? recipes.slice(0, 3) : [];
}
