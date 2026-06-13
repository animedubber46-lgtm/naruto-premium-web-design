import mongoose from "mongoose";

const animeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: null },
    coverImage: { type: String, default: null },
    genres: { type: [String], default: [] },
    releaseYear: { type: Number, default: null },
    status: { type: String, enum: ["ongoing", "completed"], default: "ongoing" },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Anime = mongoose.model("Anime", animeSchema);
