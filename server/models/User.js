import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    profile: {
      displayName: { type: String, trim: true, maxlength: 80, default: "" },
      about: { type: String, trim: true, maxlength: 300, default: "" },
      location: { type: String, trim: true, maxlength: 100, default: "" },
      favoriteCuisines: { type: String, trim: true, maxlength: 300, default: "" },
      dietaryPreferences: { type: String, trim: true, maxlength: 300, default: "" },
      healthConcerns: { type: String, trim: true, maxlength: 500, default: "" },
      avatar: {
        data: { type: Buffer, default: null },
        contentType: { type: String, enum: ["image/jpeg", "image/png", "image/webp", null], default: null },
        updatedAt: { type: Date, default: null },
      },
    },
    tier: { type: String, enum: ["free", "pro"], default: "free" },
    usage: {
      scans: { type: Number, default: 0 },
      recipeRequests: { type: Number, default: 0 },
      month: { type: String, default: () => new Date().toISOString().slice(0, 7) },
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
