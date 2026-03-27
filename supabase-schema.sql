-- ╔══════════════════════════════════════════════════════════════╗
-- ║  Bloom Beauty — Supabase Database Schema                     ║
-- ║  Phase 1: Tables for users, products, clicks                 ║
-- ║                                                              ║
-- ║  SETUP:                                                      ║
-- ║  1. Go to Supabase dashboard → SQL Editor                    ║
-- ║  2. Paste and run this entire file                           ║
-- ║  3. Enable RLS and configure policies below                  ║
-- ╚══════════════════════════════════════════════════════════════╝

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── USERS TABLE ──────────────────────────────────────────────────────
-- Stores user profile data (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  skin_type   TEXT,                    -- e.g. 'dry', 'oily', 'sensitive'
  wishlist    INTEGER[] DEFAULT '{}',  -- array of product IDs
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── PRODUCTS TABLE ───────────────────────────────────────────────────
-- Stores all products with affiliate links
CREATE TABLE IF NOT EXISTS public.products (
  id            SERIAL PRIMARY KEY,
  brand         TEXT NOT NULL,
  name          TEXT NOT NULL,
  name_he       TEXT NOT NULL,             -- Hebrew name
  cat           TEXT NOT NULL             -- 'makeup' | 'skincare' | 'hair'
                CHECK (cat IN ('makeup', 'skincare', 'hair')),
  price         TEXT NOT NULL,             -- Display price e.g. "$37"
  price_il      TEXT NOT NULL,             -- Israeli price e.g. "₪149"
  emoji         TEXT NOT NULL DEFAULT '✨',
  bg            TEXT NOT NULL DEFAULT '#FFF9C4', -- card background color
  rating        NUMERIC(3,1) NOT NULL CHECK (rating >= 0 AND rating <= 5),
  reviews_count INTEGER NOT NULL DEFAULT 0,
  badge         TEXT DEFAULT '',
  urgency       TEXT DEFAULT ''           -- 'trending' | 'hot' | 'new' | 'limited' | ''
                CHECK (urgency IN ('trending', 'hot', 'new', 'limited', '')),
  tags          TEXT[] DEFAULT '{}',       -- e.g. {skincare, face, hydration}

  -- Affiliate Links (Phase 3)
  amazon_link   TEXT DEFAULT '',
  sephora_link  TEXT DEFAULT '',
  walmart_link  TEXT DEFAULT '',

  -- SEO & Status
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for category filtering
CREATE INDEX IF NOT EXISTS idx_products_cat ON public.products(cat);
CREATE INDEX IF NOT EXISTS idx_products_rating ON public.products(rating DESC);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_products_fts ON public.products
  USING gin(to_tsvector('english', name || ' ' || brand));

-- ─── CLICKS TABLE ─────────────────────────────────────────────────────
-- Tracks affiliate link clicks for revenue analytics
CREATE TABLE IF NOT EXISTS public.clicks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  INTEGER NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES public.users(id) ON DELETE SET NULL,
  store       TEXT NOT NULL DEFAULT 'direct' -- 'amazon' | 'sephora' | 'walmart' | 'direct' | 'chat' | 'quiz'
              CHECK (store IN ('amazon', 'sephora', 'walmart', 'direct', 'chat_recommendation', 'quiz_recommendation', 'trending')),
  session_id  TEXT,                           -- anonymous session tracking
  referrer    TEXT,                           -- which page/section triggered click
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clicks_product ON public.clicks(product_id);
CREATE INDEX IF NOT EXISTS idx_clicks_created ON public.clicks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_store ON public.clicks(store);

-- ─── ARTICLES TABLE (Phase 7 — SEO Content Engine) ───────────────────
CREATE TABLE IF NOT EXISTS public.articles (
  id            SERIAL PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,         -- SEO slug: 'best-skincare-dry-skin-2026'
  title_he      TEXT NOT NULL,
  title_en      TEXT NOT NULL,
  excerpt_he    TEXT,
  excerpt_en    TEXT,
  body_he       TEXT,                         -- Full article body (Markdown)
  body_en       TEXT,
  tag_he        TEXT,
  tag_en        TEXT,
  category      TEXT,                         -- 'skincare' | 'makeup' | 'hair'
  emoji         TEXT DEFAULT '✨',
  img_class     TEXT DEFAULT 'skin',
  read_time_min INTEGER DEFAULT 5,
  is_published  BOOLEAN DEFAULT FALSE,
  seo_title_en  TEXT,
  seo_desc_en   TEXT,
  product_ids   INTEGER[] DEFAULT '{}',       -- linked product recommendations
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_published ON public.articles(is_published);

-- ─── ROW LEVEL SECURITY (RLS) ─────────────────────────────────────────
-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- USERS: Users can only read/update their own row
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- PRODUCTS: Anyone can read active products
CREATE POLICY "Public can read active products"
  ON public.products FOR SELECT
  USING (is_active = TRUE);

-- PRODUCTS: Only admins can insert/update/delete
-- Replace 'admin@bloombeauty.com' with your admin email
CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid()
      AND email = 'admin@bloombeauty.com'
    )
  );

-- CLICKS: Anyone can insert (for anonymous tracking)
CREATE POLICY "Anyone can track clicks"
  ON public.clicks FOR INSERT
  WITH CHECK (TRUE);

-- CLICKS: Only admins can view click analytics
CREATE POLICY "Admins can view clicks"
  ON public.clicks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid()
      AND email = 'admin@bloombeauty.com'
    )
  );

-- ARTICLES: Published articles are public
CREATE POLICY "Public can read published articles"
  ON public.articles FOR SELECT
  USING (is_published = TRUE);

-- ─── ANALYTICS VIEWS (Phase 11) ───────────────────────────────────────
-- Revenue dashboard: clicks per product
CREATE OR REPLACE VIEW public.product_click_stats AS
  SELECT
    p.id,
    p.name,
    p.brand,
    COUNT(c.id) AS total_clicks,
    COUNT(c.id) FILTER (WHERE c.store = 'amazon') AS amazon_clicks,
    COUNT(c.id) FILTER (WHERE c.store = 'sephora') AS sephora_clicks,
    COUNT(c.id) FILTER (WHERE c.store = 'chat_recommendation') AS chat_clicks,
    COUNT(c.id) FILTER (WHERE c.store = 'quiz_recommendation') AS quiz_clicks,
    COUNT(c.id) FILTER (WHERE c.created_at >= NOW() - INTERVAL '7 days') AS clicks_last_7d,
    COUNT(c.id) FILTER (WHERE c.created_at >= NOW() - INTERVAL '30 days') AS clicks_last_30d
  FROM public.products p
  LEFT JOIN public.clicks c ON c.product_id = p.id
  GROUP BY p.id, p.name, p.brand
  ORDER BY total_clicks DESC;

-- Daily click trend
CREATE OR REPLACE VIEW public.daily_click_trend AS
  SELECT
    DATE_TRUNC('day', created_at) AS day,
    COUNT(*) AS total_clicks,
    COUNT(DISTINCT user_id) AS unique_users,
    COUNT(*) FILTER (WHERE store = 'amazon') AS amazon,
    COUNT(*) FILTER (WHERE store = 'sephora') AS sephora,
    COUNT(*) FILTER (WHERE store = 'chat_recommendation') AS from_chat
  FROM public.clicks
  WHERE created_at >= NOW() - INTERVAL '30 days'
  GROUP BY DATE_TRUNC('day', created_at)
  ORDER BY day DESC;

-- ─── SEED DATA ────────────────────────────────────────────────────────
-- Insert initial products (replace with real affiliate links before going live)
INSERT INTO public.products (brand, name, name_he, cat, price, price_il, emoji, bg, rating, reviews_count, badge, urgency, tags, amazon_link, sephora_link)
VALUES
  ('Charlotte Tilbury','Pillow Talk Lipstick','שפתון פילו טוק','makeup','$37','₪149','💄','#FFE4EE',4.9,89420,'Best Seller','trending','{makeup,lips}','https://amazon.com/dp/B07L2CVKLS','https://sephora.com/product/pillow-talk'),
  ('Drunk Elephant','C-Firma Day Serum','סרום ויטמין C','skincare','$90','₪349','✨','#FFF9C4',4.8,52300,'Top Rated','hot','{skincare,face,glow}','https://amazon.com/dp/B01LZXHXSZ','https://sephora.com/product/c-firma'),
  ('The Ordinary','Hyaluronic Acid 2%','חומצה היאלורונית 2%','skincare','$12','₪45','💧','#E3F2FD',4.7,128500,'','new','{skincare,face,hydration}','https://amazon.com/dp/B07N54KPDJ','https://sephora.com/product/hyaluronic-acid'),
  ('NARS','Radiant Creamy Concealer','קונסילר קרמי','makeup','$32','₪129','🌟','#FFF3E0',4.8,67890,'Award Winner','','{makeup,face}','https://amazon.com/dp/B079JQJVX7','https://sephora.com/product/radiant-creamy-concealer'),
  ('Olaplex','No.3 Hair Perfector','מחזק שיער No.3','hair','$30','₪115','💆','#F3E5F5',4.7,95600,'Cult Favorite','trending','{hair,treatment}','https://amazon.com/dp/B01J94H4C6','https://sephora.com/product/no-3-hair-perfector'),
  ('Estée Lauder','Advanced Night Repair','תיקון לילה מתקדם','skincare','$115','₪429','🌙','#E8EAF6',4.9,41200,'Iconic','limited','{skincare,face,anti-aging}','https://amazon.com/dp/B000N9ZWDC','https://sephora.com/product/advanced-night-repair'),
  ('Rare Beauty','Soft Pinch Blush','סומק רך','makeup','$25','₪95','🌸','#FCE4EC',4.8,76300,'Trending','hot','{makeup,face}','https://amazon.com/dp/B08L3VGRXF','https://sephora.com/product/soft-pinch-blush'),
  ('CeraVe','Hydrating Facial Cleanser','סבון פנים מלחלח','skincare','$15','₪65','🫧','#E3F2FD',4.6,214500,'Derm Pick','new','{skincare,face,sensitive}','https://amazon.com/dp/B00Q1DBRQC','https://sephora.com/product/hydrating-cleanser')
ON CONFLICT DO NOTHING;
