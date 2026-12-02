import mongoose from "mongoose";

export default mongoose.model(
  "Recipe",
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
      title: { type: String, required: true, maxlength: 150 },
      description: { type: String, maxlength: 1000 },
      cookTime: { type: String, maxlength: 50 },
      foodType: { type: String, maxlength: 40 },
      category: { type: String, maxlength: 80 },
      ingredients: [String],
      steps: [String],
      image: String,
    },
    { timestamps: true }
  )
);
