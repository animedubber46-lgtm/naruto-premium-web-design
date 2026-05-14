import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET ?? "anime-premium-secret-change-in-production";
const JWT_EXPIRES_IN = "7d";

export interface TokenPayload {
  userId: number;
  username: string;
  role: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateRandomUsername(): string {
  const adjectives = ["Shadow", "Neon", "Cyber", "Ghost", "Storm", "Iron", "Dark", "Swift"];
  const nouns = ["Blade", "Wolf", "Fox", "Drake", "Hawk", "Raven", "Tiger", "Void"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 9999);
  return `${adj}${noun}${num}`;
}

export function generateRandomPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export function encryptVideoUrl(url: string): string {
  // Simple XOR obfuscation — not production-grade but prevents casual inspection
  const key = "AIWW_KEY_2025";
  let result = "";
  for (let i = 0; i < url.length; i++) {
    result += String.fromCharCode(url.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return Buffer.from(result).toString("base64");
}

export function generateStreamToken(animeId: number, episodeId: number, userId: number): string {
  const payload = { animeId, episodeId, userId, type: "stream" };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30m" });
}
