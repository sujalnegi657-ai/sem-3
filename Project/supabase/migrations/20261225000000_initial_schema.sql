-- ============================================================================
-- KHARCHA PANI — Initial Database Schema Migration
-- Description: Creates profiles, categories, expenses, budgets, savings_goals,
--              and savings_contributions with RLS, indexes, constraints, and
--              triggers for automatic setup & savings totals.
-- ============================================================================

-- Enable pgcrypto for gen_random_uuid() (usually enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper function: automatically update updated_at timestamp on row update
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE
-- Stores basic user profile synced with Supabase Auth (auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- Stores default + custom expense categories per user
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 40),
  icon TEXT NOT NULL DEFAULT 'Tag',
  color TEXT NOT NULL DEFAULT '#6D28D9' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);

DROP TRIGGER IF EXISTS set_categories_updated_at ON public.categories;
CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. EXPENSES TABLE
-- Stores user expense transactions.
-- Deleting a category sets category_id to NULL while keeping category_name_snapshot
-- so historical expenses are NEVER lost.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_name_snapshot TEXT NOT NULL DEFAULT 'Others',
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'UPI'
    CHECK (payment_method IN ('UPI', 'Cash', 'Credit Card', 'Debit Card', 'Net Banking', 'Wallet', 'Other')),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON public.expenses(user_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_user_category ON public.expenses(user_id, category_id);

DROP TRIGGER IF EXISTS set_expenses_updated_at ON public.expenses;
CREATE TRIGGER set_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. BUDGETS TABLE
-- Stores monthly spending budget per user (one budget per month & year)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year SMALLINT NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, month, year)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period ON public.budgets(user_id, year DESC, month DESC);

DROP TRIGGER IF EXISTS set_budgets_updated_at ON public.budgets;
CREATE TRIGGER set_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. SAVINGS GOALS TABLE
-- Tracks savings goals separately from expenses.
-- initial_amount = amount saved before tracking individual contributions.
-- saved_amount = initial_amount + SUM(savings_contributions.amount) (auto-synced).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  target_amount NUMERIC(12, 2) NOT NULL CHECK (target_amount > 0),
  initial_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (initial_amount >= 0),
  saved_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
  target_date DATE NOT NULL,
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_savings_goals_user_id ON public.savings_goals(user_id, created_at DESC);

DROP TRIGGER IF EXISTS set_savings_goals_updated_at ON public.savings_goals;
CREATE TRIGGER set_savings_goals_updated_at
  BEFORE UPDATE ON public.savings_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. SAVINGS CONTRIBUTIONS TABLE
-- Stores every actual deposit added to a savings goal.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.savings_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contributions_goal_date ON public.savings_contributions(goal_id, contribution_date DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_user_id ON public.savings_contributions(user_id);

-- ----------------------------------------------------------------------------
-- Trigger: keep savings_goals.saved_amount in sync with contributions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recalculate_goal_saved_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_goal_id UUID;
  v_contrib_total NUMERIC(12, 2);
  v_initial NUMERIC(12, 2);
  v_target NUMERIC(12, 2);
  v_new_saved NUMERIC(12, 2);
BEGIN
  v_goal_id := COALESCE(NEW.goal_id, OLD.goal_id);

  SELECT COALESCE(SUM(amount), 0)
    INTO v_contrib_total
    FROM public.savings_contributions
   WHERE goal_id = v_goal_id;

  SELECT initial_amount, target_amount
    INTO v_initial, v_target
    FROM public.savings_goals
   WHERE id = v_goal_id;

  IF FOUND THEN
    v_new_saved := v_initial + v_contrib_total;
    UPDATE public.savings_goals
       SET saved_amount = v_new_saved,
           is_completed = CASE WHEN v_new_saved >= v_target THEN TRUE ELSE is_completed END,
           updated_at = NOW()
     WHERE id = v_goal_id;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS sync_goal_saved_on_contribution ON public.savings_contributions;
CREATE TRIGGER sync_goal_saved_on_contribution
  AFTER INSERT OR UPDATE OR DELETE ON public.savings_contributions
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_goal_saved_amount();

-- ----------------------------------------------------------------------------
-- Trigger: automatically seed profile + 10 default categories on user signup
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, icon, color, is_default)
  VALUES
    (NEW.id, 'Food',          'UtensilsCrossed', '#EA580C', TRUE),
    (NEW.id, 'Travel',        'Plane',           '#0284C7', TRUE),
    (NEW.id, 'Shopping',      'ShoppingBag',     '#DB2777', TRUE),
    (NEW.id, 'Education',     'GraduationCap',   '#4F46E5', TRUE),
    (NEW.id, 'Health',        'HeartPulse',      '#DC2626', TRUE),
    (NEW.id, 'Entertainment', 'Clapperboard',    '#9333EA', TRUE),
    (NEW.id, 'Rent',          'Home',            '#0F766E', TRUE),
    (NEW.id, 'Personal',      'User',            '#D97706', TRUE),
    (NEW.id, 'Bills',         'Receipt',         '#2563EB', TRUE),
    (NEW.id, 'Others',        'MoreHorizontal',  '#64748B', TRUE)
  ON CONFLICT (user_id, name) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Every table restricts access strictly to auth.uid() = row owner.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_contributions ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

-- Categories policies
CREATE POLICY "Users can view own categories"
  ON public.categories FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own categories"
  ON public.categories FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own categories"
  ON public.categories FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own categories"
  ON public.categories FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Expenses policies
CREATE POLICY "Users can view own expenses"
  ON public.expenses FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own expenses"
  ON public.expenses FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own expenses"
  ON public.expenses FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own expenses"
  ON public.expenses FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Budgets policies
CREATE POLICY "Users can view own budgets"
  ON public.budgets FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own budgets"
  ON public.budgets FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own budgets"
  ON public.budgets FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own budgets"
  ON public.budgets FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Savings goals policies
CREATE POLICY "Users can view own savings goals"
  ON public.savings_goals FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own savings goals"
  ON public.savings_goals FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own savings goals"
  ON public.savings_goals FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own savings goals"
  ON public.savings_goals FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Savings contributions policies
CREATE POLICY "Users can view own contributions"
  ON public.savings_contributions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own contributions"
  ON public.savings_contributions FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.savings_goals g
       WHERE g.id = goal_id AND g.user_id = (select auth.uid())
    )
  );
CREATE POLICY "Users can update own contributions"
  ON public.savings_contributions FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.savings_goals g
       WHERE g.id = goal_id AND g.user_id = (select auth.uid())
    )
  );
CREATE POLICY "Users can delete own contributions"
  ON public.savings_contributions FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
