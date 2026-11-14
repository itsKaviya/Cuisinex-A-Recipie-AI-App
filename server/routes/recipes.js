import { Router } from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import PantryItem from "../models/PantryItem.js";
import Recipe from "../models/Recipe.js";
import { generateRecipes, getGeminiErrorResponse } from "../services/gemini.js";
import { getImage } from "../services/unsplash.js";

const router = Router();

router.post("/generate", auth, async (req, res, next) => {
  try {
    const user = req.user;
    const request = z.object({
      count: z.number().int().min(5).max(10).default(5),
      excludeTitles: z.array(z.string().max(150)).max(30).default([]),
      searchTerm: z.string().trim().max(100).default(""),
    }).safeParse(req.body || {});
    if (!request.success) return res.status(400).json({ message: "Invalid recipe request" });

    const pantry = await PantryItem.find({ user: user._id }).limit(40);
    if (!pantry.length) return res.status(400).json({ message: "Add some pantry items first" });

    const pantryIngredients = pantry.map((item) =>
      [item.quantity, item.unit, item.name].filter((part) => part != null && part !== "").join(" ")
    );
    const recipes = await generateRecipes({
      ingredients: pantryIngredients,
      favoriteCuisines: user.profile?.favoriteCuisines || "",
      dietaryPreferences: user.profile?.dietaryPreferences || "",
      healthConcerns: user.profile?.healthConcerns || "",
      count: request.data.count,
      excludeTitles: request.data.excludeTitles,
      searchTerm: request.data.searchTerm,
    });
    if (recipes.length < request.data.count)
      return res.status(502).json({ message: "We couldn't make enough recipe ideas this time. Please try again." });
    const withImages = await Promise.all(recipes.map(async (r) => ({ ...r, image: await getImage(r.title) })));

    res.json(withImages); 
  } catch (e) {
    const geminiError = getGeminiErrorResponse(e);
    if (geminiError) {
      console.error(`Gemini recipe generation failed with status ${e.status || e.statusCode || e.response?.status || "unknown"}`);
      return res.status(geminiError.status).json({ message: geminiError.message });
    }
    if (e.status === 503) return res.status(503).json({ message: "AI recipes are not configured on the server" });
    if (e.status === 502) return res.status(502).json({ message: e.message });
    next(e);
  }
});

const recipeSchema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(1000).optional().default(""),
  cookTime: z.string().max(50).optional().default(""),
  ingredients: z.array(z.string().max(200)).max(50).default([]),
  steps: z.array(z.string().max(1000)).max(50).default([]),
  image: z.string().url().max(500).optional().or(z.literal("")).default(""),
});

router.post("/", auth, async (req, res, next) => {
  try {
    const parsed = recipeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid recipe data" });
    const recipe = await Recipe.create({ ...parsed.data, user: req.user._id });
    res.status(201).json(recipe);
  } catch (e) {
    next(e);
  }
});

router.get("/", auth, async (req, res, next) => {
  try {
    res.json(await Recipe.find({ user: req.user._id }).sort("-createdAt"));
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    await Recipe.deleteOne({ _id: req.params.id, user: req.user._id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
