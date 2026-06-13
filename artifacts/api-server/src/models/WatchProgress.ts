import mongoose from "mongoose";

const watchProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    animeId: { type: mongoose.Schema.Types.ObjectId, ref: "Anime", required: true },
    episodeId: { type: mongoose.Schema.Types.ObjectId, ref: "Episode", required: true },
    progressSeconds: { type: Number, default: 0 },
  },
  { timestamps: true }
);

watchProgressSchema.index({ userId: 1, animeId: 1, episodeId: 1 }, { unique: true });

export const WatchProgress = mongoose.model("WatchProgress", watchProgressSchema);
