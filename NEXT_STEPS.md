# 🚀 Bloom Beauty — Launch Checklist
# Everything is already built. Just follow these steps in order.

---

## ✅ STEP 1 — Supabase Database (15 min)

1. Go to https://supabase.com → Create new project
2. Dashboard → SQL Editor → paste entire `supabase-schema.sql` → Run
3. Dashboard → Settings → API → copy:
   - Project URL → paste as `VITE_SUPABASE_URL` in `.env.local`
   - anon/public key → paste as `VITE_SUPABASE_ANON_KEY` in `.env.local`

**In `IdealBeautyAI.jsx`** — find the Supabase section at the top and:
- Uncomment the `import { createClient }` line (line ~24)
- Uncomment the 3-line `createClient(...)` block
- Delete the `const supabase = null;` line

---

## ✅ STEP 2 — Google OAuth (10 min)

1. Go to https://console.cloud.google.com → New project → APIs & Services → Credentials
2. Create OAuth 2.0 Client ID (Web application)
3. Authorized redirect URI: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
4. Copy Client ID and Client Secret
5. Supabase Dashboard → Authentication → Providers → Google → Enable → paste ID & Secret

---

## ✅ STEP 3 — Set Your Admin Email (1 min)

In `IdealBeautyAI.jsx`, find line:
```javascript
const ADMIN_EMAIL = "admin@bloombeauty.com";
```
Replace with **your actual email address**.

---

## ✅ STEP 4 — Real Affiliate Links (30 min)

Sign up for affiliate programs first:
- **Amazon Associates**: https://affiliate-program.amazon.com (approval ~24h)
- **Sephora Affiliates**: https://www.sephora.com/affiliates (via Rakuten)
- **Walmart Affiliates**: https://affiliates.walmart.com (via Impact)

Then in `IdealBeautyAI.jsx`, update the `PRODUCTS` array — replace every
`amazon_link`, `sephora_link`, `walmart_link` with your real tagged URLs.

**Amazon link format**: `https://www.amazon.com/dp/ASIN?tag=YOUR-TAG-20`
**Example**: `https://www.amazon.com/dp/B07L2CVKLS?tag=bloombeauty-20`

Expected revenue per click: Amazon 4-8%, Sephora 5-10%

---

## ✅ STEP 5 — Google Analytics (5 min)

1. Go to https://analytics.google.com → New GA4 property
2. Copy Measurement ID (G-XXXXXXXXXX)
3. Add to `.env.local`:
   ```
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

Events already tracked (no code needed):
- `affiliate_click` — every Buy/Compare click
- `quiz_complete` — quiz finished
- `chat_message` — chatbot used
- `wishlist_add` — product saved
- `ingredient_analyze` — analyzer used

---

## ✅ STEP 6 — Deploy to Vercel (10 min)

```bash
# Install Vercel CLI
npm i -g vercel

# From project root
vercel link
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel env add ANTHROPIC_API_KEY        # ← server-only, never in frontend
vercel env add VITE_GA_MEASUREMENT_ID
vercel env add NEXT_PUBLIC_SITE_URL

vercel --prod
```

Or connect GitHub repo at vercel.com/dashboard for auto-deploy on every push.

---

## 🔒 Security Checklist

- [x] API key removed from frontend (`callClaude` dev fallback deleted)
- [x] `/api/chat.js` has rate limiting (20 req/min per IP)
- [x] CORS origin whitelist in `api/chat.js`
- [x] Input sanitization + max length in `api/chat.js`
- [x] Supabase RLS enabled on all tables
- [ ] Set `NEXT_PUBLIC_SITE_URL` in `api/chat.js` ALLOWED_ORIGINS

---

## 💰 Revenue Optimization After Launch

1. **Email capture** — add Klaviyo/Mailchimp popup for returning visitors
2. **A/B test CTAs** — test "Check Price 🔥" vs "Get Deal ✨"
3. **Top earners** — check Admin panel clicks to see which products convert best
4. **Blog SEO** — publish the 4 article slugs already in the DB for organic traffic
5. **Direct brand deals** — contact brands directly for 20-30% commission rates
