# DIXA — Free 24/7 Commercial Hosting Guide

You now have **TWO ready-to-deploy production backends** sharing the exact same API and frontend:

- **Option 1 (Recommended — Native 24/7, Zero Sleep, Zero UptimeRobot):** **100% Cloudflare Free**
  - Frontend + Admin Studio: **Cloudflare Pages** (Free, always on, commercial use allowed)
  - Backend API + Razorpay UPI/Cards: **Cloudflare Workers** (`worker/index.js` — Free, 100k req/day, zero cold starts, always on, commercial use allowed)
  - Database: **Cloudflare D1** (`worker/schema.sql` — Free, 5 GB storage, always on)
  - Uploaded Images/Fonts: stored automatically in **D1** (no credit card needed!), or switch on **R2** (10 GB free) anytime!
- **Option 2 (Alternative — Classic Node Server):** **Cloudflare Pages + Render Free + UptimeRobot + Neon Postgres** (`server/index.js` + `render.yaml`)

---

## Option 1 — Deploy 100% on Cloudflare Free (Recommended)

### Step 1: Create D1 Database & Apply Schema
```bash
npx wrangler login
npx wrangler d1 create dixa-db
```
Copy the printed `database_id` into **`worker/wrangler.toml`**, then run:
```bash
npx wrangler d1 execute dixa-db --remote --file=worker/schema.sql
```

*(Optional — only if you want 10 GB R2 object storage for lots of large images:)*
```bash
npx wrangler r2 bucket create dixa-media
```
Then uncomment the `[[r2_buckets]]` block in `worker/wrangler.toml`.

### Step 2: Set Encrypted Worker Secrets
```bash
cd worker
npx wrangler secret put JWT_SECRET              # random 32+ char string
npx wrangler secret put ADMIN_PASSWORD          # owner's initial login password
npx wrangler secret put RAZORPAY_KEY_ID         # rzp_test_... first, then rzp_live_...
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
```

### Step 3: Deploy the Worker API
```bash
npx wrangler deploy
```
Copy your live Worker URL, e.g. **`https://dixa-api.<your-subdomain>.workers.dev`**.
Verify `https://dixa-api.<your-subdomain>.workers.dev/health` returns `{"ok":true,"runtime":"cloudflare-workers","db":"d1",...}`.

### Step 4: Deploy Frontend + `/admin` to Cloudflare Pages
1. Push this project to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**:
   - Framework preset: **`Vite`**
   - Build command: **`npm run build`**
   - Output directory: **`dist`**
   - Environment variable: **`VITE_API_URL`** = `https://dixa-api.<your-subdomain>.workers.dev` *(no trailing slash!)*
3. Deploy! (`public/_redirects` handles `/admin`, `/posts`, `/about`, `/contact`, `/subscription` refreshes.)
4. Update `CORS_ORIGIN` in `worker/wrangler.toml` to your Cloudflare Pages URL (and custom domain, comma-separated), then run `npx wrangler deploy` once more.

### Step 5: Connect Razorpay Webhook (UPI / GPay / PhonePe / Paytm / Cards / Netbanking)
1. Have the **owner** create her Razorpay account at [dashboard.razorpay.com](https://dashboard.razorpay.com/) and complete KYC with her bank account (money settles directly into her bank).
2. Add a Webhook in Razorpay Dashboard:
   - **URL:** `https://dixa-api.<your-subdomain>.workers.dev/api/payments/webhook`
   - **Events:** `payment.captured`, `payment.failed`
   - **Secret:** same string as `RAZORPAY_WEBHOOK_SECRET`.
3. Once KYC is approved, swap `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` to **Live Mode** keys using `npx wrangler secret put`.

---

## Option 2 — Deploy Cloudflare Pages + Render Free + UptimeRobot + Neon Postgres

1. **Neon Postgres:** Create free project at [neon.tech](https://neon.tech/) and copy `DATABASE_URL`.
2. **Render Free:** Connect repo using **`render.yaml`** (`plan: free`, `healthCheckPath: /health`). Set `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
3. **UptimeRobot:** Free monitor pinging `https://<your-render-url>/health` every **10 minutes** (keeps Render awake 24/7 inside 750 free hours/month).
4. **Cloudflare Pages:** Deploy frontend with `VITE_API_URL=https://<your-render-url>`.
5. **Razorpay Webhook:** Point to `https://<your-render-url>/api/payments/webhook`.

---

## Owner Handover
- **Live Website:** `https://YOUR-DOMAIN.com/` *(zero admin links anywhere!)*
- **Private Admin Studio:** `https://YOUR-DOMAIN.com/admin`
- Owner can change her email/password anytime inside **Admin → Brand & Account**.
