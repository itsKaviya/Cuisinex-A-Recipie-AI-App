import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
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
