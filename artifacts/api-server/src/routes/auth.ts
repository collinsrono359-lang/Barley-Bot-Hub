/**
 * Email + password authentication — no OTP.
 * Users stored in data/authUsers.json (hashed with bcrypt).
 * JWT issued on login/signup, verified by the auth middleware.
 * EDUCATIONAL PURPOSE ONLY.
 */

import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { BOT_CONFIG } from "../bot/config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const USERS_FILE = join(BOT_CONFIG.dataDir, "authUsers.json");
const JWT_SECRET = process.env["SESSION_SECRET"] || "slayerbot-dev-secret-change-in-prod";
const JWT_EXPIRES = "30d";

interface AuthUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

function readUsers(): AuthUser[] {
  try {
    if (existsSync(USERS_FILE)) return JSON.parse(readFileSync(USERS_FILE, "utf8"));
  } catch {}
  return [];
}

function writeUsers(users: AuthUser[]) {
  mkdirSync(dirname(USERS_FILE), { recursive: true });
  writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function toPublic(u: AuthUser) {
  return { id: u.id, email: u.email, createdAt: u.createdAt };
}

function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

const router = Router();

// ── POST /auth/signup ─────────────────────────────────────────────────────────
router.post("/auth/signup", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Invalid email address." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  const users = readUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user: AuthUser = {
    id: Math.random().toString(36).slice(2) + Date.now().toString(36),
    email: email.toLowerCase().trim(),
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeUsers(users);

  const token = signToken(user.id);
  res.status(201).json({ token, user: toPublic(user) });
});

// ── POST /auth/login ──────────────────────────────────────────────────────────
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const users = readUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
  if (!user) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const token = signToken(user.id);
  res.json({ token, user: toPublic(user) });
});

// ── GET /auth/me ──────────────────────────────────────────────────────────────
router.get("/auth/me", (req, res) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) { res.status(401).json({ error: "Not authenticated." }); return; }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const users = readUsers();
    const user = users.find(u => u.id === payload.sub);
    if (!user) { res.status(401).json({ error: "User not found." }); return; }
    res.json(toPublic(user));
  } catch {
    res.status(401).json({ error: "Invalid or expired token." });
  }
});

export { JWT_SECRET };
export default router;
