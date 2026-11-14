import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import auth from "../middleware/auth.js";
import { FREE_LIMITS, resetIfNewMonth } from "../utils/usage.js";

const router = Router();

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  email: u.email,
  tier: u.tier,
  usage: { scans: u.usage.scans, recipeRequests: u.usage.recipeRequests },
  limits: u.tier === "free" ? FREE_LIMITS : null,
});

router.post("/register", async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: "Enter a valid email and a password of 8+ characters" });
    const { email, password } = parsed.data;

    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ message: "That email is already registered" });

    const user = await User.create({ email, password: await bcrypt.hash(password, 12) });
    res.status(201).json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid email or password" });

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
    // same message for both failures so attackers can't tell which one was wrong
    if (!user || !(await bcrypt.compare(parsed.data.password, user.password)))
      return res.status(401).json({ message: "Invalid email or password" });

    res.json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.get("/me", auth, async (req, res, next) => {
  try {
    resetIfNewMonth(req.user);
    res.json(publicUser(req.user));
  } catch (e) {
    next(e);
  }
});

export default router;
