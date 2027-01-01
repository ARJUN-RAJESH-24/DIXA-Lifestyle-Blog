# DIXA — Lifestyle, Style & Membership Platform

A multipage luxury lifestyle and editorial platform built for **DIXA**, featuring a custom blush-and-plum identity, pink leopard print side borders, a private drag-and-drop **`/admin` Studio**, Spotlight subscriber exclusivity, **Razorpay exact-amount UPI / QR / Cards / Netbanking / Wallets** billing in **INR (`₹`)**, full security hardening, and responsive layouts tuned from small smartphones to ultrawide monitors.

- **Live Preview:** https://thedixaclub.pages.dev/
- **Repository:** https://github.com/ARJUN-RAJESH-24/DIXA-Lifestyle-Blog
- **Official Contact:** `thedixaclubofficial@gmail.com`

---

## Complete Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend Framework** | React 18, Vite 6 | Fast SPA with HMR and optimized production bundles |
| **Routing** | React Router 7 | Client-side multipage navigation (`/`, `/posts`, `/category/:slug`, `/post/:slug`, `/about`, `/contact`, `/subscription`, `/page/:slug`, `/admin`) |
| **Styling & Design** | Tailwind CSS 3, PostCSS, CSS Custom Properties | Responsive editorial layout, dynamic live theme tokens, side borders & background textures |
| **Typography & Icons** | Google Fonts (`Bodoni Moda`, `Cormorant Garamond`, `Great Vibes`, `Montserrat`, `Suranna`, `Michroma`) + Custom `.ttf/.otf/.woff/.woff2` uploads, Lucide React | Dynamic font loading and crisp UI iconography |
| **Animations & Motion** | Pure CSS Keyframes (`transform`/`opacity`), `IntersectionObserver` (`ScrollReveal.jsx`), `prefers-reduced-motion` | Zero-dependency page transitions, scroll reveals, Ken Burns hero settle, hover sheen, sliding nav underline & modal/drawer animations |
| **Branding & Media** | Custom inline SVG wordmark (`DixaWordmark.jsx`), custom SVG favicon (`public/favicon.svg`), Web Canvas compression | Razor-sharp arched 3D pink `DIXA` logo, browser tab icon, `theme-color`, and image optimization |
| **Edge Backend (Active Production)** | Cloudflare Pages Functions / Workers (`worker/index.js`, `functions/`) | Zero-cold-start 24/7 serverless API on the same origin as the frontend |
| **Primary Database (Active Production)** | Cloudflare D1 (`worker/schema.sql`) | Serverless SQLite storing CMS site content, admin users, orders, active members, newsletter signups, contact messages & uploaded media |
| **Optional Object Storage** | Cloudflare R2 (`env.MEDIA` binding) | Optional 10 GB free object storage; automatically falls back to D1 BLOB storage (no card required) |
| **Alternative Backend** | Express 5, Node.js 22+ (`node:sqlite`), `pg` (Neon Postgres), `multer`, `cors`, `dotenv`, `render.yaml`, `Dockerfile` | Classic Node server option for local dev, Render, Railway, Docker, or VPS |
| **Authentication & Crypto** | Web Crypto API (`PBKDF2-SHA256`, `HS256` JWT, `HMAC-SHA256`) on Workers; `bcryptjs` + `jsonwebtoken` + `node:crypto` on Express | Server-verified admin sessions, paid member access tokens, and constant-time payment signature verification |
| **Payments** | Razorpay Orders API, Checkout SDK & Webhooks | Exact-amount dynamic **UPI QR**, UPI Intent (GPay/PhonePe/Paytm/BHIM), UPI Collect, Credit/Debit Cards, Netbanking & Wallets in **INR (`₹`)** |
| **Client Storage & Sync** | IndexedDB + `BroadcastChannel` API | Offline draft fallback, Undo/Redo history, and real-time cross-tab sync between `/admin` and public pages |
| **Hosting & Security Config** | Cloudflare Pages, `public/_redirects`, `public/_headers`, Wrangler 4 | Always-on free commercial hosting, free automatic SSL, SPA fallback, and HTTP security headers |

---

## Features

### Public Website
- **Home (`/`)** — Centered masthead with arched 3D pink `DIXA` wordmark, fluid hero banner, centered serif `Menu` showcase, 3-column post grid with pagination, **Spotlight** carousel with subscriber exclusivity badges & pink-glitter CTA, Instagram gallery with lightbox, 3-card promo strip, and a clean single **Subscribe** box inside the footer.
- **All Posts (`/posts`)** — Searchable story archive with live category filter pills.
- **Category Archives (`/category/:slug`)** — Filtered listings for Lifestyle, Style, Travel, Wellness, and Gourmet (plus custom categories).
- **Single Post Reader (`/post/:slug`)** — Editorial article layout with drop caps, headings, pull quotes, aligned inline images, lists, author bio box, and related posts.
- **About Me (`/about`)** — Antique-gold calligraphic `About` + serif `Me` layout with framed portrait, story paragraphs, quote band, highlights, and themes.
- **Subscription (`/subscription`)** — 3-tier pricing page with Monthly/Yearly toggle, INR (`₹`) pricing, Razorpay checkout modal (exact-amount UPI QR shown first + Cards, Netbanking & Wallets), email prefill from the footer Subscribe box, and live active-member status.
- **Contact (`/contact`)** — Editorial contact info and inquiry form persisted directly to the database.
- **Custom Pages (`/page/:slug`)** — Unlimited custom pages composed with drag-and-drop sections.
- **Zero public Admin links** — No links or mentions of `/admin` appear anywhere on the public website.

### Private Admin Studio (`/admin`)
- **Server-verified Login** — Email & password authentication (`thedixaclubofficial@gmail.com`).
- **Drag-and-Drop Page Builder** — Reorder, toggle, duplicate, delete, or add sections (`Hero`, `Menu Showcase`, `Post Grid`, `Spotlight`, `Instagram`, `Promo Strip`, `Newsletter`, `Split`, `Banner`, `Quote`, `Rich Text`, `Gallery`) with side-by-side **Live Preview**.
- **Visual Picture Studio** — Upload from device, drag-and-drop, paste URL, or pick from the Media Library; drag directly on the canvas to set focal point (`X/Y%`), zoom, rotate, align (`Left`/`Center`/`Right`/`Full`), adjust aspect ratio, corner radius, filters, alt text, and captions.
- **Posts / Stories Editor** — Add, duplicate, delete, and drag-reorder stories with a block-based rich content editor.
- **Orders & Subscribers Dashboard** — Live revenue (`₹`), paid orders, active members, newsletter signups (CSV export), and contact messages inbox.
- **Pages, Categories, Nav & Plans Manager** — Edit menus, dropdowns, categories, custom pages, About Me, Contact, and all subscription plan prices/features.
- **Fonts, Colors, Textures & Borders** — Load curated or custom Google Fonts, upload `.ttf/.otf/.woff/.woff2` fonts, customize palette colors, background textures, and left/right leopard side borders with adjustable width.
- **Brand & Account** — Switch logo mode (`DIXA Arched 3D` / `Wordmark` / `Custom Image`), edit bio & social links, update admin email/password, Undo/Redo, and Export/Import `.json` backups.

---

## Subscription Tiers (INR)

| Plan | Monthly Price | Included |
| --- | --- | --- |
| **Dixa Newsletters** | **₹25 /mo** | Newsletters subscription |
| **The Dixa club** *(Most popular)* | **₹370 /mo** | Community membership, newsletters subscription, Spotlight exclusivity, online mail club membership |
| **Diamond Dixa club** *(Premium)* | **₹750 /mo** | Premium community membership, newsletters subscription, Spotlight exclusivity, premium mail club membership |

- Only **The Dixa club** and **Diamond Dixa club** unlock exclusive **Spotlight** posts automatically after verified payment.
- **Exact-amount payment lock:** Razorpay Orders calculate prices server-side in paise (`2500`, `37000`, `75000`). The auto-generated **UPI QR code** and all other methods lock the exact amount — users never type an amount manually, and both `/api/payments/verify` and `/api/payments/webhook` verify `amount`, `currency === "INR"`, and `order_id`.

---

## Responsive, Motion & Content-Resilient Design
- **Editorial Animations & Transitions** — Smooth route page-enter fade/rise, `IntersectionObserver` scroll reveals (`ScrollReveal.jsx`), slow Ken Burns zoom settle on the hero banner, staggered hero/subscription card entrances, sliding pink nav underline, animated dropdowns & mobile drawer, glitter-banner sheen sweep on hover, card lift + arrow nudge, Spotlight carousel fade, and modal/lightbox scale-ins — all GPU-accelerated with zero extra libraries and full `prefers-reduced-motion` accessibility.
- **Smartphones (`320px–767px`)** — Slimmer `10px–16px` pink leopard borders, `viewport-fit=cover` safe-area padding for notched devices, touch-friendly tap targets, fluid typography, and scrollable modals.
- **Tablets (`768px–1024px`)** — Balanced `28px` side borders, roomy 2-column Subscription & Spotlight grids, and single-row navigation.
- **Desktops & Ultrawide (`1680px–3440px+`)** — `.editorial-wrapper` scales smoothly up to `1280px–1480px` with proportional `72px–150px` pink leopard side framing.
- **Client-edit safe** — Auto-expanding `min-height` hero/banners/promo cards, global `overflow-wrap: break-word` & `min-width: 0` grid guards, `max-width: 100%` image clamps, and `overflow-x: clip` prevent layout breaks even with long headlines, emails, URLs, or mixed image ratios.

---

## Security Highlights
- **Upload Protection:** `.svg` uploads blocked to prevent Stored XSS; magic-byte validation verifies actual file headers (JPG/PNG/WebP/GIF/TTF/OTF/WOFF/WOFF2); `/api/media/:id` served with `Content-Security-Policy: default-src 'none'; sandbox` and `X-Content-Type-Options: nosniff`.
- **Injection & URL Safety:** Font/color CSS allowlist sanitization (`googleFonts.js`), `safeHref()` / `safeImageSrc()` blocking `javascript:` / `vbscript:` / unsafe `data:` URLs, and `rel="noopener noreferrer"` on external links.
- **Auth & API Hardening:** `HS256`-pinned JWT verification, `PBKDF2-SHA256` (100k iterations) / `bcryptjs` password hashing, strict CORS allowlist (no credentialed wildcard reflection), sliding-window rate limiting (`429` on brute-force/spam bursts), and strict input length/phone validation.
- **HTTP Headers (`public/_headers`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS`.
- **Dependencies:** `npm audit --omit=dev` verified at **0 vulnerabilities**.

---

## Project Structure

```text
├── functions/              # Cloudflare Pages Functions bridge (/api/* & /health)
│   ├── api/[[path]].js
│   └── health.js
├── public/                 # Static assets, favicon, headers & SPA redirect rule
│   ├── _headers
│   ├── _redirects
│   ├── favicon.svg
│   └── assets/             # Hero banner, About portrait, borders & textures
├── server/                 # Alternative Express 5 + Postgres/SQLite backend
│   ├── auth.js
│   ├── db.js
│   └── index.js
├── src/
│   ├── components/         # Layout, DixaWordmark, ScrollReveal, SectionRenderer, ImageEditorModal, Admin tabs
│   ├── context/            # SiteContext (API sync, cross-tab sync, auth, undo/redo)
│   ├── data/               # Default DIXA content & INR subscription plans
│   ├── lib/                # API client, Google Fonts sanitizer/loader, IndexedDB, helpers
│   └── pages/              # Home, Posts, Category, Post, About, Contact, Subscription, Admin
├── worker/                 # Cloudflare Workers + D1 + optional R2 backend
│   ├── index.js
│   ├── schema.sql
│   └── wrangler.toml
├── DEPLOYMENT.md           # Full deployment, custom domain & Razorpay guide
├── Dockerfile              # Optional Docker image (Express backend)
├── render.yaml             # Optional Render Free Blueprint
├── wrangler.toml           # Cloudflare Pages + D1 binding config
└── .env.example            # Environment variable reference
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Optional: copy environment template
cp .env.example .env

# 3. Start Express API backend (uses local SQLite automatically)
npm run server

# 4. In a second terminal, start Vite dev server (proxies /api to :4000)
npm run dev
```

Or build and serve both from one port:

```bash
npm run build
npm start
```

---

## Deployment & Redeploy

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for full setup instructions covering Cloudflare Pages + D1, Render + Neon Postgres, custom GoDaddy/Cloudflare domains, and Razorpay UPI/KYC webhooks.

```bash
# Redeploy updates to Cloudflare Pages
npm run build
npx wrangler pages deploy dist --project-name=thedixaclub --branch=main
```

> **Note:** After changing secrets via `wrangler pages secret put`, run a deploy so the updated secrets take effect.

---

## License & Ownership

Built for **DIXA** (`thedixaclubofficial@gmail.com`). All brand assets and content belong to the site owner.
