-- ============================================================================
-- KHARCHA PANI — Safe Migration for Phone + OTP Profiles
-- Adds phone and age columns to public.profiles without altering or deleting
-- any existing user data, expenses, categories, budgets, or savings goals.
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS age SMALLINT;

-- Enforce valid age range when provided
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_age_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_age_check CHECK (age IS NULL OR (age BETWEEN 10 AND 120));
  END IF;
END;
$$;

-- Helpful index for phone lookups
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);

-- Update signup trigger so Phone OTP signups automatically populate
-- full_name, phone, age, and the 10 default categories.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
  v_age SMALLINT;
  v_age_text TEXT;
BEGIN
  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')), '');
  v_phone := NULLIF(trim(COALESCE(NEW.phone, NEW.raw_user_meta_data ->> 'phone', '')), '');
  v_age_text := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'age', '')), '');

  IF v_age_text ~ '^\d{1,3}$' AND v_age_text::INTEGER BETWEEN 10 AND 120 THEN
    v_age := v_age_text::SMALLINT;
  ELSE
    v_age := NULL;
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, age, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(v_full_name, v_phone, 'Friend'),
    v_phone,
    v_age,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture')
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
        phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
        age = COALESCE(EXCLUDED.age, public.profiles.age),
        updated_at = NOW();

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

-- Keep internal trigger function non-executable from public/anon/authenticated RPC
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
