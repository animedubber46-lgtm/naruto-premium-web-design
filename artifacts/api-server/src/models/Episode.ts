import mongoose from "mongoose";

const episodeSchema = new mongoose.Schema(
  {
    animeId: { type: mongoose.Schema.Types.ObjectId, ref: "Anime", required: true },
    episodeNumber: { type: Number, required: true },
    title: { type: String, required: true },
    videoUrl: { type: String, required: true },
  },
  { timestamps: true }
);

episodeSchema.index({ animeId: 1, episodeNumber: 1 });

export const Episode = mongoose.model("Episode", episodeSchema);
