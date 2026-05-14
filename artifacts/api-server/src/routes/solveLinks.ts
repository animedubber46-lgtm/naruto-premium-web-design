import { Router } from "express";
import { db } from "@workspace/db";
import { solveLinksTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// Simple IP-based geolocation check (no external dependency needed)
function isIndianIP(ip: string): boolean {
  // In production, use a proper geo-IP service
  // For now, check common Indian ISP IP ranges or use the header
  const forwardedFor = ip;
  // This is a placeholder — actual geo-IP detection requires a library or API
  // We'll rely on Cloudflare's CF-IPCountry header in production
  return false; // Default: allow (non-India)
}

function getClientCountry(req: AuthRequest): string | null {
  // Check Cloudflare / CDN headers first
  return (
    (req.headers["cf-ipcountry"] as string) ||
    (req.headers["x-country-code"] as string) ||
    null
  );
}

// GET /api/solve-links (public, geo-gated)
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const country = getClientCountry(req);
    const clientIp = req.ip ?? "";

    // Block Indian users
    if (country === "IN" || isIndianIP(clientIp)) {
      res.status(403).json({
        error: "Solve Link is not available in your region.",
        message: "This feature is not available in India.",
      });
      return;
    }

    const links = await db.select().from(solveLinksTable).orderBy(desc(solveLinksTable.createdAt));
    res.json(
      links.map((l) => ({
        id: l.id,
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
