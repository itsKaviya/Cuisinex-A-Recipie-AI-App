import mongoose from "mongoose";

export default mongoose.model(
  "PantryItem",
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
      name: { type: String, required: true, trim: true, maxlength: 60 },
      quantity: { type: Number, min: 0.0001, max: 100000, default: null },
      unit: { type: String, trim: true, maxlength: 20, default: "" },
    },
    { timestamps: true }
  )
);
