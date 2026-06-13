import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    plainPassword: { type: String, default: null },
    role: { type: String, enum: ["owner", "user"], default: "user" },
    isActive: { type: Boolean, default: true },
    premiumExpiresAt: { type: Date, default: null },
    deviceId: { type: String, default: null },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: null },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
