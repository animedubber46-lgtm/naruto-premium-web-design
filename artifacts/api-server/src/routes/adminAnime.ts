import { Router } from "express";
import { db } from "@workspace/db";
import { animeTable, episodesTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// POST /api/admin/anime
router.post("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { title, description, coverImage, genres, releaseYear, status, isFeatured } = req.body;

    const [anime] = await db
      .insert(animeTable)
      .values({
        title,
        description: description ?? null,
        coverImage: coverImage ?? null,
        genres: genres ?? [],
        releaseYear: releaseYear ?? null,
        status: status ?? "ongoing",
        isFeatured: isFeatured ?? false,
      })
      .returning();

    res.status(201).json({
      id: anime.id,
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
    const animeId = parseInt(req.params["animeId"] as string);
    const updates: Partial<typeof animeTable.$inferInsert> = { updatedAt: new Date() };

    const { title, description, coverImage, genres, releaseYear, status, isFeatured } = req.body;

    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (coverImage !== undefined) updates.coverImage = coverImage;
    if (genres !== undefined) updates.genres = genres;
    if (releaseYear !== undefined) updates.releaseYear = releaseYear;
    if (status !== undefined) updates.status = status;
    if (isFeatured !== undefined) updates.isFeatured = isFeatured;

    const [anime] = await db
      .update(animeTable)
      .set(updates)
      .where(eq(animeTable.id, animeId))
      .returning();

    if (!anime) {
      res.status(404).json({ error: "Anime not found" });
      return;
    }

    const [epCount] = await db
      .select({ count: count() })
      .from(episodesTable)
      .where(eq(episodesTable.animeId, animeId));

    res.json({
      id: anime.id,
      title: anime.title,
      description: anime.description ?? null,
      coverImage: anime.coverImage ?? null,
      genres: anime.genres,
      releaseYear: anime.releaseYear ?? null,
      status: anime.status,
      episodeCount: Number(epCount.count),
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
    const animeId = parseInt(req.params["animeId"] as string);
    await db.delete(episodesTable).where(eq(episodesTable.animeId, animeId));
    await db.delete(animeTable).where(eq(animeTable.id, animeId));
    res.json({ success: true, message: "Anime deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/anime/:animeId/episodes
router.post("/:animeId/episodes", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const animeId = parseInt(req.params["animeId"] as string);
    const { episodeNumber, title, videoUrl } = req.body;

    const [episode] = await db
      .insert(episodesTable)
      .values({ animeId, episodeNumber, title, videoUrl })
      .returning();

    // Bump anime updatedAt so it surfaces in "Recently Added" on the home page
    await db.update(animeTable).set({ updatedAt: new Date() }).where(eq(animeTable.id, animeId));

    res.status(201).json({
      id: episode.id,
      animeId: episode.animeId,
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
    const episodeId = parseInt(req.params["episodeId"] as string);
    const updates: Partial<typeof episodesTable.$inferInsert> = { updatedAt: new Date() };

    const { episodeNumber, title, videoUrl } = req.body;
    if (episodeNumber !== null && episodeNumber !== undefined) updates.episodeNumber = episodeNumber;
    if (title !== null && title !== undefined) updates.title = title;
    if (videoUrl !== null && videoUrl !== undefined) updates.videoUrl = videoUrl;

    const [episode] = await db
      .update(episodesTable)
      .set(updates)
      .where(eq(episodesTable.id, episodeId))
      .returning();

    if (!episode) {
      res.status(404).json({ error: "Episode not found" });
      return;
    }

    res.json({
      id: episode.id,
      animeId: episode.animeId,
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
    const episodeId = parseInt(req.params["episodeId"] as string);
    await db.delete(episodesTable).where(eq(episodesTable.id, episodeId));
    res.json({ success: true, message: "Episode deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteEpisode error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
