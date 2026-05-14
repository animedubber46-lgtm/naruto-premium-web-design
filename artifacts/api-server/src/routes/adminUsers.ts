import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, sessionsTable } from "@workspace/db";
import { eq, ilike, count, desc, or } from "drizzle-orm";
import {
  hashPassword,
  generateRandomUsername,
  generateRandomPassword,
} from "../lib/auth.js";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/admin/users
router.get("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = parseInt(req.query["limit"] as string) || 20;
    const search = (req.query["search"] as string) || "";
    const offset = (page - 1) * limit;

    let query = db.select().from(usersTable).where(eq(usersTable.role, "user"));

    const [totalResult] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "user"));

    let users;
    if (search) {
      users = await db
        .select()
        .from(usersTable)
        .where(ilike(usersTable.username, `%${search}%`))
        .orderBy(desc(usersTable.createdAt))
        .limit(limit)
        .offset(offset);
    } else {
      users = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.role, "user"))
        .orderBy(desc(usersTable.createdAt))
        .limit(limit)
        .offset(offset);
    }

    res.json({
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        isActive: u.isActive,
        premiumExpiresAt: u.premiumExpiresAt?.toISOString() ?? null,
        deviceId: u.deviceId ?? null,
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        lastLoginIp: u.lastLoginIp ?? null,
        createdAt: u.createdAt.toISOString(),
      })),
      total: Number(totalResult.count),
      page,
      limit,
    });
  } catch (err) {
    req.log.error({ err }, "listUsers error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users
router.post("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { username, password, premiumDays } = req.body as {
      username: string;
      password: string;
      premiumDays: number;
    };

    const passwordHash = await hashPassword(password);
    const premiumExpiresAt = new Date(Date.now() + premiumDays * 24 * 60 * 60 * 1000);

    const [user] = await db
      .insert(usersTable)
      .values({ username, passwordHash, role: "user", premiumExpiresAt, isActive: true })
      .returning();

    res.status(201).json({
      id: user.id,
      username: user.username,
      isActive: user.isActive,
      premiumExpiresAt: user.premiumExpiresAt?.toISOString() ?? null,
      deviceId: null,
      lastLoginAt: null,
      lastLoginIp: null,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "createUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users/generate
router.post("/generate", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const { premiumDays, customUsername } = req.body as {
      premiumDays: number;
      customUsername?: string | null;
    };

    const username = customUsername || generateRandomUsername();
    const password = generateRandomPassword();
    const passwordHash = await hashPassword(password);
    const premiumExpiresAt = new Date(Date.now() + premiumDays * 24 * 60 * 60 * 1000);

    const [user] = await db
      .insert(usersTable)
      .values({ username, passwordHash, role: "user", premiumExpiresAt, isActive: true })
      .returning();

    res.status(201).json({
      id: user.id,
      username: user.username,
      isActive: user.isActive,
      premiumExpiresAt: user.premiumExpiresAt?.toISOString() ?? null,
      deviceId: null,
      lastLoginAt: null,
      lastLoginIp: null,
      createdAt: user.createdAt.toISOString(),
      // Include generated password in response (one-time only)
      generatedPassword: password,
    });
  } catch (err) {
    req.log.error({ err }, "generateUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/users/:userId
router.get("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params["userId"]!);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      isActive: user.isActive,
      premiumExpiresAt: user.premiumExpiresAt?.toISOString() ?? null,
      deviceId: user.deviceId ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      lastLoginIp: user.lastLoginIp ?? null,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "getUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/users/:userId
router.patch("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params["userId"]!);
    const { isActive, premiumDays, password } = req.body as {
      isActive?: boolean | null;
      premiumDays?: number | null;
      password?: string | null;
    };

    const updates: Partial<typeof usersTable.$inferInsert> = { updatedAt: new Date() };

    if (isActive !== null && isActive !== undefined) updates.isActive = isActive;
    if (password) updates.passwordHash = await hashPassword(password);
    if (premiumDays) {
      const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      const base = existing?.premiumExpiresAt && new Date(existing.premiumExpiresAt) > new Date()
        ? new Date(existing.premiumExpiresAt)
        : new Date();
      updates.premiumExpiresAt = new Date(base.getTime() + premiumDays * 24 * 60 * 60 * 1000);
    }

    const [updated] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, userId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: updated.id,
      username: updated.username,
      isActive: updated.isActive,
      premiumExpiresAt: updated.premiumExpiresAt?.toISOString() ?? null,
      deviceId: updated.deviceId ?? null,
      lastLoginAt: updated.lastLoginAt?.toISOString() ?? null,
      lastLoginIp: updated.lastLoginIp ?? null,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "updateUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/admin/users/:userId
router.delete("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params["userId"]!);
    await db.delete(usersTable).where(eq(usersTable.id, userId));
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users/:userId/reset-device
router.post("/:userId/reset-device", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params["userId"]!);
    await db
      .update(usersTable)
      .set({ deviceId: null, updatedAt: new Date() })
      .where(eq(usersTable.id, userId));
    res.json({ success: true, message: "Device lock reset" });
  } catch (err) {
    req.log.error({ err }, "resetUserDevice error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/users/:userId/sessions
router.get("/:userId/sessions", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = parseInt(req.params["userId"]!);
    const sessions = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.userId, userId))
      .orderBy(desc(sessionsTable.createdAt))
      .limit(50);

    res.json(
      sessions.map((s) => ({
        id: s.id,
        userId: s.userId,
        deviceId: s.deviceId,
        ipAddress: s.ipAddress ?? null,
        userAgent: s.userAgent ?? null,
        createdAt: s.createdAt.toISOString(),
        expiresAt: s.expiresAt?.toISOString() ?? null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "getUserSessions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
