import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { comparePassword, signToken, hashPassword } from "../lib/auth.js";
import { requireAuth, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { username, password, deviceId } = req.body as {
      username: string;
      password: string;
      deviceId: string;
    };

    if (!username || !password || !deviceId) {
      res.status(400).json({ error: "username, password, and deviceId are required" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, username))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: "Account is disabled" });
      return;
    }

    // One-device protection for non-owner users
    if (user.role !== "owner" && user.deviceId && user.deviceId !== deviceId) {
      res.status(403).json({ error: "Account already active on another device." });
      return;
    }

    // Check premium expiry for regular users
    if (user.role === "user") {
      if (!user.premiumExpiresAt || new Date(user.premiumExpiresAt) < new Date()) {
        res.status(403).json({ error: "Premium subscription has expired. Please renew." });
        return;
      }
    }

    // Update device lock, last login
    await db
      .update(usersTable)
      .set({
        deviceId,
        lastLoginAt: new Date(),
        lastLoginIp: req.ip,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, user.id));

    // Log session
    await db.insert(sessionsTable).values({
      userId: user.id,
      deviceId,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] ?? null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const token = signToken({ userId: user.id, username: user.username, role: user.role });

    res.json({
      token,
      role: user.role,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        premiumExpiresAt: user.premiumExpiresAt?.toISOString() ?? null,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/logout
router.post("/logout", requireAuth, async (req: AuthRequest, res) => {
  res.json({ success: true, message: "Logged out" });
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      premiumExpiresAt: user.premiumExpiresAt?.toISOString() ?? null,
      isActive: user.isActive,
    });
  } catch (err) {
    req.log.error({ err }, "getMe error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
