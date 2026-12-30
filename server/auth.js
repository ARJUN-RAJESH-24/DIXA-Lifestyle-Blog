import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const FALLBACK_SECRET = crypto.randomBytes(48).toString("hex");
let warnedMissingSecret = false;

export function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      "[AUTH] Warning: JWT_SECRET not set in .env (using ephemeral secret; tokens reset on restart). Set JWT_SECRET in production!"
    );
  }
  return FALLBACK_SECRET;
}

export function signAdminToken(admin) {
  return jwt.sign(
    { role: "admin", sub: String(admin.id), email: admin.email },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

export function signMemberToken(subscriber) {
  return jwt.sign(
    {
      role: "member",
      email: subscriber.email,
      planId: subscriber.plan_id,
      planName: subscriber.plan_name,
      expiresAt: subscriber.expires_at,
    },
    getJwtSecret(),
    { expiresIn: "30d" }
  );
}

function extractBearer(req) {
  const h = req.headers.authorization || "";
  if (h.startsWith("Bearer ")) return h.slice(7).trim();
  return null;
}

export function requireAdmin(req, res, next) {
  const token = extractBearer(req);
  if (!token) return res.status(401).json({ error: "Admin sign-in required." });
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (payload.role !== "admin") return res.status(403).json({ error: "Forbidden." });
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}

export function getMemberPayload(req) {
  const token = extractBearer(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (payload.role !== "member") return null;
    if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
