import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import { z } from "zod";
import User from "../models/User.js";
import auth from "../middleware/auth.js";

const router = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Choose a JPG, PNG, or WebP profile photo"), { status: 400 })),
});

const isImageContent = (buffer, mimeType) => {
  if (mimeType === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return mimeType === "image/webp"
    && buffer.toString("ascii", 0, 4) === "RIFF"
    && buffer.toString("ascii", 8, 12) === "WEBP";
};

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
  displayName: z.string().trim().max(80).optional(),
});

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  email: u.email,
  profile: {
    displayName: u.profile?.displayName || "",
    about: u.profile?.about || "",
    location: u.profile?.location || "",
    favoriteCuisines: u.profile?.favoriteCuisines || "",
    dietaryPreferences: u.profile?.dietaryPreferences || "",
    healthConcerns: u.profile?.healthConcerns || "",
    hasAvatar: Boolean(u.profile?.avatar?.contentType && u.profile?.avatar?.updatedAt),
    avatarUpdatedAt: u.profile?.avatar?.updatedAt?.toISOString() || "",
  },
  tier: u.tier,
});

router.post("/register", async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: "Enter a valid email and a password of 8+ characters" });
    const { email, password } = parsed.data;

    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(400).json({ message: "That email is already registered" });

    const user = await User.create({
      email,
      password: await bcrypt.hash(password, 12),
      profile: { displayName: parsed.data.displayName || "" },
    });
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
    res.json(publicUser(req.user));
  } catch (e) {
    next(e);
  }
});

router.get("/avatar", auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("profile.avatar.data profile.avatar.contentType");
    const avatar = user?.profile?.avatar;
    if (!avatar?.data?.length || !avatar.contentType)
      return res.status(404).json({ message: "No profile photo has been added" });

    res.set("Cache-Control", "private, no-store");
    res.type(avatar.contentType).send(avatar.data);
  } catch (e) {
    next(e);
  }
});

router.put("/profile/avatar", auth, avatarUpload.single("avatar"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Choose a JPG, PNG, or WebP profile photo" });
    if (!isImageContent(req.file.buffer, req.file.mimetype))
      return res.status(400).json({ message: "That file does not appear to be a valid image" });

    const avatarUpdatedAt = new Date();
    await User.updateOne(
      { _id: req.user._id },
      { $set: {
        "profile.avatar.data": req.file.buffer,
        "profile.avatar.contentType": req.file.mimetype,
        "profile.avatar.updatedAt": avatarUpdatedAt,
      } }
    );
    req.user.profile.avatar.contentType = req.file.mimetype;
    req.user.profile.avatar.updatedAt = avatarUpdatedAt;
    res.json(publicUser(req.user));
  } catch (e) {
    next(e);
  }
});

router.delete("/profile/avatar", auth, async (req, res, next) => {
  try {
    await User.updateOne(
      { _id: req.user._id },
      { $set: {
        "profile.avatar.data": null,
        "profile.avatar.contentType": null,
        "profile.avatar.updatedAt": null,
      } }
    );
    req.user.profile.avatar.contentType = null;
    req.user.profile.avatar.updatedAt = null;
    res.json(publicUser(req.user));
  } catch (e) {
    next(e);
  }
});

router.put("/profile", auth, async (req, res, next) => {
  try {
    const parsed = z.object({
      displayName: z.string().trim().max(80).default(""),
      about: z.string().trim().max(300).default(""),
      location: z.string().trim().max(100).default(""),
      favoriteCuisines: z.string().trim().max(300).default(""),
      dietaryPreferences: z.string().trim().max(300).default(""),
      healthConcerns: z.string().trim().max(500).default(""),
    }).strict().safeParse(req.body);

    if (!parsed.success) return res.status(400).json({ message: "Please check your profile details and try again" });

    Object.assign(req.user.profile, parsed.data);
    await req.user.save();
    res.json(publicUser(req.user));
  } catch (e) {
    next(e);
  }
});

export default router;
