/**
 * DIXA Native 24/7 Edge Backend for Cloudflare Workers + D1 + optional R2
 * - Zero cold starts, always on, free commercial use
 * - Uses Web Crypto API (PBKDF2-SHA256 passwords, HS256 JWTs, HMAC-SHA256 Razorpay verification)
 * - Uses R2 bucket (env.MEDIA) for uploads when bound, otherwise stores media cleanly in D1 (media_files)
 */

const enc = new TextEncoder();
const dec = new TextDecoder();
const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ttf", ".otf", ".woff", ".woff2"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB (safe for D1/R2 free tiers)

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

// ---------- Web Crypto HMAC & JWT ----------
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

// ---------- Web Crypto PBKDF2-SHA256 Password Hashing (<1ms CPU) ----------
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, keyMat, 256);
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(bits)}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false;
  const [, iterStr, saltHex, hashHex] = stored.split("$");
  const iterations = Number(iterStr) || 100000;
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((x) => parseInt(x, 16)));
  const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, keyMat, 256);
  return timingSafeEqualStr(toHex(bits), hashHex);
}

// ---------- CORS & JSON Response ----------
function buildCorsHeaders(request, env) {
  const reqOrigin = request.headers.get("Origin") || "";
  const allowed = String(env.CORS_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  let allowOrigin = "*";
  if (allowed.length) {
    allowOrigin = allowed.includes(reqOrigin) ? reqOrigin : allowed[0];
  } else if (reqOrigin) {
    allowOrigin = reqOrigin;
  }
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

function json(data, status = 200, cors = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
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
  if (!password) return; // require ADMIN_PASSWORD secret to be configured before first sign-in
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

      // Media fetch (R2 first, fallback to D1)
      if (request.method === "GET" && path.startsWith("/api/media/")) {
        const id = path.slice("/api/media/".length);
        if (!id) return new Response("Not found", { status: 404, headers: cors });

        if (env.MEDIA) {
          const obj = await env.MEDIA.get(id);
          if (obj) {
            return new Response(obj.body, {
              headers: {
                "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
                "Cache-Control": "public, max-age=31536000, immutable",
                ...cors,
              },
            });
          }
        }
        const row = await env.DB.prepare("SELECT mime_type, data FROM media_files WHERE id = ?").bind(id).first();
        if (!row) return new Response("Not found", { status: 404, headers: cors });
        const bytes = row.data instanceof ArrayBuffer ? row.data : new Uint8Array(row.data);
        return new Response(bytes, {
          headers: {
            "Content-Type": row.mime_type || "application/octet-stream",
            "Cache-Control": "public, max-age=31536000, immutable",
            ...cors,
          },
        });
      }

      // Newsletter signup
      if (request.method === "POST" && path === "/api/newsletter") {
        const body = await request.json();
        const email = String(body?.email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: "Please enter a valid email address." }, 400, cors);
        }
        await env.DB.prepare("INSERT OR IGNORE INTO newsletter (email, created_at) VALUES (?, ?)")
          .bind(email, new Date().toISOString())
          .run();
        return json({ ok: true, message: "Subscribed successfully!" }, 200, cors);
      }

      // Contact form
      if (request.method === "POST" && path === "/api/contact") {
        const body = await request.json();
        const name = String(body?.name || "").trim();
        const email = String(body?.email || "").trim().toLowerCase();
        const subject = String(body?.subject || "").trim();
        const message = String(body?.message || "").trim();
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

      // Create Razorpay order (UPI / GPay / PhonePe / Paytm / QR / Cards / Netbanking)
      if (request.method === "POST" && path === "/api/payments/create-order") {
        const body = await request.json();
        const cleanName = String(body?.name || "").trim();
        const cleanEmail = String(body?.email || "").trim().toLowerCase();
        const cleanPhone = String(body?.phone || "").trim();
        if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return json({ error: "Please enter your full name and a valid email address." }, 400, cors);
        }
        const pricing = await calculatePlanPricing(env, {
          planId: body?.planId,
          billing: body?.billing || "yearly",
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
            {
              free: true,
              orderId,
              memberToken,
              subscriber: { email: sub.email, name: sub.name, planId: sub.plan_id, planName: sub.plan_name },
            },
            200,
            cors
          );
        }

        if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
          return json(
            { error: "Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET as Wrangler secrets to enable live UPI/card checkout." },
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
          .bind(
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
            now
          )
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

      // Verify Razorpay payment (HMAC-SHA256)
      if (request.method === "POST" && path === "/api/payments/verify") {
        const body = await request.json();
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};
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

        await env.DB.prepare(
          "UPDATE orders SET status = 'paid', razorpay_payment_id = ?, razorpay_signature = ?, payment_method = 'upi', paid_at = ? WHERE id = ?"
        )
          .bind(razorpay_payment_id, razorpay_signature, new Date().toISOString(), order.id)
          .run();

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
            method: "upi",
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
        const event = JSON.parse(dec.decode(rawBytes));
        const entity = event?.payload?.payment?.entity;
        if (event.event === "payment.captured" && entity?.order_id) {
          const order = await env.DB.prepare("SELECT * FROM orders WHERE razorpay_order_id = ?").bind(entity.order_id).first();
          if (order && order.status !== "paid") {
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

      // Admin Login
      if (request.method === "POST" && path === "/api/auth/login") {
        if (!env.JWT_SECRET) return json({ error: "JWT_SECRET secret is not set on this Worker." }, 503, cors);
        await ensureAdminSeeded(env);
        const body = await request.json();
        const email = String(body?.email || "").trim().toLowerCase();
        const password = String(body?.password || "");
        const admin = await env.DB.prepare("SELECT * FROM admins WHERE email = ?").bind(email).first();
        if (!admin || !(await verifyPassword(password, admin.password_hash))) {
          return json({ error: "Invalid email or password." }, 401, cors);
        }
        const token = await signJwt({ role: "admin", sub: String(admin.id), email: admin.email }, env.JWT_SECRET);
        return json({ token, admin: { id: admin.id, email: admin.email } }, 200, cors);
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
        const body = await request.json();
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
        const body = await request.json();
        const newPassword = String(body?.newPassword || "");
        if (newPassword.length < 8) return json({ error: "New password must be at least 8 characters." }, 400, cors);
        const row = await env.DB.prepare("SELECT * FROM admins WHERE id = ?").bind(Number(admin.sub)).first();
        if (!row || !(await verifyPassword(String(body?.currentPassword || ""), row.password_hash))) {
          return json({ error: "Current password is incorrect." }, 401, cors);
        }
        const nextEmail = String(body?.newEmail || "").trim().toLowerCase() || row.email;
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
        const name = file.name || "upload.png";
        const dot = name.lastIndexOf(".");
        const ext = dot >= 0 ? name.slice(dot).toLowerCase() : "";
        if (!ALLOWED_EXT.has(ext)) return json({ error: "Unsupported file type." }, 400, cors);
        const bytes = await file.arrayBuffer();
        if (bytes.byteLength > MAX_UPLOAD_BYTES) return json({ error: "File exceeds 5 MB limit." }, 400, cors);

        const id = crypto.randomUUID();
        const mime = file.type || "application/octet-stream";
        if (env.MEDIA) {
          await env.MEDIA.put(id, bytes, { httpMetadata: { contentType: mime } });
        } else {
          await env.DB.prepare("INSERT INTO media_files (id, filename, mime_type, data, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(id, name, mime, bytes, new Date().toISOString())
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
        if (request.method === "PATCH") {
          const body = await request.json();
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
      return json({ error: err?.message || "Internal server error." }, 500, cors);
    }
  },
};
