-- ==============================================================================
-- ElectroBill Predictor — PostgreSQL Database Schema (Supabase)
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- to initialize all tables, triggers, and Row Level Security (RLS) policies.

-- 1. Profiles Table (linked to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  provider TEXT DEFAULT 'email',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger to automatically create a profile when a new user signs up (via email or Google OAuth)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, provider)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', ''),
    COALESCE(new.raw_app_meta_data->>'provider', 'email')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = timezone('utc'::text, now());
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Saved Bills & Datasets (CSV uploads and persistent datasets)
CREATE TABLE IF NOT EXISTS public.saved_bills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('residential', 'industrial')),
  row_count INTEGER NOT NULL DEFAULT 0,
  columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_csv TEXT,
  preview_data JSONB DEFAULT '[]'::jsonb,
  metrics JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Prediction History
CREATE TABLE IF NOT EXISTS public.prediction_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  bill_id UUID REFERENCES public.saved_bills(id) ON DELETE SET NULL,
  mode TEXT NOT NULL,
  predicted_amount NUMERIC NOT NULL,
  confidence_lower NUMERIC,
  confidence_upper NUMERIC,
  granularity TEXT DEFAULT 'monthly',
  best_model TEXT,
  input_features JSONB DEFAULT '{}'::jsonb,
  full_results JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Model Comparison History
CREATE TABLE IF NOT EXISTS public.model_comparisons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  bill_id UUID REFERENCES public.saved_bills(id) ON DELETE SET NULL,
  mode TEXT NOT NULL,
  best_model TEXT,
  models JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Savings Audits & Appliance Breakdown
CREATE TABLE IF NOT EXISTS public.savings_audits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  bill_id UUID REFERENCES public.saved_bills(id) ON DELETE SET NULL,
  total_savings NUMERIC DEFAULT 0,
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  equipment_breakdown JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Granular Row-by-Row Bill Readings (Supports any number of rows & dynamic columns)
CREATE TABLE IF NOT EXISTS public.bill_readings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_id UUID REFERENCES public.saved_bills(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reading_date TIMESTAMPTZ,
  kwh_consumed NUMERIC,
  bill_amount NUMERIC,
  extra_features JSONB DEFAULT '{}'::jsonb, -- dynamically accommodates ANY varying columns
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bill_readings_user ON public.bill_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_bill_readings_bill ON public.bill_readings(bill_id);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prediction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_readings ENABLE ROW LEVEL SECURITY;

-- Row Level Security Policies (Users can only access their own data)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can manage own bills" ON public.saved_bills;
CREATE POLICY "Users can manage own bills" ON public.saved_bills FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own predictions" ON public.prediction_history;
CREATE POLICY "Users can manage own predictions" ON public.prediction_history FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own comparisons" ON public.model_comparisons;
CREATE POLICY "Users can manage own comparisons" ON public.model_comparisons FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own audits" ON public.savings_audits;
CREATE POLICY "Users can manage own audits" ON public.savings_audits FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own readings" ON public.bill_readings;
CREATE POLICY "Users can manage own readings" ON public.bill_readings FOR ALL USING (auth.uid() = user_id);

