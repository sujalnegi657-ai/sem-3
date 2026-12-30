# Kharcha Pani

**Tagline:** *Track Kharch, Plan Behtar!*

A modern, beginner-understandable full-stack personal expense tracker and savings planner built for Indian users (INR `₹` with Indian number formatting `en-IN`).

---

## Features

- **Google Authentication (Supabase Auth):** Secure sign-in/out, persistent sessions, protected routes, dynamic greeting (e.g., *"Good Evening, Sujal!"*), and user avatar.
- **Personalized Dashboard:** Monthly, weekly, today's, and average daily spending, monthly budget progress, total savings snapshot, active goals, recent transactions, and charts.
- **Expense Management (CRUD):** Add, edit, delete (with confirmation), search, filter by category/payment method/date range, and sort by date or amount.
- **Custom Expense Categories:** 10 default categories (`Food`, `Travel`, `Shopping`, `Education`, `Health`, `Entertainment`, `Rent`, `Personal`, `Bills`, `Others`) + create, rename, recolor, pick icons, and safely delete custom categories without losing historical expenses.
- **Graphical Analytics (Recharts):**
  1. Category-wise Doughnut Chart
  2. Monthly Expense Bar Chart (6-month trend)
  3. Weekly Spending Line/Area Chart
  4. Month-over-Month Category Comparison Chart
  5. Savings Goals Progress Chart
  6. Monthly Budget Usage Gauge
- **Savings Planner:** Track multiple simultaneous goals (Laptop, Bike, Vacation, Phone, custom). Auto-calculates remaining amount, required daily/weekly/monthly savings, completion %, and handles completed/past-due goals.
- **Contribution History:** Add actual deposits to any savings goal (stored separately from expenses in Supabase). PostgreSQL trigger keeps totals synced automatically.
- **Daily / Weekly / Monthly Savings Simulator:** Instant local what-if calculator with growth chart (clearly marked as simulated and never mixed with real database records).
- **Monthly Budget & Smart Alerts:** Set budgets per month/year with alerts at **75%**, **90%**, and **100%**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Recharts, Lucide React |
| Backend | Node.js, Express.js (REST APIs, Vercel Serverless Function) |
| Database & Auth | Supabase PostgreSQL, Row Level Security (RLS), Supabase Auth, Google OAuth |
| Hosting | GitHub + Vercel (single project) |

---

## Architecture

```text
React Frontend (Vite + Tailwind + Recharts)
   │
   ├── Auth ──────────────► Supabase Auth (Google OAuth)
   │                              │
   │                              ▼ (JWT Access Token)
   └── REST API (/api/*) ─► Express.js Serverless API (Vercel)
                                  │  verifies JWT via auth.getUser()
                                  │  creates user-scoped Supabase client
                                  ▼
                            Supabase PostgreSQL (RLS Enforced)
```

---

## Folder Structure

```text
Kharcha-Pani/
├── api/
│   ├── controllers/        # Business logic per resource
│   ├── middleware/         # JWT auth verification & error handling
│   ├── routes/             # Express REST API routers
│   ├── utils/              # Supabase client, validators, math helpers
│   └── index.js            # Express app exported for Vercel serverless
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/     # Reusable UI, charts, modals, icons
│   │   ├── context/        # AuthContext & ToastContext
│   │   ├── hooks/          # useFetch hook
│   │   ├── layouts/        # Responsive sidebar + mobile drawer
│   │   ├── pages/          # Login, Dashboard, Expenses, Categories, Analytics, Savings, Simulator, Budget
│   │   ├── services/       # supabaseClient.js & api.js
│   │   ├── utils/          # INR formatters, savings math, constants
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── supabase/
│   └── migrations/
│       └── 20261225000000_initial_schema.sql
├── server.js               # Local Express dev server (PORT 5000)
├── vercel.json             # Single-project Vercel build & routing config
├── .env.example            # Environment variable template
├── VIVA_GUIDE.md           # College viva Q&A guide
└── README.md
```

---

## Database Schema & Row Level Security (RLS)

Tables created by `supabase/migrations/20261225000000_initial_schema.sql`:

1. **`profiles`** — User profile synced from Google OAuth (`id`, `full_name`, `email`, `avatar_url`, `currency`).
2. **`categories`** — Default + custom categories (`id`, `user_id`, `name`, `icon`, `color`, `is_default`).
3. **`expenses`** — Expense transactions (`id`, `user_id`, `category_id` with `ON DELETE SET NULL`, `category_name_snapshot`, `title`, `amount`, `expense_date`, `payment_method`, `description`).
4. **`budgets`** — Monthly budget per `(user_id, month, year)` (`id`, `user_id`, `month`, `year`, `amount`).
5. **`savings_goals`** — Savings goals (`id`, `user_id`, `name`, `target_amount`, `initial_amount`, `saved_amount`, `target_date`, `description`, `is_completed`).
6. **`savings_contributions`** — Real savings deposits (`id`, `user_id`, `goal_id`, `amount`, `contribution_date`, `note`).

### Security & RLS Design
- **RLS is enabled on all 6 tables.** Every policy checks `auth.uid() = user_id` (or `auth.uid() = id` for `profiles`).
- Express **never** trusts a `user_id` sent in the request body.
- Express uses `SUPABASE_ANON_KEY` + the caller's verified JWT (`Authorization: Bearer <token>`), so PostgreSQL RLS strictly isolates each user's data on every single query.
- **No service-role key** is ever exposed in the frontend or committed to Git.

---

## REST API Endpoints

All routes except `/api/health` require `Authorization: Bearer <supabase_access_token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (returns config status, no secrets) |
| `GET` | `/api/auth/me` | Verified user profile (also ensures default setup) |
| `GET` | `/api/dashboard/summary?month=&year=` | KPIs, recent transactions, budget, goals, all chart datasets |
| `GET` | `/api/expenses` | List with `search`, `category_id`, `payment_method`, `start_date`, `end_date`, `sort_by`, `sort_order` |
| `POST` | `/api/expenses` | Add expense |
| `PUT` | `/api/expenses/:id` | Update expense |
| `DELETE` | `/api/expenses/:id` | Delete expense |
| `GET` | `/api/categories` | List categories with expense counts |
| `POST` | `/api/categories` | Create custom category |
| `PUT` | `/api/categories/:id` | Rename/recolor/change icon of category |
| `DELETE` | `/api/categories/:id` | Delete custom category safely (preserves expenses) |
| `GET` | `/api/budgets?month=&year=` | List monthly budgets with live spent/% stats |
| `POST` | `/api/budgets` | Create or upsert monthly budget |
| `PUT` | `/api/budgets/:id` | Update monthly budget amount |
| `GET` | `/api/goals` | List savings goals with daily/weekly/monthly requirements |
| `POST` | `/api/goals` | Create savings goal |
| `PUT` | `/api/goals/:id` | Update savings goal |
| `DELETE` | `/api/goals/:id` | Delete savings goal |
| `GET` | `/api/goals/:id/contributions` | List contribution history for a goal |
| `POST` | `/api/goals/:id/contributions` | Add money to a goal (auto-syncs `saved_amount`) |

---

## Environment Variables

Copy `.env.example` to `.env` (root backend) and `frontend/.env` (Vite frontend):

```env
# Root .env (Backend / Vercel)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-public-key
ALLOWED_ORIGINS=http://localhost:5173
PORT=5000

# frontend/.env (Browser-safe public keys ONLY)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
VITE_API_BASE_URL=/api
```

---

## Local Development

```bash
# 1. Install backend and frontend dependencies
npm run install:all

# 2. Start Express API (Terminal 1) -> http://localhost:5000
npm run dev:api

# 3. Start React Vite frontend (Terminal 2) -> http://localhost:5173
npm run dev:frontend
```

Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

---

## Supabase & Google OAuth Setup

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/20261225000000_initial_schema.sql`.
3. In **Google Cloud Console**, create an **OAuth 2.0 Client ID** (Web application).
   - Add Authorized Redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. In **Supabase → Authentication → Providers → Google**, paste the Google Client ID and Client Secret and enable Google.
5. In **Supabase → Authentication → URL Configuration**, add:
   - Site URL: `https://<your-vercel-domain>.vercel.app`
   - Redirect URLs: `http://localhost:5173/dashboard` and `https://<your-vercel-domain>.vercel.app/dashboard`

---

## Vercel Deployment

1. Import the GitHub repo `Kharcha-Pani` into Vercel.
2. `vercel.json` is pre-configured to install both root & frontend packages, build `frontend/dist`, serve `/api/*` via `api/index.js`, and handle React Router SPA rewrites.
3. Add these **Environment Variables** in Vercel Project Settings:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `ALLOWED_ORIGINS` (your production URL)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_BASE_URL` (`/api`)
4. Deploy! Every future push to `main` automatically deploys to Vercel.

---

See [VIVA_GUIDE.md](./VIVA_GUIDE.md) for simple, viva-ready explanations of every part of this project.
