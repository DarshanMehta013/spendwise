# SpendWise — Personal Finance Intelligence Platform

SpendWise is a full-stack personal finance management SaaS application built with React, TypeScript, Tailwind CSS, Recharts, and Supabase (PostgreSQL + Authentication + Row Level Security)..

-----

## 1. Overview

SpendWise helps individuals track income and expenses, monitor monthly category budgets with threshold alerts, analyze cashflow trends across custom date ranges, export filtered ledgers to CSV, and customize currency/date/theme preferences—backed by strict per-user database isolation.

---

## 2. Features

- **Authentication & Profile Management**: Email/password signup & login, Google OAuth, email verification & resend, password reset/recovery, persistent sessions, protected routes, profile avatar/display name editing, and self-service account deletion.
- **Dynamic Financial Dashboard**: Real-time Total Balance (all-time net), Monthly Income, Monthly Expenses, Savings Rate, 6-month Cashflow Trend, Expense Breakdown donut chart, Budget Overview, Recent Transactions, and Quick Add Transaction modal.
- **Transaction Ledger**: Create, edit, and delete income/expense transactions; search by note, category, or exact amount; filter by date range, type, category, and min/max amount; sort by date or amount; paginate efficiently.
- **CSV Export**: Export filtered/sorted transactions with RFC 4180 escaping and OWASP spreadsheet formula-injection neutralization.
- **Monthly Category Budgets**: Set one monthly limit per category per month, navigate across months, track real-time spending progress, and surface `<80%` / `>=80%` / `>=100%` alerts.
- **Interactive Analytics**: Recharts Donut, Line, and Bar charts with 5 date period presets (`This Month`, `3 Months`, `6 Months`, `12 Months`, `All Time`), always including zero-activity months.
- **Settings & Preferences**: Default **INR (`₹`)** currency formatting (plus USD, EUR, GBP, JPY, CAD, AUD, SGD without altering stored numeric amounts), 4 date format presets, Light / Dark / System theme persistence, and dashboard section toggles.

---

## 3. Technology Stack

- **Frontend**: React 19, TypeScript (strict), Vite 6, React Router DOM 7
- **Styling & Motion**: Tailwind CSS v4, Framer Motion (with `prefers-reduced-motion` support), Lucide React, Sonner
- **Forms & Validation**: React Hook Form, Zod, `@hookform/resolvers`
- **Charts & Dates**: Recharts, `date-fns`
- **Backend & Database**: Supabase (`@supabase/supabase-js`), PostgreSQL 17 with Row Level Security (RLS)

---

## 4. Screenshots

> Replace these placeholders with captured screenshots from your deployed or local build.

| View | Preview |
| --- | --- |
| Landing Page | `![SpendWise Landing](docs/screenshots/landing.png)` |
| Financial Dashboard | `![SpendWise Dashboard](docs/screenshots/dashboard.png)` |
| Transactions & Filters | `![SpendWise Transactions](docs/screenshots/transactions.png)` |
| Monthly Budgets | `![SpendWise Budgets](docs/screenshots/budgets.png)` |
| Analytics Charts | `![SpendWise Analytics](docs/screenshots/analytics.png)` |

---

## 5. Architecture

- `src/lib/` — Client-safe Supabase initialization (`supabase.ts`)
- `src/services/` — Typed Supabase queries & mutations (`profileService.ts`, `transactionService.ts`, `budgetService.ts`)
- `src/schemas/` — Zod validation schemas (`auth.ts`, `transaction.ts`, `budget.ts`)
- `src/contexts/` & `src/hooks/` — `AuthContext`, `ThemeContext`, `PreferencesContext`, `useDashboardData`, `useBudgetsData`
- `src/utils/` — Pure calendar-month financial calculations, budget progress, CSV export/sanitization, currency/date formatters
- `src/components/` — Reusable UI primitives (`ui/`), layouts (`layout/`), auth guards (`auth/`), charts (`charts/`), and feature modules (`dashboard/`, `transactions/`, `budgets/`)
- `src/pages/` — Route-level lazy-loaded pages
- `supabase/migrations/` — Versioned SQL migrations (`0001`–`0005`)

---

## 6. Database Schema

All tables live in `public` with **Row Level Security enabled** and policies scoped to `(select auth.uid())`:

1. **`public.profiles`** (`id` PK/FK → `auth.users`, `full_name`, `email`, `avatar_url`, `default_currency`, `date_format`, `theme_preference`, `show_budget_overview`, `show_recent_transactions`, `created_at`, `updated_at`)
   - Auto-populated on signup via `handle_new_user()` trigger.
2. **`public.transactions`** (`id` PK, `user_id` FK → `auth.users`, `amount NUMERIC(12,2) CHECK (amount > 0)`, `type CHECK (type IN ('income', 'expense'))`, `category`, `transaction_date DATE`, `note`, `created_at`, `updated_at`)
3. **`public.budgets`** (`id` PK, `user_id` FK → `auth.users`, `category`, `monthly_limit NUMERIC(12,2) CHECK (monthly_limit > 0)`, `month DATE`, `created_at`, `updated_at`, `UNIQUE (user_id, category, month)`)
4. **RPC `public.delete_own_account()`**: `SECURITY DEFINER` function restricted to `authenticated` that deletes `auth.users` where `id = auth.uid()` (cascading to all user tables).

---

## 7. Supabase Setup

1. Create a project in [Supabase](https://supabase.com/).
2. Apply migrations in `supabase/migrations/` in order (`0001` through `0005`) via the Supabase SQL Editor or CLI.
3. Under **Authentication → URL Configuration**:
   - Set **Site URL** to your local (`http://localhost:5173`) or production Vercel URL (`https://your-app.vercel.app`).
   - Add **Redirect URLs**:
     - `http://localhost:5173/dashboard`
     - `http://localhost:5173/reset-password`
     - `https://your-app.vercel.app/dashboard`
     - `https://your-app.vercel.app/reset-password`
4. Under **Authentication → Attack Protection / Password Security**, enable **Leaked Password Protection**.

---

## 8. Google OAuth Setup

1. In [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**, create an **OAuth 2.0 Client ID** (Web application).
2. Add your origins (`http://localhost:5173` and `https://your-app.vercel.app`) to **Authorized JavaScript origins**.
3. Add `https://<your-project-ref>.supabase.co/auth/v1/callback` to **Authorized redirect URIs**.
4. In Supabase Dashboard → **Authentication → Providers → Google**, enable Google and paste the **Client ID** and **Client Secret**.

---

## 9. Local Installation

```bash
git clone <your-repo-url>
cd SPENDWISE
npm install
cp .env.example .env
# Populate .env with your Supabase URL and public anon/publishable key
npm run dev
```

---

## 10. Environment Variables

Defined in [.env.example](file:///d:/SPENDWISE/.env.example) (never commit `.env`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

---

## 11. Deployment (Vercel)

[vercel.json](file:///d:/SPENDWISE/vercel.json) is included with SPA fallback rewrites so direct refreshes on client routes resolve to `index.html`.

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Vercel → Project Settings → Environment Variables**.
4. Deploy, then add your production `https://<domain>/dashboard` and `https://<domain>/reset-password` URLs to Supabase **Redirect URLs** and Google Cloud **Authorized JavaScript origins**.

### Production Checklist
- [ ] `.env` is excluded from Git and only `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set in Vercel
- [ ] All 5 SQL migrations (`0001`–`0005`) are applied
- [ ] Leaked Password Protection is enabled in Supabase Auth
- [ ] Production Site URL and Redirect URLs are configured in Supabase & Google Cloud

---

## 12. Security Information

- **Zero `service_role` keys** in frontend code or build output.
- **PostgreSQL RLS** enforced on `profiles`, `transactions`, and `budgets` for `SELECT`, `INSERT`, `UPDATE` (`USING` + `WITH CHECK`), and `DELETE`.
- **Parameterized Queries**: All database queries use `@supabase/supabase-js` query builders.
- **Input Validation**: React Hook Form + Zod on the client, paired with PostgreSQL `CHECK` and `UNIQUE` constraints on the server.
- **CSV Injection Protection**: Text fields beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` are neutralized before CSV export.
- **XSS Safety**: React escapes rendered text; no `dangerouslySetInnerHTML` or `eval` usage.

---

## 13. Future Improvements

- Automated unit and E2E test suite (Vitest + Playwright) in CI
- Multi-currency exchange-rate conversion with historical FX snapshots
- Recurring transactions and scheduled bill reminders
- Multi-account transfers and bank CSV import wizard
