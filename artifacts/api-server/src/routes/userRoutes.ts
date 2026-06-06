import { Router } from "express";
import { db } from "@workspace/db";
import { animeTable, episodesTable, favoritesTable, watchProgressTable, usersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/user/favorites
router.get("/favorites", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const favs = await db
      .select({ animeId: favoritesTable.animeId })
      .from(favoritesTable)
      .where(eq(favoritesTable.userId, userId));

    const animeList = await Promise.all(
      favs.map(async ({ animeId }) => {
        const [a] = await db.select().from(animeTable).where(eq(animeTable.id, animeId)).limit(1);
        return a
          ? {
              id: a.id,
              title: a.title,
              description: a.description ?? null,
              coverImage: a.coverImage ?? null,
              genres: a.genres,
              releaseYear: a.releaseYear ?? null,
              status: a.status,
              episodeCount: 0,
              createdAt: a.createdAt.toISOString(),
              isFeatured: a.isFeatured,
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
    const { animeId } = req.body as { animeId: number };

    // Check already exists
    const [existing] = await db
      .select()
      .from(favoritesTable)
      .where(and(eq(favoritesTable.userId, userId), eq(favoritesTable.animeId, animeId)))
      .limit(1);

    if (!existing) {
      await db.insert(favoritesTable).values({ userId, animeId });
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
    const animeId = parseInt(req.params["animeId"] as string);
    await db
      .delete(favoritesTable)
      .where(and(eq(favoritesTable.userId, userId), eq(favoritesTable.animeId, animeId)));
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
    const progress = await db
      .select()
      .from(watchProgressTable)
      .where(eq(watchProgressTable.userId, userId))
      .orderBy(desc(watchProgressTable.updatedAt))
      .limit(20);

    const result = await Promise.all(
      progress.map(async (p) => {
        const [anime] = await db.select().from(animeTable).where(eq(animeTable.id, p.animeId)).limit(1);
        const [episode] = await db.select().from(episodesTable).where(eq(episodesTable.id, p.episodeId)).limit(1);
        return {
          animeId: p.animeId,
          episodeId: p.episodeId,
          animeTitle: anime?.title ?? "Unknown",
          episodeNumber: episode?.episodeNumber ?? 0,
          animeCover: anime?.coverImage ?? null,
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
      animeId: number;
      episodeId: number;
      progressSeconds: number;
    };

    // Upsert — update if exists
    const [existing] = await db
      .select()
      .from(watchProgressTable)
      .where(
        and(
          eq(watchProgressTable.userId, userId),
          eq(watchProgressTable.animeId, animeId),
          eq(watchProgressTable.episodeId, episodeId)
        )
      )
      .limit(1);

    if (existing) {
      await db
        .update(watchProgressTable)
        .set({ progressSeconds, updatedAt: new Date() })
        .where(eq(watchProgressTable.id, existing.id));
    } else {
      await db.insert(watchProgressTable).values({ userId, animeId, episodeId, progressSeconds });
    }

    res.json({ success: true, message: "Progress saved" });
  } catch (err) {
    req.log.error({ err }, "saveWatchProgress error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
