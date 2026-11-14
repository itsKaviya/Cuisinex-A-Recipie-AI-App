import { Router } from "express";
import { z } from "zod";
import auth from "../middleware/auth.js";
import PantryItem from "../models/PantryItem.js";
import Recipe from "../models/Recipe.js";
import { generateRecipes } from "../services/gemini.js";
import { getImage } from "../services/unsplash.js";
import { FREE_LIMITS, resetIfNewMonth } from "../utils/usage.js";

const router = Router();

router.post("/generate", auth, async (req, res, next) => {
  try {
    const user = req.user;
    resetIfNewMonth(user);
    if (user.tier === "free" && user.usage.recipeRequests >= FREE_LIMITS.recipeRequests)
      return res.status(403).json({ message: `Free limit reached (${FREE_LIMITS.recipeRequests} requests/month)` });

    const pantry = await PantryItem.find({ user: user._id }).limit(40);
    if (!pantry.length) return res.status(400).json({ message: "Add some pantry items first" });

    const recipes = await generateRecipes(pantry.map((p) => p.name));
    const withImages = await Promise.all(recipes.map(async (r) => ({ ...r, image: await getImage(r.title) })));

    user.usage.recipeRequests += 1;
    await user.save();
    res.json(withImages); // not saved yet - the user picks what to keep
  } catch (e) {
    if (e.status === 503) return res.status(503).json({ message: "AI recipes are not configured on the server" });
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
    // only validated fields are stored - never pass req.body straight to the DB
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
