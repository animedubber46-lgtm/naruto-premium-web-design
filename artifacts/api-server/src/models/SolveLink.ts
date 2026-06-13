import mongoose from "mongoose";

const solveLinkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: null },
    imageUrl: { type: String, default: null },
    shortenerUrl: { type: String, required: true },
  },
  { timestamps: true }
);

export const SolveLink = mongoose.model("SolveLink", solveLinkSchema);
