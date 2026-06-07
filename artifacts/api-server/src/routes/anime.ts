import { Router } from "express";
import { db } from "@workspace/db";
import { animeTable, episodesTable, usersTable } from "@workspace/db";
import { eq, ilike, count, desc, and, or, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";
import { generateStreamToken } from "../lib/auth.js";

const router = Router();

function mapAnime(a: typeof animeTable.$inferSelect, episodeCount: number) {
  return {
    id: a.id,
    title: a.title,
    description: a.description ?? null,
    coverImage: a.coverImage ?? null,
    genres: a.genres,
    releaseYear: a.releaseYear ?? null,
    status: a.status,
    episodeCount,
    createdAt: a.createdAt.toISOString(),
    isFeatured: a.isFeatured,
  };
}

// GET /api/anime
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = parseInt(req.query["limit"] as string) || 20;
    const search = (req.query["search"] as string) || "";
    const offset = (page - 1) * limit;

    let allAnime;
    let totalResult;

    if (search) {
      allAnime = await db
        .select()
        .from(animeTable)
        .where(ilike(animeTable.title, `%${search}%`))
        .orderBy(desc(animeTable.createdAt))
        .limit(limit)
        .offset(offset);
      [totalResult] = await db
        .select({ count: count() })
        .from(animeTable)
        .where(ilike(animeTable.title, `%${search}%`));
    } else {
      allAnime = await db
        .select()
        .from(animeTable)
        .orderBy(desc(animeTable.createdAt))
        .limit(limit)
        .offset(offset);
      [totalResult] = await db.select({ count: count() }).from(animeTable);
    }

    const animeWithCounts = await Promise.all(
      allAnime.map(async (a) => {
        const [epCount] = await db
          .select({ count: count() })
          .from(episodesTable)
          .where(eq(episodesTable.animeId, a.id));
        return mapAnime(a, Number(epCount.count));
      })
    );

    res.json({
      anime: animeWithCounts,
      total: Number(totalResult.count),
      page,
      limit,
    });
  } catch (err) {
    req.log.error({ err }, "listAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/anime/recent — public
router.get("/recent", async (req: AuthRequest, res) => {
  try {
    const recent = await db
      .select()
      .from(animeTable)
      .orderBy(desc(animeTable.updatedAt))
      .limit(10);

    const result = await Promise.all(
      recent.map(async (a) => {
        const [epCount] = await db
          .select({ count: count() })
          .from(episodesTable)
          .where(eq(episodesTable.animeId, a.id));
        return mapAnime(a, Number(epCount.count));
      })
    );
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "getRecentAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/anime/featured — public
router.get("/featured", async (req: AuthRequest, res) => {
  try {
    const featured = await db
      .select()
      .from(animeTable)
      .where(eq(animeTable.isFeatured, true))
      .orderBy(desc(animeTable.createdAt))
      .limit(6);

    const result = await Promise.all(
      featured.map(async (a) => {
        const [epCount] = await db
          .select({ count: count() })
          .from(episodesTable)
          .where(eq(episodesTable.animeId, a.id));
        return mapAnime(a, Number(epCount.count));
      })
    );
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "getFeaturedAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/anime/:animeId
router.get("/:animeId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const animeId = parseInt(req.params["animeId"] as string);
    const [anime] = await db.select().from(animeTable).where(eq(animeTable.id, animeId)).limit(1);

    if (!anime) {
      res.status(404).json({ error: "Anime not found" });
      return;
    }

    const episodes = await db
      .select()
      .from(episodesTable)
      .where(eq(episodesTable.animeId, animeId))
      .orderBy(episodesTable.episodeNumber);

    res.json({
      id: anime.id,
      title: anime.title,
      description: anime.description ?? null,
      coverImage: anime.coverImage ?? null,
      genres: anime.genres,
      releaseYear: anime.releaseYear ?? null,
      status: anime.status,
      episodeCount: episodes.length,
      createdAt: anime.createdAt.toISOString(),
      isFeatured: anime.isFeatured,
      episodes: episodes.map((e) => ({
        id: e.id,
        animeId: e.animeId,
        episodeNumber: e.episodeNumber,
        title: e.title,
        createdAt: e.createdAt.toISOString(),
        // videoUrl is intentionally omitted — accessed via stream token only
      })),
    });
  } catch (err) {
    req.log.error({ err }, "getAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/anime/:animeId/episodes/:episodeId/stream
router.get("/:animeId/episodes/:episodeId/stream", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const animeId = parseInt(req.params["animeId"] as string);
    const episodeId = parseInt(req.params["episodeId"] as string);

    // Check premium status for non-owners
    if (req.user!.role !== "owner") {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (!user || !user.premiumExpiresAt || new Date(user.premiumExpiresAt) < new Date()) {
        res.status(403).json({ error: "Premium subscription required" });
        return;
      }
    }

    const [episode] = await db
      .select()
      .from(episodesTable)
      .where(and(eq(episodesTable.id, episodeId), eq(episodesTable.animeId, animeId)))
      .limit(1);

    if (!episode) {
      res.status(404).json({ error: "Episode not found" });
      return;
    }

    const token = generateStreamToken(animeId, episodeId, userId);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    res.json({ token, expiresAt, videoUrl: episode.videoUrl });
  } catch (err) {
    req.log.error({ err }, "getStreamToken error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
