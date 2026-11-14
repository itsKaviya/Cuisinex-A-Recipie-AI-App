import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import auth from "../middleware/auth.js";
import PantryItem from "../models/PantryItem.js";
import { scanImage } from "../services/gemini.js";
import { FREE_LIMITS, resetIfNewMonth } from "../utils/usage.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) =>
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)),
});

router.post("/scan", auth, upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Upload a JPG, PNG or WebP image" });

    const user = req.user;
    resetIfNewMonth(user);
    if (user.tier === "free" && user.usage.scans >= FREE_LIMITS.scans)
      return res.status(403).json({ message: `Free limit reached (${FREE_LIMITS.scans} scans/month)` });

    const items = await scanImage(req.file.buffer.toString("base64"), req.file.mimetype);
    if (!items.length) return res.status(422).json({ message: "No food found in that photo. Try a clearer one." });

    const saved = await PantryItem.insertMany(items.map((name) => ({ user: user._id, name })));
    user.usage.scans += 1;
    await user.save();
    res.json(saved);
  } catch (e) {
    if (e.status === 503) return res.status(503).json({ message: "AI scanning is not configured on the server" });
    next(e);
  }
});

// Add one item by hand
router.post("/", auth, async (req, res, next) => {
  try {
    const parsed = z.object({ name: z.string().trim().min(1).max(60) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Enter an item name (max 60 characters)" });
    const item = await PantryItem.create({ user: req.user._id, name: parsed.data.name.toLowerCase() });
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

router.delete("/:id", auth, async (req, res, next) => {
  try {
    // filtering by user means people can only delete their OWN items
    await PantryItem.deleteOne({ _id: req.params.id, user: req.user._id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
