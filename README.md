# LookLab — 3D Virtual Fitting Room, Lookbook, Admin Panel & Telegram Order Bot

LookLab is a full-stack luxury minimalist **3D Virtual Fitting Room & Lookbook** built in **pure JavaScript (no TypeScript)** with **Next.js**, **React Three Fiber (Three.js)**, **Express.js**, **Supabase** (PostgreSQL + Storage), and a **Telegraf** Telegram order confirmation bot (`@loklab_bot`).

---

## Project Structure

```
LookLab/
├── frontend/          # Next.js 14 (JS), Tailwind CSS, Three.js / R3F, Framer Motion
├── backend/           # Express.js, Supabase JS, JWT Admin Auth, Multer Storage upload
├── bot/               # Telegraf Telegram bot (@loklab_bot) connected to Supabase
└── supabase/
    ├── schema.sql     # PostgreSQL tables (products, checkout_codes, orders) + Storage bucket
    └── seed.sql       # Optional SQL seed for starter items
```

---

## 1. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and run `supabase/schema.sql`.
3. Copy your **Project URL** and **Service Role Key** from **Project Settings -> API**.

---

## 2. Environment Configuration

Copy the `.env.example` files and fill in your keys:

- **Backend (`backend/.env`):**
  ```env
  PORT=5000
  FRONTEND_URL=http://localhost:3000
  SUPABASE_URL=https://your-project-id.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
  JWT_SECRET=your-secret-key
  ADMIN_USERNAME=admin
  ADMIN_PASSWORD=looklab-admin-2026
  ```

- **Bot (`bot/.env`):**
  ```env
  BOT_TOKEN=your_telegram_bot_token
  ADMIN_CHAT_ID=2067464475
  ADMIN_USERNAME=A_Husanboyev
  SUPABASE_URL=https://your-project-id.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
  ```

- **Frontend (`frontend/.env.local`):**
  ```env
  NEXT_PUBLIC_API_URL=http://localhost:5000
  NEXT_PUBLIC_BOT_URL=https://t.me/loklab_bot
  ```

---

## 3. Install Dependencies & Seed Starter Items

```bash
# 1. Backend
cd backend
npm install
npm run seed   # Seeds White T-Shirt, Black Trousers, Suede Zip Jacket, Suit Blazer, Sneakers, Loafers

# 2. Bot
cd ../bot
npm install

# 3. Frontend
cd ../frontend
npm install
```

---

## 4. Run Locally

Open three terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend && npm run dev

# Terminal 2 — Telegram Bot (@loklab_bot)
cd bot && npm run dev

# Terminal 3 — Frontend (http://localhost:3000)
cd frontend && npm run dev
```

- **3D Fitting Room:** `http://localhost:3000`
- **Admin Panel (`/admin`):** `http://localhost:3000/admin`
- **Telegram Bot:** `https://t.me/loklab_bot`
