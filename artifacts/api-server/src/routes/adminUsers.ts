import { Router } from "express";
import { User } from "../models/User.js";
import { Session } from "../models/Session.js";
import { hashPassword, generateRandomUsername, generateRandomPassword } from "../lib/auth.js";
import { requireAuth, requireOwner, type AuthRequest } from "../middlewares/authMiddleware.js";

const router = Router();

function mapUser(u: any, extra?: { generatedPassword?: string }) {
  return {
    id: u._id.toString(),
    username: u.username,
    plainPassword: u.plainPassword ?? null,
    isActive: u.isActive,
    premiumExpiresAt: u.premiumExpiresAt ? new Date(u.premiumExpiresAt).toISOString() : null,
    deviceId: u.deviceId ?? null,
    lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
    lastLoginIp: u.lastLoginIp ?? null,
    createdAt: u.createdAt.toISOString(),
    ...(extra ?? {}),
  };
}

// GET /api/admin/users
router.get("/", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = parseInt(req.query["limit"] as string) || 20;
    const search = (req.query["search"] as string) || "";
    const skip = (page - 1) * limit;

    const filter = search
      ? { username: { $regex: search, $options: "i" } }
      : { role: "user" as const };

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments({ role: "user" }),
    ]);

    res.json({ users: users.map((u: any) => mapUser(u)), total, page, limit });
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

    const user = await User.create({
      username,
      passwordHash,
      plainPassword: password,
      role: "user",
      premiumExpiresAt,
      isActive: true,
    });

    res.status(201).json(mapUser(user));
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

    const user = await User.create({
      username,
      passwordHash,
      plainPassword: password,
      role: "user",
      premiumExpiresAt,
      isActive: true,
    });

    res.status(201).json(mapUser(user, { generatedPassword: password }));
  } catch (err) {
    req.log.error({ err }, "generateUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/users/:userId
router.get("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = req.params["userId"] as string;
    const user = await User.findById(userId).lean();

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(mapUser(user));
  } catch (err) {
    req.log.error({ err }, "getUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/users/:userId
router.patch("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = req.params["userId"] as string;
    const { isActive, premiumDays, premiumExpiresAt, password } = req.body as {
      isActive?: boolean | null;
      premiumDays?: number | null;
      premiumExpiresAt?: string | null;
      password?: string | null;
    };

    const updates: Record<string, unknown> = {};

    if (isActive != null) updates["isActive"] = isActive;
    if (password) {
      updates["passwordHash"] = await hashPassword(password);
      updates["plainPassword"] = password;
    }

    // premiumExpiresAt takes priority; premiumDays extends from now/current expiry
    if (premiumExpiresAt != null) {
      updates["premiumExpiresAt"] = new Date(premiumExpiresAt);
    } else if (premiumDays) {
      const existing = await User.findById(userId).lean();
      const base =
        existing && (existing as any).premiumExpiresAt && new Date((existing as any).premiumExpiresAt) > new Date()
          ? new Date((existing as any).premiumExpiresAt)
          : new Date();
      updates["premiumExpiresAt"] = new Date(base.getTime() + premiumDays * 24 * 60 * 60 * 1000);
    }

    const updated = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true });

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(mapUser(updated));
  } catch (err) {
    req.log.error({ err }, "updateUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/admin/users/:userId
router.delete("/:userId", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = req.params["userId"] as string;
    await User.findByIdAndDelete(userId);
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    req.log.error({ err }, "deleteUser error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users/:userId/reset-device
router.post("/:userId/reset-device", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = req.params["userId"] as string;
    await User.findByIdAndUpdate(userId, { $set: { deviceId: null } });
    res.json({ success: true, message: "Device lock reset" });
  } catch (err) {
    req.log.error({ err }, "resetUserDevice error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/users/:userId/sessions
router.get("/:userId/sessions", requireAuth, requireOwner, async (req: AuthRequest, res) => {
  try {
    const userId = req.params["userId"] as string;
    const sessions = await Session.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();

    res.json(
      sessions.map((s: any) => ({
        id: s._id.toString(),
        userId: s.userId.toString(),
        deviceId: s.deviceId,
        ipAddress: s.ipAddress ?? null,
        userAgent: s.userAgent ?? null,
        createdAt: s.createdAt.toISOString(),
        expiresAt: s.expiresAt ? new Date(s.expiresAt).toISOString() : null,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "getUserSessions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
