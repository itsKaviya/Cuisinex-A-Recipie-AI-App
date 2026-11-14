import mongoose from "mongoose";

export default mongoose.model(
  "PantryItem",
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
      name: { type: String, required: true, trim: true, maxlength: 60 },
    },
    { timestamps: true }
  )
);
