import { Router } from "express";
import { Anime } from "../models/Anime.js";
import { Episode } from "../models/Episode.js";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// POST /api/admin/anime
router.post("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { title, description, coverImage, genres, releaseYear, status, isFeatured } = req.body;

    const anime = await Anime.create({
      title,
      description: description ?? null,
      coverImage: coverImage ?? null,
      genres: genres ?? [],
      releaseYear: releaseYear ?? null,
      status: status ?? "ongoing",
      isFeatured: isFeatured ?? false,
    });

    res.status(201).json({
      id: anime._id.toString(),
      title: anime.title,
      description: anime.description ?? null,
      coverImage: anime.coverImage ?? null,
      genres: anime.genres,
      releaseYear: anime.releaseYear ?? null,
      status: anime.status,
      episodeCount: 0,
      createdAt: anime.createdAt.toISOString(),
      isFeatured: anime.isFeatured,
    });
  } catch (err) {
    req.log.error({ err }, "createAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/anime/:animeId
router.patch("/:animeId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const animeId = req.params["animeId"] as string;
    const { title, description, coverImage, genres, releaseYear, status, isFeatured } = req.body;

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates["title"] = title;
    if (description !== undefined) updates["description"] = description;
    if (coverImage !== undefined) updates["coverImage"] = coverImage;
    if (genres !== undefined) updates["genres"] = genres;
    if (releaseYear !== undefined) updates["releaseYear"] = releaseYear;
    if (status !== undefined) updates["status"] = status;
    if (isFeatured !== undefined) updates["isFeatured"] = isFeatured;

    const anime = await Anime.findByIdAndUpdate(animeId, { $set: updates }, { new: true });

    if (!anime) {
      res.status(404).json({ error: "Anime not found" });
      return;
    }

    const episodeCount = await Episode.countDocuments({ animeId: anime._id });

    res.json({
      id: anime._id.toString(),
      title: anime.title,
      description: anime.description ?? null,
      coverImage: anime.coverImage ?? null,
      genres: anime.genres,
      releaseYear: anime.releaseYear ?? null,
      status: anime.status,
      episodeCount,
      createdAt: anime.createdAt.toISOString(),
      isFeatured: anime.isFeatured,
    });
  } catch (err) {
    req.log.error({ err }, "updateAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/admin/anime/:animeId
router.delete("/:animeId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const animeId = req.params["animeId"] as string;
    await Episode.deleteMany({ animeId });
    await Anime.findByIdAndDelete(animeId);
    res.json({ success: true, message: "Anime deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/anime/:animeId/episodes
router.post("/:animeId/episodes", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const animeId = req.params["animeId"] as string;
    const { episodeNumber, title, videoUrl } = req.body;

    const episode = await Episode.create({ animeId, episodeNumber, title, videoUrl });

    // Bump anime updatedAt so it surfaces in "Recently Added"
    await Anime.findByIdAndUpdate(animeId, { $set: { updatedAt: new Date() } });

    res.status(201).json({
      id: episode._id.toString(),
      animeId: episode.animeId.toString(),
      episodeNumber: episode.episodeNumber,
      title: episode.title,
      createdAt: episode.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "addEpisode error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/anime/:animeId/episodes/:episodeId
router.patch("/:animeId/episodes/:episodeId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const episodeId = req.params["episodeId"] as string;
    const { episodeNumber, title, videoUrl } = req.body;

    const updates: Record<string, unknown> = {};
    if (episodeNumber != null) updates["episodeNumber"] = episodeNumber;
    if (title != null) updates["title"] = title;
    if (videoUrl != null) updates["videoUrl"] = videoUrl;

    const episode = await Episode.findByIdAndUpdate(episodeId, { $set: updates }, { new: true });

    if (!episode) {
      res.status(404).json({ error: "Episode not found" });
      return;
    }

    res.json({
      id: episode._id.toString(),
      animeId: episode.animeId.toString(),
      episodeNumber: episode.episodeNumber,
      title: episode.title,
      createdAt: episode.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "updateEpisode error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/admin/anime/:animeId/episodes/:episodeId
router.delete("/:animeId/episodes/:episodeId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const episodeId = req.params["episodeId"] as string;
    await Episode.findByIdAndDelete(episodeId);
    res.json({ success: true, message: "Episode deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteEpisode error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
