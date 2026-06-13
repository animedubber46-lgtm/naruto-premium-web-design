import { Router } from "express";
import { SolveLink } from "../models/SolveLink.js";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

function getClientCountry(req: AuthRequest): string | null {
  return (
    (req.headers["cf-ipcountry"] as string) ||
    (req.headers["x-country-code"] as string) ||
    null
  );
}

// GET /api/solve-links (auth-required, geo-gated)
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const country = getClientCountry(req);

    if (country === "IN") {
      res.status(403).json({
        error: "Solve Link is not available in your region.",
        message: "This feature is not available in India.",
      });
      return;
    }

    const links = await SolveLink.find().sort({ createdAt: -1 }).lean();
    res.json(
      links.map((l: any) => ({
        id: l._id.toString(),
        title: l.title,
        description: l.description ?? null,
        imageUrl: l.imageUrl ?? null,
        shortenerUrl: l.shortenerUrl,
        createdAt: l.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "getSolveLinks error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
