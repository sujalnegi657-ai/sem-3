# Kharcha Pani — College Viva Guide

Simple, clear answers you can explain confidently during your B.Tech CSE viva.

---

### 1. What does React do in Kharcha Pani?
React builds the **user interface (frontend)** that runs in the user's browser. Instead of reloading the whole webpage whenever something changes, React splits the UI into reusable **components** (like `DashboardPage`, `ExpenseModal`, `CategoryDoughnutChart`) and updates only the parts that change when state updates. We use **Vite** to bundle it quickly, **Tailwind CSS** for styling, **React Router** for page navigation (`/dashboard`, `/expenses`, `/savings`, etc.), and **Recharts** for interactive graphs.

### 2. What does Express do?
Express.js is our **backend REST API framework** running on Node.js. It receives HTTP requests (`GET`, `POST`, `PUT`, `DELETE`) from React, checks that the user is authenticated (via middleware), validates input data, talks to Supabase PostgreSQL, and sends back clean JSON responses. On Vercel, our Express app runs as a **serverless function** inside `api/index.js`.

### 3. How does React communicate with Express?
React uses the browser's `fetch()` API (wrapped inside `frontend/src/services/api.js`). Before sending any request, `api.js` grabs the logged-in user's **JWT access token** from Supabase Auth and puts it in the HTTP header:
```http
Authorization: Bearer <access_token>
```
Then React sends JSON requests like `POST /api/expenses` and reads the JSON response back to update the screen.

### 4. How does Express communicate with Supabase?
Express uses the official `@supabase/supabase-js` library (`api/utils/supabase.js`). In `api/middleware/auth.js`, Express creates a **user-scoped Supabase client** using the public anon key plus the caller's Bearer JWT, verifies the user with `supabase.auth.getUser(token)`, and attaches `req.supabase` and `req.user` to the request. Every controller query uses `req.supabase`, so Supabase knows *which* user is making the query and applies database security rules automatically.

### 5. How does Google authentication work?
1. The user clicks **Continue with Google** on `/login`.
2. React calls `supabase.auth.signInWithOAuth({ provider: 'google' })`.
3. Supabase redirects the user to Google's sign-in screen.
4. After the user signs in, Google sends them back to Supabase's callback URL, and Supabase redirects them to `/dashboard` with a secure session (JWT token).
5. A PostgreSQL trigger (`on_auth_user_created`) automatically creates the user's `profiles` row and seeds 10 default categories (`Food`, `Travel`, etc.).
6. `AuthContext.jsx` stores the session and uses `user.full_name` to display `"Good Evening, <Name>!"`.

### 6. How does `POST /api/expenses` add an expense?
1. The user fills out the Add Expense form and clicks **Add Expense**.
2. React calls `api.createExpense(payload)` → `POST /api/expenses`.
3. `requireAuth` middleware verifies the JWT and identifies `req.user.id`.
4. `createExpense` validates the title, amount (> 0), date (`YYYY-MM-DD`), payment method, and verifies the selected category belongs to the user.
5. It inserts a row into `public.expenses` with `user_id: req.user.id` (never trusting a user ID from the frontend!).
6. Express returns HTTP `201 Created` with the saved expense, and React refreshes the list/dashboard.

### 7. How does `DELETE /api/expenses/:id` remove an expense?
1. The user clicks the trash icon on an expense → a confirmation dialog opens.
2. On confirm, React calls `api.deleteExpense(id)` → `DELETE /api/expenses/:id`.
3. Express checks the JWT, validates the UUID format, and runs `.delete().eq('id', id).eq('user_id', req.user.id)`.
4. Even if someone guessed another user's expense ID, PostgreSQL RLS blocks the deletion.
5. Express returns HTTP `200 OK`, and React refreshes the table and KPIs.

### 8. How do the charts retrieve data?
Both the Dashboard and Analytics pages call `GET /api/dashboard/summary?month=&year=`. Express queries the user's real expenses, budget, and savings goals from PostgreSQL in parallel, groups the data by category, month, and weekday, and returns clean arrays (`category_breakdown`, `monthly_trend`, `weekly_trend`, `monthly_comparison`, `savings_goals`, `budget`). Recharts renders those arrays into interactive Doughnut, Bar, Line/Area, and Gauge charts with tooltips.

### 9. How do savings calculations work?
For any goal with `target_amount`, `saved_amount`, and `target_date`:
- **Remaining amount** = `max(0, target_amount - saved_amount)`
- **Completion %** = `min(100, (saved_amount / target_amount) × 100)`
- **Days remaining** = `target_date - today` (handled safely if target date is in the past)
- **Required daily** = `remaining / max(1, days_remaining)`
- **Required weekly** = `required_daily × min(7, days_remaining)`
- **Required monthly** = `required_daily × min(30, days_remaining)`

Every real deposit is stored in `savings_contributions`. A PostgreSQL trigger (`recalculate_goal_saved_amount`) automatically recalculates `savings_goals.saved_amount = initial_amount + SUM(contributions)` so totals are always accurate.

Meanwhile, the **Savings Simulator** runs 100% locally in React using pure math (`daily × 7`, `daily × 30`, `daily × 180`, `daily × 365`) with zero database calls so simulated numbers are never mixed with real savings.

### 10. What does RLS (Row Level Security) mean?
**Row Level Security** is a built-in PostgreSQL security feature that acts like an automatic lock on every single row of every table. In Kharcha Pani, we enabled RLS on all 6 tables (`profiles`, `categories`, `expenses`, `budgets`, `savings_goals`, `savings_contributions`). Each policy says:
```sql
USING (auth.uid() = user_id)
```
That means PostgreSQL itself guarantees that a user can **only** view, insert, update, or delete their own rows — never another user's financial data — even if a bug existed in frontend code.
