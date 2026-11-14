import mongoose from "mongoose";

export default mongoose.model(
  "PantryActivity",
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
      action: { type: String, enum: ["added", "removed", "scanned"], required: true },
      itemName: { type: String, trim: true, maxlength: 60, default: "" },
      quantity: { type: Number, min: 0.0001, max: 100000, default: null },
      unit: { type: String, trim: true, maxlength: 20, default: "" },
      items: { type: [String], default: [] },
    },
    { timestamps: true }
  )
);
