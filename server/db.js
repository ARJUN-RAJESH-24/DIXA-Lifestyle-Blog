import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const DATABASE_URL = (process.env.DATABASE_URL || "").trim();
export const DB_MODE = DATABASE_URL ? "postgres" : "sqlite";

let pool = null;
let sqlite = null;

export const DATA_DIR = path.resolve(process.env.DATA_DIR || "./server/data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

if (DB_MODE === "postgres") {
  const needsSsl = !/localhost|127\.0\.0\.1/i.test(DATABASE_URL);
  pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
    max: 10,
  });
} else {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  sqlite = new DatabaseSync(path.join(DATA_DIR, "dixa.sqlite"));
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
}

export async function initDatabase() {
  if (DB_MODE === "postgres") {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS site_data (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        razorpay_order_id TEXT UNIQUE,
        razorpay_payment_id TEXT,
        razorpay_signature TEXT,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT,
        plan_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        billing TEXT NOT NULL,
        tier_index INTEGER DEFAULT 0,
        tier_label TEXT,
        amount_paise INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'INR',
        payment_method TEXT,
        status TEXT NOT NULL DEFAULT 'created',
        created_at TEXT NOT NULL,
        paid_at TEXT
      );

      CREATE TABLE IF NOT EXISTS subscribers (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        plan_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        billing TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        started_at TEXT NOT NULL,
        expires_at TEXT,
        last_order_id TEXT
      );

      CREATE TABLE IF NOT EXISTS newsletter (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'unread',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        data BYTEA NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    console.log("[DB] Connected to PostgreSQL (Neon ready).");
    return;
  }

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS site_data (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      razorpay_order_id TEXT UNIQUE,
      razorpay_payment_id TEXT,
      razorpay_signature TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      billing TEXT NOT NULL,
      tier_index INTEGER DEFAULT 0,
      tier_label TEXT,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      payment_method TEXT,
      status TEXT NOT NULL DEFAULT 'created',
      created_at TEXT NOT NULL,
      paid_at TEXT
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      plan_id TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      billing TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      started_at TEXT NOT NULL,
      expires_at TEXT,
      last_order_id TEXT
    );

    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unread',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data BLOB NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  console.log("[DB] Using local SQLite (set DATABASE_URL for Neon Postgres).");
}

// Unified query helpers (convert ? placeholders to $1,$2... automatically for Postgres)
function toPgSql(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

export async function queryAll(sql, params = []) {
  if (DB_MODE === "postgres") {
    const res = await pool.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqlite.prepare(sql).all(...params);
}

export async function queryOne(sql, params = []) {
  if (DB_MODE === "postgres") {
    const res = await pool.query(toPgSql(sql), params);
    return res.rows[0] || null;
  }
  return sqlite.prepare(sql).get(...params) || null;
}

export async function execute(sql, params = []) {
  if (DB_MODE === "postgres") {
    return await pool.query(toPgSql(sql), params);
  }
  return sqlite.prepare(sql).run(...params);
}

export async function getStoredSite() {
  const row = await queryOne("SELECT payload, updated_at FROM site_data WHERE id = 1");
  if (!row) return null;
  try {
    return { data: JSON.parse(row.payload), updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

export async function setStoredSite(siteObj) {
  const now = new Date().toISOString();
  const payload = JSON.stringify(siteObj);
  await execute(
    `INSERT INTO site_data (id, payload, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = EXCLUDED.updated_at`,
    [payload, now]
  );
  return now;
}

// Persistent media storage inside DB (survives Render Free ephemeral restarts!)
export async function saveMediaFile({ filename, mimeType, buffer }) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await execute(
    "INSERT INTO media_files (id, filename, mime_type, data, created_at) VALUES (?, ?, ?, ?, ?)",
    [id, filename, mimeType, buffer, now]
  );
  return { id, filename, mimeType, url: `/api/media/${id}` };
}

export async function getMediaFile(id) {
  const row = await queryOne("SELECT filename, mime_type, data FROM media_files WHERE id = ?", [id]);
  if (!row) return null;
  return {
    filename: row.filename,
    mimeType: row.mime_type,
    buffer: Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data),
  };
}
