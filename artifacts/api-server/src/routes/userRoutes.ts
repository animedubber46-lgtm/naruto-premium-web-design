import { Router } from "express";
import { Anime } from "../models/Anime.js";
import { Episode } from "../models/Episode.js";
import { Favorite } from "../models/Favorite.js";
import { WatchProgress } from "../models/WatchProgress.js";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";
import mongoose from "mongoose";

const router = Router();

// GET /api/user/favorites
router.get("/favorites", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const favs = await Favorite.find({ userId }).lean();

    const animeList = await Promise.all(
      favs.map(async (f: any) => {
        const a = await Anime.findById(f.animeId).lean();
        return a
          ? {
              id: (a as any)._id.toString(),
              title: (a as any).title,
              description: (a as any).description ?? null,
              coverImage: (a as any).coverImage ?? null,
              genres: (a as any).genres ?? [],
              releaseYear: (a as any).releaseYear ?? null,
              status: (a as any).status,
              episodeCount: 0,
              createdAt: (a as any).createdAt.toISOString(),
              isFeatured: (a as any).isFeatured,
            }
          : null;
      })
    );

    res.json(animeList.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "listFavorites error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/user/favorites
router.post("/favorites", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { animeId } = req.body as { animeId: string };

    const existing = await Favorite.findOne({ userId, animeId }).lean();
    if (!existing) {
      await Favorite.create({ userId, animeId });
    }

    res.status(201).json({ success: true, message: "Added to favorites" });
  } catch (err) {
    req.log.error({ err }, "addFavorite error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/user/favorites/:animeId
router.delete("/favorites/:animeId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const animeId = req.params["animeId"] as string;
    await Favorite.deleteOne({ userId, animeId });
    res.json({ success: true, message: "Removed from favorites" });
  } catch (err) {
    req.log.error({ err }, "removeFavorite error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/user/continue-watching
router.get("/continue-watching", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const progress = await WatchProgress.find({ userId }).sort({ updatedAt: -1 }).limit(20).lean();

    const result = await Promise.all(
      progress.map(async (p: any) => {
        const [anime, episode] = await Promise.all([
          Anime.findById(p.animeId).lean(),
          Episode.findById(p.episodeId).lean(),
        ]);
        return {
          animeId: p.animeId.toString(),
          episodeId: p.episodeId.toString(),
          animeTitle: anime ? (anime as any).title : "Unknown",
          episodeNumber: episode ? (episode as any).episodeNumber : 0,
          animeCover: anime ? (anime as any).coverImage : null,
          progressSeconds: p.progressSeconds,
          updatedAt: p.updatedAt.toISOString(),
        };
      })
    );

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "getContinueWatching error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/user/continue-watching
router.post("/continue-watching", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { animeId, episodeId, progressSeconds } = req.body as {
      animeId: string;
      episodeId: string;
      progressSeconds: number;
    };

    await WatchProgress.findOneAndUpdate(
      { userId, animeId, episodeId },
      { $set: { progressSeconds } },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: "Progress saved" });
  } catch (err) {
    req.log.error({ err }, "saveWatchProgress error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
