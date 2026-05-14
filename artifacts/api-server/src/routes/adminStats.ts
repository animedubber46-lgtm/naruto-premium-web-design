import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, animeTable, sessionsTable } from "@workspace/db";
import { eq, count, gte, desc } from "drizzle-orm";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/admin/stats
router.get("/stats", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const [totalUsersResult] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.role, "user"));

    const now = new Date();
    const [premiumUsersResult] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(gte(usersTable.premiumExpiresAt, now));

    const [totalAnimeResult] = await db.select({ count: count() }).from(animeTable);

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const [activeSessionsResult] = await db
      .select({ count: count() })
      .from(sessionsTable)
      .where(gte(sessionsTable.createdAt, sevenDaysAgo));

    const recentlyAdded = await db
      .select()
      .from(animeTable)
      .orderBy(desc(animeTable.createdAt))
      .limit(5);

    res.json({
      totalUsers: totalUsersResult.count,
      premiumUsers: premiumUsersResult.count,
      totalAnime: totalAnimeResult.count,
      activeSessions: activeSessionsResult.count,
      recentlyAdded: recentlyAdded.map((a) => ({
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
      })),
    });
  } catch (err) {
    req.log.error({ err }, "getAdminStats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
