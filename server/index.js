import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import multer from "multer";
import Razorpay from "razorpay";
import {
  DB_MODE,
  execute,
  getMediaFile,
  getStoredSite,
  initDatabase,
  queryAll,
  queryOne,
  saveMediaFile,
  setStoredSite,
} from "./db.js";
import { getMemberPayload, requireAdmin, signAdminToken, signMemberToken } from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const app = express();
const PORT = Number(process.env.PORT || 4000);

// Security response headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});

// Strict CORS — only reflect explicitly configured origins!
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // same-origin / curl / server-to-server
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (process.env.NODE_ENV !== "production" && /^http:\/\/localhost:\d+$/.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

// Simple sliding-window rate limiter
const rateBuckets = new Map();
function rateLimit(prefix, limit, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const key = `${prefix}:${ip}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= limit) {
      return res.status(429).json({ error: "Too many requests. Please try again later." });
    }
    entry.count += 1;
    next();
  };
}

async function seedAdmin() {
  const row = await queryOne("SELECT COUNT(*) AS c FROM admins");
  const count = Number(row?.c || 0);
  if (count > 0) return;

  const email = (process.env.ADMIN_EMAIL || "thedixaclubofficial@gmail.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "dixa-admin-2026");
  if (!password) {
    console.warn("[ADMIN] ADMIN_PASSWORD is not set in production! Admin login remains disabled until ADMIN_PASSWORD is set.");
    return;
  }
  if (!process.env.ADMIN_PASSWORD) {
    console.warn(`[ADMIN] Local dev login created: ${email} / ${password}`);
  }
  const hash = bcrypt.hashSync(password, 10);
  await execute("INSERT INTO admins (email, password_hash, created_at) VALUES (?, ?, ?)", [
    email,
    hash,
    new Date().toISOString(),
  ]);
}

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function safeEqualHex(a, b) {
  if (!a || !b) return false;
  const ba = Buffer.from(String(a), "utf8");
  const bb = Buffer.from(String(b), "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

async function calculatePlanPricing({ planId, billing = "yearly", tierIndex = 0 }) {
  const stored = await getStoredSite();
  const sub = stored?.data?.subscriptionPage || {};
  const plans = sub.plans || [];
  const plan = plans.find((p) => p.id === planId);
  if (!plan) return null;

  const baseMonthly = Math.max(0, Number(plan.monthlyPrice) || 0);
  const discountPct = Math.min(90, Math.max(0, Number(sub.yearlyDiscountPct ?? 17)));
  const tiers = Array.isArray(plan.sliderTiers) ? plan.sliderTiers : [];
  const safeTierIndex = Math.max(0, Math.min(Number(tierIndex) || 0, Math.max(0, tiers.length - 1)));
  const tier = tiers[safeTierIndex];
  const multiplier = Number(tier?.multiplier || 1);

  if (baseMonthly === 0) {
    return {
      plan,
      billing: "free",
      tierIndex: safeTierIndex,
      tierLabel: tier?.label || plan.audienceLabel || "Free",
      amountInr: 0,
      amountPaise: 0,
      durationDays: 3650,
    };
  }

  const adjustedMonthly = Math.round(baseMonthly * multiplier);
  if (billing === "monthly") {
    return {
      plan,
      billing: "monthly",
      tierIndex: safeTierIndex,
      tierLabel: tier?.label || plan.audienceLabel || "Monthly",
      amountInr: adjustedMonthly,
      amountPaise: adjustedMonthly * 100,
      durationDays: 30,
    };
  }

  const yearlyMonthly = Math.round(adjustedMonthly * (1 - discountPct / 100));
  const totalYearly = yearlyMonthly * 12;
  return {
    plan,
    billing: "yearly",
    tierIndex: safeTierIndex,
    tierLabel: tier?.label || plan.audienceLabel || "Yearly",
    amountInr: totalYearly,
    amountPaise: totalYearly * 100,
    durationDays: 365,
  };
}

async function activateSubscriber({ email, name, planId, planName, billing, durationDays, orderId }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationDays * 86400 * 1000).toISOString();
  await execute(
    `INSERT INTO subscribers (email, name, plan_id, plan_name, billing, status, started_at, expires_at, last_order_id)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       name = EXCLUDED.name,
       plan_id = EXCLUDED.plan_id,
       plan_name = EXCLUDED.plan_name,
       billing = EXCLUDED.billing,
       status = 'active',
       started_at = EXCLUDED.started_at,
       expires_at = EXCLUDED.expires_at,
       last_order_id = EXCLUDED.last_order_id`,
    [cleanEmail, name || "", planId, planName, billing, now.toISOString(), expiresAt, orderId || null]
  );

  return await queryOne("SELECT * FROM subscribers WHERE email = ?", [cleanEmail]);
}

// ------------------------------------------------------------------
// Razorpay Webhook MUST read raw body BEFORE express.json()!
// ------------------------------------------------------------------
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  const signature = req.headers["x-razorpay-signature"];
  if (!webhookSecret) {
    return res.status(503).json({ error: "Webhook secret not configured." });
  }
  const rawBody = req.body;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  if (!safeEqualHex(expected, signature)) {
    return res.status(400).json({ error: "Invalid webhook signature." });
  }

  try {
    const event = JSON.parse(rawBody.toString("utf8"));
    const entity = event?.payload?.payment?.entity;
    if (event.event === "payment.captured" && entity?.order_id) {
      const order = await queryOne("SELECT * FROM orders WHERE razorpay_order_id = ?", [entity.order_id]);
      if (order && order.status !== "paid") {
        if (
          Number(entity.amount) !== Number(order.amount_paise) ||
          String(entity.currency || "INR").toUpperCase() !== "INR"
        ) {
          console.error("[WEBHOOK] Amount/currency mismatch:", order.id, entity.amount, order.amount_paise);
          return res.status(400).json({ error: "Amount mismatch." });
        }
        await execute(
          "UPDATE orders SET status = 'paid', razorpay_payment_id = ?, payment_method = ?, paid_at = ? WHERE id = ?",
          [entity.id, entity.method || "upi", new Date().toISOString(), order.id]
        );
        await activateSubscriber({
          email: order.customer_email,
          name: order.customer_name,
          planId: order.plan_id,
          planName: order.plan_name,
          billing: order.billing,
          durationDays: order.billing === "yearly" ? 365 : 30,
          orderId: order.id,
        });
      }
    } else if (event.event === "payment.failed" && entity?.order_id) {
      await execute("UPDATE orders SET status = 'failed' WHERE razorpay_order_id = ? AND status != 'paid'", [
        entity.order_id,
      ]);
    }
    return res.json({ received: true });
  } catch (err) {
    console.error("[WEBHOOK] Error:", err);
    return res.status(500).json({ error: "Webhook handling failed." });
  }
});

app.use(express.json({ limit: "25mb" }));

// File uploads stored inside DB — SVG excluded to prevent Stored XSS!
const SAFE_UPLOAD_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
function matchesMagicBytes(buf, ext) {
  if (!buf || buf.length < 12) return false;
  if (ext === ".jpg" || ext === ".jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (ext === ".png") return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (ext === ".gif") return buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38;
  if (ext === ".webp") return buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50;
  if (ext === ".woff") return buf[0] === 0x77 && buf[1] === 0x4f && buf[2] === 0x46 && buf[3] === 0x46;
  if (ext === ".woff2") return buf[0] === 0x77 && buf[1] === 0x4f && buf[2] === 0x46 && buf[3] === 0x32;
  if (ext === ".otf") return buf[0] === 0x4f && buf[1] === 0x54 && buf[2] === 0x54 && buf[3] === 0x4f;
  if (ext === ".ttf") return (buf[0] === 0x00 && buf[1] === 0x01 && buf[2] === 0x00 && buf[3] === 0x00) || (buf[0] === 0x74 && buf[1] === 0x72 && buf[2] === 0x75 && buf[3] === 0x65);
  return false;
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!SAFE_UPLOAD_TYPES[ext]) return cb(new Error("Unsupported file type."));
    cb(null, true);
  },
});

// ------------------------------------------------------------------
// Health Check Routes (for Render + UptimeRobot 10-min keep-alive)
// ------------------------------------------------------------------
async function healthHandler(_req, res) {
  res.json({
    ok: true,
    db: DB_MODE,
    time: new Date().toISOString(),
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  });
}
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// Serve persistent uploaded images/fonts from DB with sandbox headers
app.get("/api/media/:id", async (req, res) => {
  try {
    if (!/^[a-zA-Z0-9-]+$/.test(req.params.id)) return res.status(404).end();
    const file = await getMediaFile(req.params.id);
    if (!file) return res.status(404).end();
    const safeCt = Object.values(SAFE_UPLOAD_TYPES).includes(file.mimeType)
      ? file.mimeType
      : "application/octet-stream";
    res.setHeader("Content-Type", safeCt);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.send(file.buffer);
  } catch (err) {
    console.error("[MEDIA] Error:", err);
    res.status(500).end();
  }
});

// ------------------------------------------------------------------
// Public CMS, Newsletter & Contact APIs
// ------------------------------------------------------------------
app.get("/api/site", async (_req, res) => {
  try {
    const stored = await getStoredSite();
    if (!stored) return res.json({ data: null, updatedAt: null });
    const safe = { ...stored.data };
    if (safe.adminSettings) safe.adminSettings = { passcode: "" };
    return res.json({ data: safe, updatedAt: stored.updatedAt });
  } catch (err) {
    console.error("[GET /api/site]", err);
    return res.status(500).json({ error: "Failed to load site data." });
  }
});

app.post("/api/newsletter", rateLimit("nl", 15, 15 * 60 * 1000), async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    await execute(
      "INSERT INTO newsletter (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING",
      [email, new Date().toISOString()]
    );
    return res.json({ ok: true, message: "Subscribed successfully!" });
  } catch (err) {
    console.error("[POST /api/newsletter]", err);
    return res.status(500).json({ error: "Could not subscribe right now." });
  }
});

app.post("/api/contact", rateLimit("msg", 10, 15 * 60 * 1000), async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const subject = String(req.body?.subject || "").trim();
    const message = String(req.body?.message || "").trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return res.status(400).json({ error: "Name, valid email, and message are required." });
    }
    await execute(
      "INSERT INTO messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, 'unread', ?)",
      [name, email, subject, message, new Date().toISOString()]
    );
    return res.json({ ok: true, message: "Message received! We'll reply shortly." });
  } catch (err) {
    console.error("[POST /api/contact]", err);
    return res.status(500).json({ error: "Could not send message." });
  }
});

// ------------------------------------------------------------------
// Razorpay Payments (UPI, GPay, PhonePe, Paytm, QR, Cards, Netbanking)
// ------------------------------------------------------------------
app.get("/api/payments/config", (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const configured = Boolean(keyId && keySecret);
  res.json({
    configured,
    keyId: configured ? keyId : "",
    mode: configured ? (keyId.startsWith("rzp_live_") ? "live" : "test") : "unconfigured",
  });
});

app.post("/api/payments/create-order", rateLimit("pay", 15, 15 * 60 * 1000), async (req, res) => {
  try {
    const { planId, billing = "yearly", tierIndex = 0, name = "", email = "", phone = "" } = req.body || {};
    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone || "").trim();

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "Please enter your full name and a valid email address." });
    }

    const pricing = await calculatePlanPricing({ planId, billing, tierIndex });
    if (!pricing) {
      return res.status(404).json({ error: "Selected subscription plan was not found." });
    }

    const orderId = `ord_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const now = new Date().toISOString();

    if (pricing.amountPaise === 0) {
      await execute(
        `INSERT INTO orders (id, customer_name, customer_email, customer_phone, plan_id, plan_name, billing, tier_index, tier_label, amount_paise, currency, payment_method, status, created_at, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, 'free', ?, ?, 0, 'INR', 'free', 'paid', ?, ?)`,
        [orderId, cleanName, cleanEmail, cleanPhone, pricing.plan.id, pricing.plan.name, pricing.tierIndex, pricing.tierLabel, now, now]
      );
      await execute(
        "INSERT INTO newsletter (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING",
        [cleanEmail, now]
      );
      const sub = await activateSubscriber({
        email: cleanEmail,
        name: cleanName,
        planId: pricing.plan.id,
        planName: pricing.plan.name,
        billing: "free",
        durationDays: 3650,
        orderId,
      });

      return res.json({
        free: true,
        orderId,
        memberToken: signMemberToken(sub),
        subscriber: { email: sub.email, name: sub.name, planId: sub.plan_id, planName: sub.plan_name },
      });
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return res.status(503).json({
        error: "Live UPI/card payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your Render environment variables.",
        code: "RAZORPAY_NOT_CONFIGURED",
      });
    }

    const rzpOrder = await razorpay.orders.create({
      amount: pricing.amountPaise,
      currency: "INR",
      receipt: orderId,
      notes: {
        planId: pricing.plan.id,
        planName: pricing.plan.name,
        billing: pricing.billing,
        customerEmail: cleanEmail,
      },
    });

    await execute(
      `INSERT INTO orders (id, razorpay_order_id, customer_name, customer_email, customer_phone, plan_id, plan_name, billing, tier_index, tier_label, amount_paise, currency, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'created', ?)`,
      [
        orderId,
        rzpOrder.id,
        cleanName,
        cleanEmail,
        cleanPhone,
        pricing.plan.id,
        pricing.plan.name,
        pricing.billing,
        pricing.tierIndex,
        pricing.tierLabel,
        pricing.amountPaise,
        now,
      ]
    );

    return res.json({
      free: false,
      orderId,
      razorpayOrderId: rzpOrder.id,
      amount: pricing.amountPaise,
      amountInr: pricing.amountInr,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID.trim(),
      planName: pricing.plan.name,
      billing: pricing.billing,
      tierLabel: pricing.tierLabel,
    });
  } catch (err) {
    console.error("[CREATE ORDER] Error:", err);
    return res.status(500).json({ error: err?.error?.description || err?.message || "Could not start payment order." });
  }
});

app.post("/api/payments/verify", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return res.status(503).json({ error: "Payment gateway secret missing on server." });
    }
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Incomplete payment verification data." });
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!safeEqualHex(expected, razorpay_signature)) {
      return res.status(400).json({ error: "Payment signature verification failed." });
    }

    const order = await queryOne("SELECT * FROM orders WHERE razorpay_order_id = ?", [razorpay_order_id]);
    if (!order) return res.status(404).json({ error: "Order not found." });

    let method = "upi";
    try {
      const razorpay = getRazorpayClient();
      if (razorpay) {
        const payment = await razorpay.payments.fetch(razorpay_payment_id);
        if (payment?.amount !== undefined && Number(payment.amount) !== Number(order.amount_paise)) {
          return res.status(400).json({ error: "Payment amount mismatch. Order was not activated." });
        }
        if (payment?.currency && String(payment.currency).toUpperCase() !== "INR") {
          return res.status(400).json({ error: "Payment currency mismatch. Expected INR." });
        }
        if (payment?.order_id && payment.order_id !== razorpay_order_id) {
          return res.status(400).json({ error: "Payment does not belong to this order." });
        }
        if (payment?.method) method = payment.method;
      }
    } catch {
      // ignore
    }

    const now = new Date().toISOString();
    await execute(
      `UPDATE orders SET status = 'paid', razorpay_payment_id = ?, razorpay_signature = ?, payment_method = ?, paid_at = ? WHERE id = ?`,
      [razorpay_payment_id, razorpay_signature, method, now, order.id]
    );

    const sub = await activateSubscriber({
      email: order.customer_email,
      name: order.customer_name,
      planId: order.plan_id,
      planName: order.plan_name,
      billing: order.billing,
      durationDays: order.billing === "yearly" ? 365 : 30,
      orderId: order.id,
    });

    return res.json({
      ok: true,
      orderId: order.id,
      paymentId: razorpay_payment_id,
      method,
      memberToken: signMemberToken(sub),
      subscriber: {
        email: sub.email,
        name: sub.name,
        planId: sub.plan_id,
        planName: sub.plan_name,
        expiresAt: sub.expires_at,
      },
    });
  } catch (err) {
    console.error("[VERIFY PAYMENT] Error:", err);
    return res.status(500).json({ error: "Payment verification failed." });
  }
});

app.get("/api/membership/me", async (req, res) => {
  const member = getMemberPayload(req);
  if (!member) return res.json({ active: false, member: null });
  const dbSub = await queryOne("SELECT * FROM subscribers WHERE email = ?", [member.email]);
  if (!dbSub || dbSub.status !== "active") return res.json({ active: false, member: null });
  if (dbSub.expires_at && new Date(dbSub.expires_at).getTime() < Date.now()) {
    return res.json({ active: false, member: null });
  }
  return res.json({
    active: true,
    member: {
      email: dbSub.email,
      name: dbSub.name,
      planId: dbSub.plan_id,
      planName: dbSub.plan_name,
      billing: dbSub.billing,
      expiresAt: dbSub.expires_at,
    },
  });
});

// ------------------------------------------------------------------
// Admin Auth
// ------------------------------------------------------------------
app.post("/api/auth/login", rateLimit("login", 10, 15 * 60 * 1000), async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const admin = await queryOne("SELECT * FROM admins WHERE email = ?", [email]);
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    return res.json({
      token: signAdminToken(admin),
      admin: { id: admin.id, email: admin.email },
    });
  } catch (err) {
    console.error("[LOGIN] Error:", err);
    return res.status(500).json({ error: "Sign-in failed." });
  }
});

app.get("/api/auth/me", requireAdmin, (req, res) => {
  res.json({ ok: true, admin: { id: req.admin.sub, email: req.admin.email } });
});

app.post("/api/admin/change-password", requireAdmin, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || "");
    const newPassword = String(req.body?.newPassword || "");
    const newEmail = String(req.body?.newEmail || "").trim().toLowerCase();
    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters." });
    }
    const admin = await queryOne("SELECT * FROM admins WHERE id = ?", [Number(req.admin.sub)]);
    if (!admin || !bcrypt.compareSync(currentPassword, admin.password_hash)) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }
    const nextHash = bcrypt.hashSync(newPassword, 10);
    const nextEmail = newEmail || admin.email;
    await execute("UPDATE admins SET email = ?, password_hash = ? WHERE id = ?", [nextEmail, nextHash, admin.id]);
    return res.json({ ok: true, email: nextEmail, token: signAdminToken({ id: admin.id, email: nextEmail }) });
  } catch (err) {
    console.error("[CHANGE PW] Error:", err);
    return res.status(500).json({ error: "Could not update credentials." });
  }
});

// ------------------------------------------------------------------
// Admin CMS & Business Dashboard
// ------------------------------------------------------------------
app.put("/api/site", requireAdmin, async (req, res) => {
  try {
    const incoming = req.body?.data;
    if (!incoming || typeof incoming !== "object" || !incoming.brand) {
      return res.status(400).json({ error: "Invalid site payload." });
    }
    const updatedAt = await setStoredSite(incoming);
    res.json({ ok: true, updatedAt });
  } catch (err) {
    console.error("[PUT /api/site]", err);
    res.status(500).json({ error: "Failed to save site data." });
  }
});

app.post("/api/upload", requireAdmin, (req, res) => {
  upload.single("file")(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message || "Upload failed." });
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });
    try {
      const ext = path.extname(req.file.originalname || "").toLowerCase();
      const safeMime = SAFE_UPLOAD_TYPES[ext];
      if (!safeMime || !matchesMagicBytes(req.file.buffer, ext)) {
        return res.status(400).json({ error: "File contents do not match an allowed image/font type." });
      }
      const saved = await saveMediaFile({
        filename: String(req.file.originalname || "upload").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120),
        mimeType: safeMime,
        buffer: req.file.buffer,
      });
      res.json({ ok: true, ...saved });
    } catch (saveErr) {
      console.error("[UPLOAD] Error:", saveErr);
      res.status(500).json({ error: "Could not store uploaded file." });
    }
  });
});

app.get("/api/admin/overview", requireAdmin, async (_req, res) => {
  try {
    const paidRow = await queryOne(
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount_paise), 0) AS revenue FROM orders WHERE status = 'paid' AND amount_paise > 0"
    );
    const subsRow = await queryOne("SELECT COUNT(*) AS count FROM subscribers WHERE status = 'active'");
    const nlRow = await queryOne("SELECT COUNT(*) AS count FROM newsletter");
    const msgRow = await queryOne("SELECT COUNT(*) AS count FROM messages WHERE status = 'unread'");
    const orders = await queryAll("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100");
    const subscribers = await queryAll("SELECT * FROM subscribers ORDER BY started_at DESC LIMIT 200");
    const newsletter = await queryAll("SELECT * FROM newsletter ORDER BY created_at DESC LIMIT 200");
    const messages = await queryAll("SELECT * FROM messages ORDER BY created_at DESC LIMIT 200");

    res.json({
      stats: {
        paidOrders: Number(paidRow?.count || 0),
        totalRevenueInr: Math.round(Number(paidRow?.revenue || 0) / 100),
        activeSubscribers: Number(subsRow?.count || 0),
        newsletterCount: Number(nlRow?.count || 0),
        unreadMessages: Number(msgRow?.count || 0),
      },
      orders,
      subscribers,
      newsletter,
      messages,
    });
  } catch (err) {
    console.error("[OVERVIEW] Error:", err);
    res.status(500).json({ error: "Failed to load dashboard overview." });
  }
});

app.patch("/api/admin/messages/:id", requireAdmin, async (req, res) => {
  const status = req.body?.status === "read" ? "read" : "unread";
  await execute("UPDATE messages SET status = ? WHERE id = ?", [status, Number(req.params.id)]);
  res.json({ ok: true });
});

app.delete("/api/admin/messages/:id", requireAdmin, async (req, res) => {
  await execute("DELETE FROM messages WHERE id = ?", [Number(req.params.id)]);
  res.json({ ok: true });
});

// Serve compiled frontend if present (optional when frontend is on Cloudflare Pages)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
      return res.status(404).json({ error: "Not found." });
    }
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

(async () => {
  await initDatabase();
  await seedAdmin();
  app.listen(PORT, () => {
    console.log(`[DIXA SERVER] Running on http://localhost:${PORT} (DB: ${DB_MODE})`);
    console.log(`[DIXA SERVER] Keep-alive health check: GET /health`);
    console.log(`[DIXA SERVER] Razorpay UPI/Cards: ${process.env.RAZORPAY_KEY_ID ? "CONFIGURED" : "Not configured (add keys in env)"}`);
  });
})().catch((err) => {
  console.error("[STARTUP FAILED]", err);
  process.exit(1);
});
