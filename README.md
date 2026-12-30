# DIXA — Lifestyle, Style & Membership Platform

A multipage luxury lifestyle and editorial website built for **DIXA**, featuring a custom blush-and-plum visual identity, pink leopard print side borders, a private drag-and-drop **`/admin` Studio**, Spotlight subscriber exclusivity, and full-stack **Razorpay UPI / Cards / Netbanking** subscription billing in **INR (`₹`)**.

- **Live Preview:** https://thedixaclub.pages.dev/
- **Repository:** https://github.com/ARJUN-RAJESH-24/DIXA--Lifestyle-Blog
- **Official Contact:** `thedixaclubofficial@gmail.com`

---

## Features

### Public Website
- **Home (`/`)** — Centered editorial masthead with custom arched 3D pink `DIXA` wordmark, hero banner, centered serif `Menu` showcase, 3-column post grid with pagination, **Spotlight** carousel with subscriber exclusivity badges, Instagram gallery with lightbox, 3-card promo strip, newsletter signup, and footer.
- **All Posts (`/posts`)** — Searchable story archive with live category filter pills.
- **Category Archives (`/category/:slug`)** — Filtered listings for Lifestyle, Style, Travel, Wellness, and Gourmet (plus any custom categories added in Admin).
- **Single Post Reader (`/post/:slug`)** — Magazine-style article layout with drop caps, headings, pull quotes, aligned inline images, lists, author bio box, and related posts.
- **About Me (`/about`)** — Antique-gold calligraphic `About` + serif `Me` layout with framed portrait, story paragraphs, quote band, highlights, and themes.
- **Subscription (`/subscription`)** — 3-tier pricing & plans page with monthly/yearly toggle, INR (`₹`) pricing, Razorpay checkout modal (UPI, GPay, PhonePe, Paytm, BHIM, QR, Cards, Netbanking, Wallets), and active member status.
- **Contact (`/contact`)** — Editorial contact info and inquiry form saved directly to the database.
- **Custom Pages (`/page/:slug`)** — Unlimited custom pages built from reusable drag-and-drop sections.
- **Zero public Admin links** — No links or mentions of `/admin` appear anywhere on the public site.

### Private Admin Studio (`/admin`)
- **Server-verified Authentication** — Protected by email & password sign-in (`PBKDF2-SHA256` on Cloudflare Workers / `bcryptjs` on Express + signed `HS256` JWT sessions).
- **Drag-and-Drop Page Builder** — Reorder, hide, duplicate, delete, or add sections (`Hero`, `Menu Showcase`, `Post Grid`, `Spotlight`, `Instagram`, `Promo Strip`, `Newsletter`, `Split Image + Text`, `Banner`, `Quote`, `Rich Text`, `Gallery`) with a side-by-side **Live Preview**.
- **Visual Picture Studio** — Upload from device, drag-and-drop, paste URL, or pick from the Media Library; drag directly on the canvas to reposition focal point (`X/Y%`), zoom, rotate, align (`Left`/`Center`/`Right`/`Full`), adjust aspect ratio, corner radius, filters, alt text, and captions.
- **Posts / Stories Editor** — Create, duplicate, delete, and drag-reorder posts with a block-based rich content editor.
- **Orders & Subscribers Dashboard** — Track total revenue (`₹`), paid orders, active members, newsletter signups (with CSV export), and contact form messages.
- **Pages, Categories, Nav & Plans Manager** — Edit menus, dropdown sub-links, categories, custom pages, About Me, Contact, and all subscription plan prices/features.
- **Fonts, Colors, Textures & Borders** — Load curated or custom Google Fonts, upload `.ttf/.otf/.woff/.woff2` font files, customize the full color palette, background texture, and left/right leopard side borders with adjustable width.
- **Brand & Account** — Change logo mode (`DIXA Arched 3D` / `Classic Wordmark` / `Custom Image`), bio, social links, admin email/password, Undo/Redo, and Export/Import `.json` backups.

---

## Subscription Tiers (INR)

| Plan | Monthly Price | Included |
| --- | --- | --- |
| **Dixa Newsletters** | **₹25 /mo** | Newsletters subscription |
| **The Dixa club** *(Most popular)* | **₹370 /mo** | Community membership, newsletters subscription, Spotlight exclusivity, online mail club membership |
| **Diamond Dixa club** *(Premium)* | **₹750 /mo** | Premium community membership, newsletters subscription, Spotlight exclusivity, premium mail club membership |

> Only **The Dixa club** and **Diamond Dixa club** unlock exclusive **Spotlight** posts automatically after verified payment.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router 6, Tailwind CSS 3, Lucide Icons
- **Production Hosting (100% Free, 24/7, Commercial Use Allowed):**
  - **Cloudflare Pages** — Frontend + Admin Studio (`dist/`)
  - **Cloudflare Pages Functions / Workers** — Zero-cold-start API backend (`worker/index.js`, `functions/`)
  - **Cloudflare D1** — Serverless SQLite database (`worker/schema.sql`)
  - **Media Uploads** — Stored permanently in **D1** (no card required) or optional **Cloudflare R2**
- **Alternative Backend:** Express 5 + **Neon Postgres** (or local SQLite via `node:sqlite`) — ready in `server/` with `render.yaml` and `Dockerfile`
- **Payments:** **Razorpay** (UPI, GPay, PhonePe, Paytm, QR, Cards, Netbanking, Wallets) with server-side INR price calculation, `HMAC-SHA256` signature verification, and raw-body webhook support

---

## Project Structure

```text
├── functions/              # Cloudflare Pages Functions bridge (/api/* & /health)
│   ├── api/[[path]].js
│   └── health.js
├── public/                 # Static assets & SPA _redirects rule
│   └── assets/             # Hero banner, About portrait, borders & textures
├── server/                 # Alternative Express + Postgres/SQLite backend
│   ├── auth.js
│   ├── db.js
│   └── index.js
├── src/
│   ├── components/         # Layout, SectionRenderer, ImageEditorModal, Admin tabs
│   ├── context/            # SiteContext (API sync, cross-tab sync, auth, undo/redo)
│   ├── data/               # Default DIXA seed content & subscription plans
│   ├── lib/                # API client, Google Fonts loader, IndexedDB storage, helpers
│   └── pages/              # Home, Posts, Category, Post, About, Contact, Subscription, Admin
├── worker/                 # Cloudflare Workers + D1 + optional R2 backend
│   ├── index.js
│   ├── schema.sql
│   └── wrangler.toml
├── DEPLOYMENT.md           # Full deployment & Razorpay setup guide
├── render.yaml             # Render Free Blueprint (alternative backend)
├── wrangler.toml           # Cloudflare Pages + D1 binding config
└── .env.example            # Environment variable reference
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template (optional for local dev)
cp .env.example .env

# 3. Run the Express API backend (uses local SQLite automatically)
npm run server

# 4. In a second terminal, run the Vite frontend (proxies /api to :4000)
npm run dev
```

Or build and serve everything from one port:

```bash
npm run build
npm start
```

- Website: `http://localhost:5173/` (dev) or `http://localhost:4000/` (production build)
- Admin Studio: `/admin`

---

## Deployment & Payment Setup

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for full step-by-step instructions covering:
1. Deploying on **Cloudflare Pages + D1** (currently live) or **Render + Neon Postgres**
2. Setting encrypted secrets (`JWT_SECRET`, `ADMIN_PASSWORD`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
3. Connecting a custom domain (free SSL)
4. Activating live Razorpay UPI / Cards & configuring the `/api/payments/webhook` endpoint

### Redeploying Updates to Cloudflare Pages

```bash
npm run build
npx wrangler pages deploy dist --project-name=thedixaclub --branch=main
```

> **Note:** After changing any secret with `wrangler pages secret put`, run a deploy so the updated secret takes effect.

---

## License & Ownership

Built for **DIXA** (`thedixaclubofficial@gmail.com`). All brand assets and content belong to the site owner.
