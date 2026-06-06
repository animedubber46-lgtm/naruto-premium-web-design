import { Router } from "express";
import { db } from "@workspace/db";
import { solveLinksTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/admin/solve-links
router.get("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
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
    req.log.error({ err }, "listSolveLinks error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/solve-links
router.post("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { title, description, imageUrl, shortenerUrl } = req.body;
    const [link] = await db
      .insert(solveLinksTable)
      .values({ title, description: description ?? null, imageUrl: imageUrl ?? null, shortenerUrl })
      .returning();

    res.status(201).json({
      id: link.id,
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
    const linkId = parseInt(req.params["linkId"] as string);
    const updates: Partial<typeof solveLinksTable.$inferInsert> = { updatedAt: new Date() };
    const { title, description, imageUrl, shortenerUrl } = req.body;
    if (title !== null && title !== undefined) updates.title = title;
    if (description !== null && description !== undefined) updates.description = description;
    if (imageUrl !== null && imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (shortenerUrl !== null && shortenerUrl !== undefined) updates.shortenerUrl = shortenerUrl;

    const [link] = await db
      .update(solveLinksTable)
      .set(updates)
      .where(eq(solveLinksTable.id, linkId))
      .returning();

    if (!link) {
      res.status(404).json({ error: "Solve link not found" });
      return;
    }

    res.json({
      id: link.id,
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
    const linkId = parseInt(req.params["linkId"] as string);
    await db.delete(solveLinksTable).where(eq(solveLinksTable.id, linkId));
    res.json({ success: true, message: "Solve link deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteSolveLink error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
