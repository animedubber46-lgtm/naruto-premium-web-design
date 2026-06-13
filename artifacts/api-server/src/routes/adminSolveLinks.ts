import { Router } from "express";
import { SolveLink } from "../models/SolveLink.js";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/admin/solve-links
router.get("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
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
    req.log.error({ err }, "listSolveLinks error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/solve-links
router.post("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { title, description, imageUrl, shortenerUrl } = req.body;
    const link = await SolveLink.create({
      title,
      description: description ?? null,
      imageUrl: imageUrl ?? null,
      shortenerUrl,
    });

    res.status(201).json({
      id: link._id.toString(),
      title: link.title,
      description: link.description ?? null,
      imageUrl: link.imageUrl ?? null,
      shortenerUrl: link.shortenerUrl,
      createdAt: link.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "createSolveLink error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/solve-links/:linkId
router.patch("/:linkId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const linkId = req.params["linkId"] as string;
    const { title, description, imageUrl, shortenerUrl } = req.body;

    const updates: Record<string, unknown> = {};
    if (title != null) updates["title"] = title;
    if (description != null) updates["description"] = description;
    if (imageUrl != null) updates["imageUrl"] = imageUrl;
    if (shortenerUrl != null) updates["shortenerUrl"] = shortenerUrl;

    const link = await SolveLink.findByIdAndUpdate(linkId, { $set: updates }, { new: true });

    if (!link) {
      res.status(404).json({ error: "Solve link not found" });
      return;
    }

    res.json({
      id: link._id.toString(),
      title: link.title,
      description: link.description ?? null,
      imageUrl: link.imageUrl ?? null,
      shortenerUrl: link.shortenerUrl,
      createdAt: link.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "updateSolveLink error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/admin/solve-links/:linkId
router.delete("/:linkId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const linkId = req.params["linkId"] as string;
    await SolveLink.findByIdAndDelete(linkId);
    res.json({ success: true, message: "Solve link deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteSolveLink error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
