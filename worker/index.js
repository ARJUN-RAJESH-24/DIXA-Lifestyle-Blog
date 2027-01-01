/**
 * DIXA Native 24/7 Edge Backend for Cloudflare Workers + Pages Functions + D1 + optional R2
 * Security hardened:
 *  - Web Crypto PBKDF2-SHA256 passwords, HS256-pinned JWTs, HMAC-SHA256 Razorpay verification
 *  - Strict MIME + magic-byte upload validation (no SVG XSS!), sandboxed media responses
 *  - Strict CORS (no wildcard origin reflection with credentials)
 *  - Per-isolate sliding-window rate limiting on login, forms, and order creation
 *  - Input length validation & security response headers
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

// SVG intentionally excluded to prevent Stored XSS on same origin!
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
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// In-memory per-isolate rate limiter (mitigates brute-force & spam bursts)
const rateBuckets = new Map();
function checkRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "unknown";
}

function matchesMagicBytes(bytes, ext) {
  if (bytes.length < 12) return false;
  if (ext === ".jpg" || ext === ".jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (ext === ".png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (ext === ".gif") return bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
  if (ext === ".webp") {
    return (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  if (ext === ".woff") return bytes[0] === 0x77 && bytes[1] === 0x4f && bytes[2] === 0x46 && bytes[3] === 0x46;
  if (ext === ".woff2") return bytes[0] === 0x77 && bytes[1] === 0x4f && bytes[2] === 0x46 && bytes[3] === 0x32;
  if (ext === ".otf") return bytes[0] === 0x4f && bytes[1] === 0x54 && bytes[2] === 0x54 && bytes[3] === 0x4f;
  if (ext === ".ttf") {
    return (
      (bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00) ||
      (bytes[0] === 0x74 && bytes[1] === 0x72 && bytes[2] === 0x75 && bytes[3] === 0x65)
    );
  }
  return false;
}

// ---------- Base64URL & Hex Helpers ----------
function toBase64Url(bytes) {
  let bin = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------- Web Crypto HMAC & HS256-Pinned JWT ----------
async function hmacSha256(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const raw = typeof data === "string" ? enc.encode(data) : data;
  return await crypto.subtle.sign("HMAC", key, raw);
}

async function signJwt(payload, secret, ttlSeconds = 7 * 86400) {
  const header = toBase64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = toBase64Url(enc.encode(JSON.stringify({ ...payload, exp })));
  const sig = toBase64Url(await hmacSha256(secret, `${header}.${body}`));
  return `${header}.${body}.${sig}`;
}

async function verifyJwt(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  try {
    const header = JSON.parse(dec.decode(fromBase64Url(h)));
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;
  } catch {
    return null;
  }
  const expected = toBase64Url(await hmacSha256(secret, `${h}.${b}`));
  if (!timingSafeEqualStr(s, expected)) return null;
  try {
    const payload = JSON.parse(dec.decode(fromBase64Url(b)));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ---------- Web Crypto PBKDF2-SHA256 Password Hashing ----------
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, keyMat, 256);
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(bits)}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false;
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const [, iterStr, saltHex, hashHex] = parts;
  const iterations = Number(iterStr);
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 500000) return false;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) return false;
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((x) => parseInt(x, 16)));
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, keyMat, 256);
  return timingSafeEqualStr(toHex(bits), hashHex);
}

// ---------- Strict CORS & Security Headers ----------
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

function buildCorsHeaders(request, env) {
  const reqOrigin = request.headers.get("Origin") || "";
  const allowed = String(env.CORS_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const headers = { ...SECURITY_HEADERS, Vary: "Origin" };
  // Same-origin requests need no CORS header; only allow explicitly listed origins!
  if (reqOrigin && allowed.includes(reqOrigin)) {
    headers["Access-Control-Allow-Origin"] = reqOrigin;
    headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,PATCH,DELETE,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization";
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  return headers;
}

function json(data, status = 200, cors = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

async function readJson(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

function getBearer(request) {
  const h = request.headers.get("Authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}

async function getStoredSite(env) {
  const row = await env.DB.prepare("SELECT payload, updated_at FROM site_data WHERE id = 1").first();
  if (!row) return null;
  try {
    return { data: JSON.parse(row.payload), updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

async function ensureAdminSeeded(env) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM admins").first();
  if (Number(row?.c || 0) > 0) return;
  const email = String(env.ADMIN_EMAIL || "thedixaclubofficial@gmail.com").trim().toLowerCase();
  const password = String(env.ADMIN_PASSWORD || "").trim();
  if (!password) return;
  const hash = await hashPassword(password);
  await env.DB.prepare("INSERT INTO admins (email, password_hash, created_at) VALUES (?, ?, ?)")
    .bind(email, hash, new Date().toISOString())
    .run();
}

async function requireAdmin(request, env) {
  const secret = env.JWT_SECRET;
  if (!secret) return null;
  const payload = await verifyJwt(getBearer(request), secret);
  if (!payload || payload.role !== "admin") return null;
  return payload;
}

async function calculatePlanPricing(env, { planId, billing = "yearly", tierIndex = 0 }) {
  const stored = await getStoredSite(env);
  const sub = stored?.data?.subscriptionPage || {};
  const plan = (sub.plans || []).find((p) => p.id === planId);
  if (!plan) return null;

  const baseMonthly = Math.max(0, Number(plan.monthlyPrice) || 0);
  const discountPct = Math.min(90, Math.max(0, Number(sub.yearlyDiscountPct ?? 17)));
  const tiers = Array.isArray(plan.sliderTiers) ? plan.sliderTiers : [];
  const safeTierIndex = Math.max(0, Math.min(Number(tierIndex) || 0, Math.max(0, tiers.length - 1)));
  const tier = tiers[safeTierIndex];
  const multiplier = Math.max(0.1, Number(tier?.multiplier || 1));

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

async function activateSubscriber(env, { email, name, planId, planName, billing, durationDays, orderId }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationDays * 86400 * 1000).toISOString();
  await env.DB.prepare(
    `INSERT INTO subscribers (email, name, plan_id, plan_name, billing, status, started_at, expires_at, last_order_id)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       name = excluded.name,
       plan_id = excluded.plan_id,
       plan_name = excluded.plan_name,
       billing = excluded.billing,
       status = 'active',
       started_at = excluded.started_at,
       expires_at = excluded.expires_at,
       last_order_id = excluded.last_order_id`
  )
    .bind(cleanEmail, name || "", planId, planName, billing, now.toISOString(), expiresAt, orderId || null)
    .run();
  return await env.DB.prepare("SELECT * FROM subscribers WHERE email = ?").bind(cleanEmail).first();
}

export default {
  async fetch(request, env) {
    const cors = buildCorsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);
    const path = url.pathname;
    const ip = getClientIp(request);

    try {
      // Health check
      if (request.method === "GET" && (path === "/health" || path === "/api/health")) {
        return json(
          {
            ok: true,
            runtime: "cloudflare-workers",
            db: "d1",
            media: env.MEDIA ? "r2" : "d1",
            razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
            time: new Date().toISOString(),
          },
          200,
          cors
        );
      }

      // Public site data
      if (request.method === "GET" && path === "/api/site") {
        const stored = await getStoredSite(env);
        if (!stored) return json({ data: null, updatedAt: null }, 200, cors);
        const safe = { ...stored.data };
        if (safe.adminSettings) safe.adminSettings = { passcode: "" };
        return json({ data: safe, updatedAt: stored.updatedAt }, 200, cors);
      }

      // Sandboxed media fetch (blocks inline HTML/SVG execution)
      if (request.method === "GET" && path.startsWith("/api/media/")) {
        const id = path.slice("/api/media/".length);
        if (!id || !/^[a-zA-Z0-9-]+$/.test(id)) return new Response("Not found", { status: 404, headers: cors });

        const mediaHeaders = (ct) => ({
          "Content-Type": ct,
          "Cache-Control": "public, max-age=31536000, immutable",
          "Content-Security-Policy": "default-src 'none'; sandbox",
          ...cors,
        });

        if (env.MEDIA) {
          const obj = await env.MEDIA.get(id);
          if (obj) {
            const safeCt = Object.values(SAFE_UPLOAD_TYPES).includes(obj.httpMetadata?.contentType)
              ? obj.httpMetadata.contentType
              : "application/octet-stream";
            return new Response(obj.body, { headers: mediaHeaders(safeCt) });
          }
        }
        const row = await env.DB.prepare("SELECT mime_type, data FROM media_files WHERE id = ?").bind(id).first();
        if (!row) return new Response("Not found", { status: 404, headers: cors });
        const safeCt = Object.values(SAFE_UPLOAD_TYPES).includes(row.mime_type)
          ? row.mime_type
          : "application/octet-stream";
        const bytes = row.data instanceof ArrayBuffer ? row.data : new Uint8Array(row.data);
        return new Response(bytes, { headers: mediaHeaders(safeCt) });
      }

      // Newsletter signup (rate limited)
      if (request.method === "POST" && path === "/api/newsletter") {
        if (!checkRateLimit(`nl:${ip}`, 15, 15 * 60 * 1000)) {
          return json({ error: "Too many requests. Please try again later." }, 429, cors);
        }
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const email = String(body.email || "").trim().toLowerCase().slice(0, 180);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: "Please enter a valid email address." }, 400, cors);
        }
        await env.DB.prepare("INSERT OR IGNORE INTO newsletter (email, created_at) VALUES (?, ?)")
          .bind(email, new Date().toISOString())
          .run();
        return json({ ok: true, message: "Subscribed successfully!" }, 200, cors);
      }

      // Contact form (rate limited + length bounds)
      if (request.method === "POST" && path === "/api/contact") {
        if (!checkRateLimit(`msg:${ip}`, 10, 15 * 60 * 1000)) {
          return json({ error: "Too many messages sent. Please wait a few minutes." }, 429, cors);
        }
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const name = String(body.name || "").trim().slice(0, 120);
        const email = String(body?.email || "").trim().toLowerCase().slice(0, 180);
        const subject = String(body?.subject || "").trim().slice(0, 200);
        const message = String(body?.message || "").trim().slice(0, 4000);
        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
          return json({ error: "Name, valid email, and message are required." }, 400, cors);
        }
        await env.DB.prepare(
          "INSERT INTO messages (name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, 'unread', ?)"
        )
          .bind(name, email, subject, message, new Date().toISOString())
          .run();
        return json({ ok: true, message: "Message received!" }, 200, cors);
      }

      // Razorpay public config
      if (request.method === "GET" && path === "/api/payments/config") {
        const keyId = String(env.RAZORPAY_KEY_ID || "").trim();
        const configured = Boolean(keyId && env.RAZORPAY_KEY_SECRET);
        return json(
          {
            configured,
            keyId: configured ? keyId : "",
            mode: configured ? (keyId.startsWith("rzp_live_") ? "live" : "test") : "unconfigured",
          },
          200,
          cors
        );
      }

      // Create Razorpay order (rate limited + server-side price calculation)
      if (request.method === "POST" && path === "/api/payments/create-order") {
        if (!checkRateLimit(`pay:${ip}`, 15, 15 * 60 * 1000)) {
          return json({ error: "Too many checkout attempts. Please try again later." }, 429, cors);
        }
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const cleanName = String(body.name || "").trim().slice(0, 120);
        const cleanEmail = String(body?.email || "").trim().toLowerCase().slice(0, 180);
        const cleanPhone = String(body?.phone || "").trim().slice(0, 20);
        if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return json({ error: "Please enter your full name and a valid email address." }, 400, cors);
        }
        if (cleanPhone && !/^[0-9+\-()\s]{7,20}$/.test(cleanPhone)) {
          return json({ error: "Please enter a valid mobile number." }, 400, cors);
        }

        const pricing = await calculatePlanPricing(env, {
          planId: String(body?.planId || ""),
          billing: body?.billing === "monthly" ? "monthly" : "yearly",
          tierIndex: body?.tierIndex || 0,
        });
        if (!pricing) return json({ error: "Selected subscription plan was not found." }, 404, cors);

        const orderId = `ord_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
        const now = new Date().toISOString();

        if (pricing.amountPaise === 0) {
          await env.DB.prepare(
            `INSERT INTO orders (id, customer_name, customer_email, customer_phone, plan_id, plan_name, billing, tier_index, tier_label, amount_paise, currency, payment_method, status, created_at, paid_at)
             VALUES (?, ?, ?, ?, ?, ?, 'free', ?, ?, 0, 'INR', 'free', 'paid', ?, ?)`
          )
            .bind(orderId, cleanName, cleanEmail, cleanPhone, pricing.plan.id, pricing.plan.name, pricing.tierIndex, pricing.tierLabel, now, now)
            .run();
          await env.DB.prepare("INSERT OR IGNORE INTO newsletter (email, created_at) VALUES (?, ?)")
            .bind(cleanEmail, now)
            .run();
          const sub = await activateSubscriber(env, {
            email: cleanEmail,
            name: cleanName,
            planId: pricing.plan.id,
            planName: pricing.plan.name,
            billing: "free",
            durationDays: 3650,
            orderId,
          });
          const memberToken = await signJwt(
            { role: "member", email: sub.email, planId: sub.plan_id, planName: sub.plan_name, expiresAt: sub.expires_at },
            env.JWT_SECRET,
            30 * 86400
          );
          return json(
            { free: true, orderId, memberToken, subscriber: { email: sub.email, name: sub.name, planId: sub.plan_id, planName: sub.plan_name } },
            200,
            cors
          );
        }

        if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
          return json(
            { error: "Live UPI/card payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET." },
            503,
            cors
          );
        }

        const rzpAuth = btoa(`${env.RAZORPAY_KEY_ID.trim()}:${env.RAZORPAY_KEY_SECRET.trim()}`);
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: { Authorization: `Basic ${rzpAuth}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: pricing.amountPaise,
            currency: "INR",
            receipt: orderId,
            notes: { planId: pricing.plan.id, planName: pricing.plan.name, billing: pricing.billing, customerEmail: cleanEmail },
          }),
        });
        const rzpOrder = await rzpRes.json();
        if (!rzpRes.ok) {
          return json({ error: rzpOrder?.error?.description || "Could not create Razorpay order." }, 502, cors);
        }

        await env.DB.prepare(
          `INSERT INTO orders (id, razorpay_order_id, customer_name, customer_email, customer_phone, plan_id, plan_name, billing, tier_index, tier_label, amount_paise, currency, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'created', ?)`
        )
          .bind(orderId, rzpOrder.id, cleanName, cleanEmail, cleanPhone, pricing.plan.id, pricing.plan.name, pricing.billing, pricing.tierIndex, pricing.tierLabel, pricing.amountPaise, now)
          .run();

        return json(
          {
            free: false,
            orderId,
            razorpayOrderId: rzpOrder.id,
            amount: pricing.amountPaise,
            amountInr: pricing.amountInr,
            currency: "INR",
            keyId: env.RAZORPAY_KEY_ID.trim(),
            planName: pricing.plan.name,
            billing: pricing.billing,
            tierLabel: pricing.tierLabel,
          },
          200,
          cors
        );
      }

      // Verify Razorpay payment (HMAC-SHA256 + idempotent + method fetch)
      if (request.method === "POST" && path === "/api/payments/verify") {
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
        if (!env.RAZORPAY_KEY_SECRET) return json({ error: "Payment secret not configured." }, 503, cors);
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
          return json({ error: "Incomplete payment verification data." }, 400, cors);
        }
        const expectedHex = toHex(await hmacSha256(env.RAZORPAY_KEY_SECRET.trim(), `${razorpay_order_id}|${razorpay_payment_id}`));
        if (!timingSafeEqualStr(expectedHex, razorpay_signature)) {
          return json({ error: "Payment signature verification failed." }, 400, cors);
        }

        const order = await env.DB.prepare("SELECT * FROM orders WHERE razorpay_order_id = ?").bind(razorpay_order_id).first();
        if (!order) return json({ error: "Order not found." }, 404, cors);

        let method = order.payment_method || "upi";
        if (order.status !== "paid") {
          if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
            try {
              const rzpAuth = btoa(`${env.RAZORPAY_KEY_ID.trim()}:${env.RAZORPAY_KEY_SECRET.trim()}`);
              const pRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`, {
                headers: { Authorization: `Basic ${rzpAuth}` },
              });
              if (pRes.ok) {
                const pData = await pRes.json();
                // Strict server-side exact-amount & currency lock check
                if (
                  pData?.amount !== undefined &&
                  Number(pData.amount) !== Number(order.amount_paise)
                ) {
                  return json({ error: "Payment amount mismatch. Order was not activated." }, 400, cors);
                }
                if (pData?.currency && String(pData.currency).toUpperCase() !== "INR") {
                  return json({ error: "Payment currency mismatch. Expected INR." }, 400, cors);
                }
                if (pData?.order_id && pData.order_id !== razorpay_order_id) {
                  return json({ error: "Payment does not belong to this order." }, 400, cors);
                }
                if (pData?.method) method = String(pData.method);
              }
            } catch {
              // Non-fatal
            }
          }

          await env.DB.prepare(
            "UPDATE orders SET status = 'paid', razorpay_payment_id = ?, razorpay_signature = ?, payment_method = ?, paid_at = ? WHERE id = ?"
          )
            .bind(razorpay_payment_id, razorpay_signature, method, new Date().toISOString(), order.id)
            .run();
        }

        const sub = await activateSubscriber(env, {
          email: order.customer_email,
          name: order.customer_name,
          planId: order.plan_id,
          planName: order.plan_name,
          billing: order.billing,
          durationDays: order.billing === "yearly" ? 365 : 30,
          orderId: order.id,
        });
        const memberToken = await signJwt(
          { role: "member", email: sub.email, planId: sub.plan_id, planName: sub.plan_name, expiresAt: sub.expires_at },
          env.JWT_SECRET,
          30 * 86400
        );
        return json(
          {
            ok: true,
            orderId: order.id,
            paymentId: razorpay_payment_id,
            method,
            memberToken,
            subscriber: { email: sub.email, name: sub.name, planId: sub.plan_id, planName: sub.plan_name, expiresAt: sub.expires_at },
          },
          200,
          cors
        );
      }

      // Razorpay Webhook (raw body HMAC-SHA256)
      if (request.method === "POST" && path === "/api/payments/webhook") {
        if (!env.RAZORPAY_WEBHOOK_SECRET) return json({ error: "Webhook secret missing." }, 503, cors);
        const rawBytes = new Uint8Array(await request.arrayBuffer());
        const sig = request.headers.get("x-razorpay-signature") || "";
        const expectedHex = toHex(await hmacSha256(env.RAZORPAY_WEBHOOK_SECRET.trim(), rawBytes));
        if (!timingSafeEqualStr(expectedHex, sig)) {
          return json({ error: "Invalid webhook signature." }, 400, cors);
        }
        let event;
        try {
          event = JSON.parse(dec.decode(rawBytes));
        } catch {
          return json({ error: "Invalid webhook JSON." }, 400, cors);
        }
        const entity = event?.payload?.payment?.entity;
        if (event.event === "payment.captured" && entity?.order_id) {
          const order = await env.DB.prepare("SELECT * FROM orders WHERE razorpay_order_id = ?").bind(entity.order_id).first();
          if (order && order.status !== "paid") {
            // Strict exact-amount & currency check before activating via webhook
            if (
              Number(entity.amount) !== Number(order.amount_paise) ||
              String(entity.currency || "INR").toUpperCase() !== "INR"
            ) {
              console.error("[WEBHOOK] Amount/currency mismatch:", order.id, entity.amount, order.amount_paise);
              return json({ error: "Amount mismatch." }, 400, cors);
            }
            await env.DB.prepare(
              "UPDATE orders SET status = 'paid', razorpay_payment_id = ?, payment_method = ?, paid_at = ? WHERE id = ?"
            )
              .bind(entity.id, entity.method || "upi", new Date().toISOString(), order.id)
              .run();
            await activateSubscriber(env, {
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
          await env.DB.prepare("UPDATE orders SET status = 'failed' WHERE razorpay_order_id = ? AND status != 'paid'")
            .bind(entity.order_id)
            .run();
        }
        return json({ received: true }, 200, cors);
      }

      // Membership check
      if (request.method === "GET" && path === "/api/membership/me") {
        const payload = await verifyJwt(getBearer(request), env.JWT_SECRET);
        if (!payload || payload.role !== "member") return json({ active: false, member: null }, 200, cors);
        const sub = await env.DB.prepare("SELECT * FROM subscribers WHERE email = ?").bind(payload.email).first();
        if (!sub || sub.status !== "active") return json({ active: false, member: null }, 200, cors);
        if (sub.expires_at && new Date(sub.expires_at).getTime() < Date.now()) {
          return json({ active: false, member: null }, 200, cors);
        }
        return json(
          {
            active: true,
            member: { email: sub.email, name: sub.name, planId: sub.plan_id, planName: sub.plan_name, billing: sub.billing, expiresAt: sub.expires_at },
          },
          200,
          cors
        );
      }

      // Admin Login (rate limited against brute force)
      if (request.method === "POST" && path === "/api/auth/login") {
        if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
          return json({ error: "Too many sign-in attempts. Please wait 15 minutes." }, 429, cors);
        }
        if (!env.JWT_SECRET) return json({ error: "JWT_SECRET secret is not set on this Worker." }, 503, cors);
        await ensureAdminSeeded(env);
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const email = String(body.email || "").trim().toLowerCase().slice(0, 180);
        const password = String(body?.password || "");
        const adminRow = await env.DB.prepare("SELECT * FROM admins WHERE email = ?").bind(email).first();
        if (!adminRow || !(await verifyPassword(password, adminRow.password_hash))) {
          return json({ error: "Invalid email or password." }, 401, cors);
        }
        const token = await signJwt({ role: "admin", sub: String(adminRow.id), email: adminRow.email }, env.JWT_SECRET);
        return json({ token, admin: { id: adminRow.id, email: adminRow.email } }, 200, cors);
      }

      // Protected Admin Routes
      const admin = await requireAdmin(request, env);
      if (path.startsWith("/api/admin/") || path === "/api/auth/me" || path === "/api/upload" || (path === "/api/site" && request.method === "PUT")) {
        if (!admin) return json({ error: "Admin sign-in required." }, 401, cors);
      }

      if (request.method === "GET" && path === "/api/auth/me") {
        return json({ ok: true, admin: { id: admin.sub, email: admin.email } }, 200, cors);
      }

      if (request.method === "PUT" && path === "/api/site") {
        const body = await readJson(request);
        if (!body?.data || typeof body.data !== "object" || !body.data.brand) {
          return json({ error: "Invalid site payload." }, 400, cors);
        }
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO site_data (id, payload, updated_at) VALUES (1, ?, ?)
           ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
        )
          .bind(JSON.stringify(body.data), now)
          .run();
        return json({ ok: true, updatedAt: now }, 200, cors);
      }

      if (request.method === "POST" && path === "/api/admin/change-password") {
        const body = await readJson(request);
        if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
        const newPassword = String(body.newPassword || "");
        if (newPassword.length < 8) return json({ error: "New password must be at least 8 characters." }, 400, cors);
        const row = await env.DB.prepare("SELECT * FROM admins WHERE id = ?").bind(Number(admin.sub)).first();
        if (!row || !(await verifyPassword(String(body?.currentPassword || ""), row.password_hash))) {
          return json({ error: "Current password is incorrect." }, 401, cors);
        }
        const nextEmail = String(body?.newEmail || "").trim().toLowerCase().slice(0, 180) || row.email;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
          return json({ error: "Please enter a valid email address." }, 400, cors);
        }
        const nextHash = await hashPassword(newPassword);
        await env.DB.prepare("UPDATE admins SET email = ?, password_hash = ? WHERE id = ?")
          .bind(nextEmail, nextHash, row.id)
          .run();
        const token = await signJwt({ role: "admin", sub: String(row.id), email: nextEmail }, env.JWT_SECRET);
        return json({ ok: true, email: nextEmail, token }, 200, cors);
      }

      if (request.method === "POST" && path === "/api/upload") {
        const form = await request.formData();
        const file = form.get("file");
        if (!file || typeof file.arrayBuffer !== "function") {
          return json({ error: "No file uploaded." }, 400, cors);
        }
        const name = String(file.name || "upload.png").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
        const dot = name.lastIndexOf(".");
        const ext = dot >= 0 ? name.slice(dot).toLowerCase() : "";
        const safeMime = SAFE_UPLOAD_TYPES[ext];
        if (!safeMime) return json({ error: "Unsupported file type (allowed: JPG, PNG, WebP, GIF, TTF, OTF, WOFF, WOFF2)." }, 400, cors);

        const buf = await file.arrayBuffer();
        if (buf.byteLength > MAX_UPLOAD_BYTES) return json({ error: "File exceeds 5 MB limit." }, 400, cors);
        const bytes = new Uint8Array(buf);
        if (!matchesMagicBytes(bytes, ext)) {
          return json({ error: "File contents do not match the file extension." }, 400, cors);
        }

        const id = crypto.randomUUID();
        if (env.MEDIA) {
          await env.MEDIA.put(id, bytes, { httpMetadata: { contentType: safeMime } });
        } else {
          await env.DB.prepare("INSERT INTO media_files (id, filename, mime_type, data, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(id, name, safeMime, buf, new Date().toISOString())
            .run();
        }
        return json({ ok: true, id, url: `/api/media/${id}`, filename: name }, 200, cors);
      }

      if (request.method === "GET" && path === "/api/admin/overview") {
        const paidRow = await env.DB.prepare(
          "SELECT COUNT(*) AS count, COALESCE(SUM(amount_paise), 0) AS revenue FROM orders WHERE status = 'paid' AND amount_paise > 0"
        ).first();
        const subsRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM subscribers WHERE status = 'active'").first();
        const nlRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM newsletter").first();
        const msgRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM messages WHERE status = 'unread'").first();
        const orders = (await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100").all()).results || [];
        const subscribers = (await env.DB.prepare("SELECT * FROM subscribers ORDER BY started_at DESC LIMIT 200").all()).results || [];
        const newsletter = (await env.DB.prepare("SELECT * FROM newsletter ORDER BY created_at DESC LIMIT 200").all()).results || [];
        const messages = (await env.DB.prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 200").all()).results || [];
        return json(
          {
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
          },
          200,
          cors
        );
      }

      if (path.startsWith("/api/admin/messages/")) {
        const id = Number(path.slice("/api/admin/messages/".length));
        if (!Number.isInteger(id) || id <= 0) return json({ error: "Invalid message ID." }, 400, cors);
        if (request.method === "PATCH") {
          const body = await readJson(request);
          if (!body) return json({ error: "Invalid JSON body." }, 400, cors);
          await env.DB.prepare("UPDATE messages SET status = ? WHERE id = ?")
            .bind(body?.status === "read" ? "read" : "unread", id)
            .run();
          return json({ ok: true }, 200, cors);
        }
        if (request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
          return json({ ok: true }, 200, cors);
        }
      }

      return json({ error: "Not found." }, 404, cors);
    } catch (err) {
      console.error("[WORKER ERROR]", err);
      return json({ error: "Internal server error." }, 500, cors);
    }
  },
};
