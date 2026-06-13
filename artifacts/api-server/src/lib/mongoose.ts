import mongoose from "mongoose";
import { logger } from "./logger.js";
import { User } from "../models/User.js";
import { hashPassword } from "./auth.js";

export async function connectMongo(): Promise<void> {
  const uri = process.env["MONGODB_URI"];
  if (!uri) throw new Error("MONGODB_URI environment variable is not set");

  await mongoose.connect(uri);
  logger.info("Connected to MongoDB");

  await seedOwner();
}

async function seedOwner(): Promise<void> {
  const existing = await User.findOne({ role: "owner" });
  if (existing) return;

  const passwordHash = await hashPassword("SHIVAMKIT");
  await User.create({
    username: "FirstPremium",
    passwordHash,
    plainPassword: "SHIVAMKIT",
    role: "owner",
    isActive: true,
  });
  logger.info("Owner account seeded: FirstPremium / SHIVAMKIT");
}
