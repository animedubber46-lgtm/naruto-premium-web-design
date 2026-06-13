import { Router } from "express";
import { User } from "../models/User.js";
import { Anime } from "../models/Anime.js";
import { Session } from "../models/Session.js";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/admin/stats
router.get("/stats", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, premiumUsers, totalAnime, activeSessions, recentlyAddedDocs] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ premiumExpiresAt: { $gte: now } }),
      Anime.countDocuments(),
      Session.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Anime.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    res.json({
      totalUsers,
      premiumUsers,
      totalAnime,
      activeSessions,
      recentlyAdded: recentlyAddedDocs.map((a: any) => ({
        id: a._id.toString(),
        title: a.title,
        description: a.description ?? null,
        coverImage: a.coverImage ?? null,
        genres: a.genres ?? [],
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
