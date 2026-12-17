-- ============================================================
-- LookLab Supabase PostgreSQL Schema & Storage Setup
-- Run this in Supabase Dashboard -> SQL Editor
-- ============================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Products Table
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Tops', 'Outerwear', 'Bottoms', 'Shoes')),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  color_name TEXT NOT NULL DEFAULT 'Black',
  color_hex TEXT NOT NULL DEFAULT '#1C1917',
  sizes JSONB NOT NULL DEFAULT '["XS","S","M","L","XL","XXL"]'::jsonb,
  image_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  material_preset TEXT NOT NULL DEFAULT 'cotton',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Checkout Codes Table (Pending / Confirmed / Cancelled cart sessions)
CREATE TABLE IF NOT EXISTS public.checkout_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Orders Table (Confirmed via Telegram Bot)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL,
  telegram_user_id TEXT NOT NULL,
  telegram_username TEXT DEFAULT '',
  language TEXT NOT NULL DEFAULT 'uz' CHECK (language IN ('uz', 'ru', 'en')),
  address TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  delivery_estimate TEXT NOT NULL DEFAULT '30-40 min',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_checkout_codes_code ON public.checkout_codes (code);
CREATE INDEX IF NOT EXISTS idx_orders_order_code ON public.orders (order_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);

-- ============================================================
-- Row Level Security (RLS)
-- Backend & Bot use SUPABASE_SERVICE_ROLE_KEY (bypasses RLS).
-- Public anon key can read products if needed.
-- ============================================================
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read products" ON public.products;
CREATE POLICY "Public can read products"
  ON public.products FOR SELECT
  USING (true);

-- Grant table privileges to API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.products TO anon, authenticated;
GRANT ALL ON TABLE public.products, public.checkout_codes, public.orders TO service_role;

-- ============================================================
-- Storage Bucket for Product Images
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for product-images" ON storage.objects;
CREATE POLICY "Public read access for product-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');
