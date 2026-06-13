import { Router } from "express";
import { Anime } from "../models/Anime.js";
import { Episode } from "../models/Episode.js";
import { User } from "../models/User.js";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";
import { generateStreamToken } from "../lib/auth.js";

const router = Router();

function mapAnime(a: any, episodeCount: number) {
  return {
    id: a._id.toString(),
    title: a.title,
    description: a.description ?? null,
    coverImage: a.coverImage ?? null,
    genres: a.genres ?? [],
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
    const skip = (page - 1) * limit;

    const filter = search ? { title: { $regex: search, $options: "i" } } : {};

    const [allAnime, total] = await Promise.all([
      Anime.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Anime.countDocuments(filter),
    ]);

    const animeWithCounts = await Promise.all(
      allAnime.map(async (a: any) => {
        const count = await Episode.countDocuments({ animeId: a._id });
        return mapAnime(a, count);
      })
    );

    res.json({ anime: animeWithCounts, total, page, limit });
  } catch (err) {
    req.log.error({ err }, "listAnime error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/anime/recent — public
router.get("/recent", async (req: AuthRequest, res) => {
  try {
    const recent = await Anime.find().sort({ updatedAt: -1 }).limit(10).lean();
    const result = await Promise.all(
      recent.map(async (a: any) => {
        const count = await Episode.countDocuments({ animeId: a._id });
        return mapAnime(a, count);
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
    const featured = await Anime.find({ isFeatured: true }).sort({ createdAt: -1 }).limit(6).lean();
    const result = await Promise.all(
      featured.map(async (a: any) => {
        const count = await Episode.countDocuments({ animeId: a._id });
        return mapAnime(a, count);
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
    const animeId = req.params["animeId"] as string;
    const anime = await Anime.findById(animeId).lean();

    if (!anime) {
      res.status(404).json({ error: "Anime not found" });
      return;
    }

    const episodes = await Episode.find({ animeId: (anime as any)._id })
      .sort({ episodeNumber: 1 })
      .lean();

    res.json({
      id: (anime as any)._id.toString(),
      title: (anime as any).title,
      description: (anime as any).description ?? null,
      coverImage: (anime as any).coverImage ?? null,
      genres: (anime as any).genres ?? [],
      releaseYear: (anime as any).releaseYear ?? null,
      status: (anime as any).status,
      episodeCount: episodes.length,
      createdAt: (anime as any).createdAt.toISOString(),
      isFeatured: (anime as any).isFeatured,
      episodes: episodes.map((e: any) => ({
        id: e._id.toString(),
        animeId: e.animeId.toString(),
        episodeNumber: e.episodeNumber,
        title: e.title,
        createdAt: e.createdAt.toISOString(),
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
    const animeId = req.params["animeId"] as string;
    const episodeId = req.params["episodeId"] as string;

    // Check premium status for non-owners
    if (req.user!.role !== "owner") {
      const user = await User.findById(userId).lean();
      if (!user || !(user as any).premiumExpiresAt || new Date((user as any).premiumExpiresAt) < new Date()) {
        res.status(403).json({ error: "Premium subscription required" });
        return;
      }
    }

    const episode = await Episode.findOne({ _id: episodeId, animeId }).lean();

    if (!episode) {
      res.status(404).json({ error: "Episode not found" });
      return;
    }

    const token = generateStreamToken(animeId, episodeId, userId);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    res.json({ token, expiresAt, videoUrl: (episode as any).videoUrl });
  } catch (err) {
    req.log.error({ err }, "getStreamToken error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
