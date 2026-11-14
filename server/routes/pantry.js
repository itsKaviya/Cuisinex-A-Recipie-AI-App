import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import auth from "../middleware/auth.js";
import PantryActivity from "../models/PantryActivity.js";
import PantryItem from "../models/PantryItem.js";
import { getGeminiErrorResponse, scanImage } from "../services/gemini.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) =>
    ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Use a JPG, PNG, or WebP image"), { status: 400 })),
});

router.post("/scan", auth, upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Upload a JPG, PNG or WebP image" });

    const user = req.user;

    const items = await scanImage(req.file.buffer.toString("base64"), req.file.mimetype);
    if (!items.length) return res.status(422).json({ message: "No food found in that photo. Try a clearer one." });

    const saved = await PantryItem.insertMany(items.map((name) => ({ user: user._id, name })));
    await PantryActivity.create({
      user: user._id,
      action: "scanned",
      items: saved.map((item) => item.name),
    });
    res.json(saved);
  } catch (e) {
    const geminiError = getGeminiErrorResponse(e);
    if (geminiError) {
      console.error(`Gemini photo scan failed with status ${e.status || e.statusCode || e.response?.status || "unknown"}`);
      return res.status(geminiError.status).json({ message: geminiError.message });
    }
    if (e.status === 503) return res.status(503).json({ message: "AI scanning is not configured on the server" });
    if (e.status === 502) return res.status(502).json({ message: "We couldn't read the scan result. Try another photo." });
    next(e);
  }
});

// Adding item by hand
router.post("/", auth, async (req, res, next) => {
  try {
    const parsed = z.object({
      name: z.string().trim().min(1).max(60),
      quantity: z.number().positive().max(100000).optional(),
      unit: z.string().trim().max(20).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Enter an item name (max 60 characters)" });
    const item = await PantryItem.create({
      user: req.user._id,
      name: parsed.data.name.toLowerCase(),
      quantity: parsed.data.quantity ?? null,
      unit: parsed.data.unit || "",
    });
    await PantryActivity.create({
      user: req.user._id,
      action: "added",
      itemName: item.name,
      quantity: item.quantity,
      unit: item.unit,
    });
    res.status(201).json(item);
  } catch (e) {
    next(e);
  }
});

router.get("/", auth, async (req, res, next) => {
  try {
    res.json(await PantryItem.find({ user: req.user._id }).sort("-createdAt"));
  } catch (e) {
    next(e);
  }
});

router.get("/activity", auth, async (req, res, next) => {
  try {
    res.json(await PantryActivity.find({ user: req.user._id }).sort("-createdAt").limit(30));
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    const item = await PantryItem.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!item) return res.status(404).json({ message: "Pantry item not found" });
    await PantryActivity.create({
      user: req.user._id,
      action: "removed",
      itemName: item.name,
      quantity: item.quantity,
      unit: item.unit,
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
