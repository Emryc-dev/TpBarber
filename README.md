# TP Barber — Perfect Beauty House

Full-stack barbershop booking, grooming e-commerce store, loyalty points program, and private administration console built for **TP Barber (Perfect Beauty House)**, located at **Hôtel Denver Plaza, Bonamoussadi — Douala, Cameroon**.

---

## Features

- **Barber Booking & Live Availability** — Multi-service booking with real-time slot availability, daily capacity limits, and barber-managed blocked dates/hours.
- **Grooming E-Commerce Store** — Product catalog with live promotions/flash deals, 2-step cart & delivery checkout, 3D add-to-cart feedback, and a 3D horizontal-to-vertical thermal receipt printer with **PNG** and **PDF** download.
- **Loyalty Points System** — Clients automatically earn points on validated appointments and store orders (`10 PTS = 100 FCFA` store credit) and can redeem them at checkout.
- **SasPay Payments & Admin Payouts** — Backend-verified hosted checkout (MTN Mobile Money, Orange Money, Cards, etc.), HMAC-SHA256 webhook verification, and direct Mobile Money payout withdrawals from the admin dashboard.
- **Authentication & Security** — Client authentication via Supabase Auth (Google OAuth + Email/Password with email confirmation). Private, login-only Admin Portal backed by Supabase Auth, PostgreSQL `Admin` allowlist, `HttpOnly` `SameSite=Strict` sessions, rate limiting, `helmet`, CSRF `Origin` checks, and Supabase Row Level Security (RLS).
- **Full Bilingual Support (FR / EN)** — Consistent French and English localization across the storefront, store, forms, client profile, receipts, and admin dashboard.

---

## Architecture

```text
tp-barber/
├── apps/                  # Frontend (React 19, Vite 8, Tailwind CSS v4, shadcn/ui)
│   ├── src/
│   │   ├── components/    # Storefront, Store, Cart, Booking, Auth, Profile, 3D Receipt
│   │   ├── admin/         # Private Admin Dashboard (KPIs, Charts, Orders, Schedule, Payouts)
│   │   ├── context/       # StoreContext & LanguageContext
│   │   ├── i18n/          # FR / EN localization dictionaries
│   │   └── utils/         # Business logic & PNG/PDF receipt generators
│   └── .env.example
├── server/                # Standalone Backend API (Express.js, TypeScript, Prisma 6)
│   ├── config/            # Environment validation (Supabase & SasPay Sandbox/Live)
│   ├── middleware/        # Auth, Admin session, Origin CSRF, rate limiting
│   ├── routes/            # Catalog, Appointments, Orders, Webhooks, Auth, Admin & Payouts
│   ├── services/          # SasPay client, Order fulfillment, Schedule, Audit logs
│   ├── prisma/            # schema.prisma, seed.ts, supabase-rls.sql
│   ├── scripts/           # SasPay connectivity check & ngrok tunnel helper
│   └── .env.example
└── package.json           # npm workspaces root scripts
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Framer Motion / Motion, Recharts, Lenis |
| **Backend** | Node.js, Express.js, TypeScript, Zod, Helmet, `express-rate-limit` |
| **Database & Auth** | PostgreSQL (Supabase Cloud), Prisma 6, Supabase Auth (Publishable & Secret API keys), Row Level Security |
| **Payments & Payouts** | SasPay API v1 (Sandbox & Live), HMAC-SHA256 Webhooks, Idempotency Keys |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`
- A **Supabase** project (PostgreSQL + Auth)
- A **SasPay** account (Sandbox `sk_test_...` for development, `sk_live_...` for production)

### 1. Install dependencies

```bash
npm install --legacy-peer-deps
```

### 2. Configure environment variables

Copy the example templates and fill in your credentials (never commit `.env` files):

```bash
cp apps/.env.example apps/.env
cp server/.env.example server/.env
```

Key variables:
- **`apps/.env`**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`), `VITE_API_PROXY_TARGET`, and optionally `VITE_ADMIN_PORTAL_PATH` & `VITE_AUTH_REDIRECT_URL`.
- **`server/.env`**: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (`sb_secret_...`), `ADMIN_SESSION_SECRET`, `ADMIN_EMAIL`, `SASPAY_API_KEY`, `SASPAY_WEBHOOK_SECRET`.

### 3. Set up the database

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

Enable Row Level Security by running `server/prisma/supabase-rls.sql` in the **Supabase SQL Editor**.

### 4. Verify SasPay connection (optional)

```bash
npm run saspay:check
```

### 5. Run locally

Start the backend API (`http://localhost:4000`) and frontend (`http://localhost:5173`) in two terminals:

```bash
# Terminal 1 — Backend API
npm run dev:server

# Terminal 2 — Frontend App
npm run dev:apps
```

For webhook & email-confirmation testing via ngrok:

```bash
npm run tunnel:app
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev:server` | Run Express backend in watch mode (`:4000`) |
| `npm run dev:apps` | Run Vite frontend dev server (`:5173`) |
| `npm run build:apps` | Production build of the frontend (`apps/dist`) |
| `npm run lint` | Type-check both `apps` and `server` (`tsc --noEmit`) |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:push` | Push Prisma schema to PostgreSQL |
| `npm run db:seed` | Seed services, products, reviews, and studio settings |
| `npm run saspay:check` | Verify SasPay API connectivity and credentials |
| `npm run tunnel:app` | Expose frontend + `/api` proxy via ngrok |

---

## License

Private project — TP Barber (Perfect Beauty House), Douala, Cameroon.
