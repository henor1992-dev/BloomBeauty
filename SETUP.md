# 🌸 Bloom Beauty — Production Setup Guide

> Full-stack AI beauty marketplace with affiliate monetization.
> Phases 1–11 implementation guide.

---

## 📁 File Structure

```
bloom-beauty/
├── src/
│   └── IdealBeautyAI.jsx      ← Main React app (all phases)
├── api/
│   └── chat.js                ← Secure AI backend (Phase 9)
├── supabase-schema.sql         ← Database schema (Phase 1)
├── .env.local                  ← Your secrets (never commit!)
├── vite.config.js
└── package.json
```

---

## ⚡ Phase 1: Supabase Backend

### 1. Create a Supabase project
Go to [supabase.com](https://supabase.com) → New Project

### 2. Run the schema
Supabase Dashboard → SQL Editor → Paste `supabase-schema.sql` → Run

### 3. Enable Google Auth
Supabase → Authentication → Providers → Google
- Add your Google OAuth Client ID & Secret
- Add callback URL: `https://your-project.supabase.co/auth/v1/callback`

### 4. Install SDK
```bash
npm install @supabase/supabase-js
```

### 5. Uncomment in `IdealBeautyAI.jsx`:
```javascript
import { createClient } from "@supabase/supabase-js";
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

---

## 🔑 Phase 2: Environment Variables

Create `.env.local` at project root:
```env
# Supabase (get from Supabase dashboard → Settings → API)
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Google Analytics (get from GA4 dashboard)
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX

# NEVER expose this in frontend — Vercel env only:
ANTHROPIC_API_KEY=sk-ant-api03-...

# Site URL (for CORS in api/chat.js)
NEXT_PUBLIC_SITE_URL=https://bloombeauty.vercel.app
```

**In Vercel:** Dashboard → Project → Settings → Environment Variables
Add all the above (mark `ANTHROPIC_API_KEY` as server-only).

---

## 💰 Phase 3: Affiliate Links

Update affiliate links in the `PRODUCTS` array in `IdealBeautyAI.jsx`:

```javascript
{
  id: 1,
  name: "Pillow Talk Lipstick",
  // ↓ Replace with your actual affiliate links
  amazon_link: "https://amazon.com/dp/YOURCODE?tag=yourtag-20",
  sephora_link: "https://sephora.com/product/...",
  walmart_link: "https://walmart.com/ip/...",
}
```

**Getting affiliate links:**
- **Amazon Associates**: [affiliate-program.amazon.com](https://affiliate-program.amazon.com)
- **Sephora**: [sephora.com/affiliates](https://www.sephora.com/affiliates)
- **Walmart Affiliates**: [affiliates.walmart.com](https://affiliates.walmart.com)
- **ShareASale / CJ Affiliate**: broader network for beauty brands

**Expected revenue:**
- Amazon: 4–8% commission
- Sephora: 5–10% commission
- Per click value: ~$0.05–$0.50 depending on category

---

## 🤖 Phase 4 & 9: Secure AI Backend

The chatbot now routes through `/api/chat.js` — your API key is **never** in the frontend.

```bash
# For Vercel deployment:
vercel env add ANTHROPIC_API_KEY
```

For local development, the app falls back to a direct call (development only).
**Remove the fallback before going to production:**

In `IdealBeautyAI.jsx`, find and remove this block from `callClaude()`:
```javascript
// DELETE THIS BLOCK before production ↓
try {
  const r = await fetch("https://api.anthropic.com/v1/messages", ...
```

---

## 🛡️ Phase 6: Admin Access

Set your admin email in `IdealBeautyAI.jsx`:
```javascript
const ADMIN_EMAIL = "your-email@domain.com";
```

Admin panel is only visible when logged in with this email.
Access it via the nav bar → 🛡️ Admin tab.

**Admin panel allows:**
- Adding new products with affiliate links
- Viewing product inventory
- Editing products (connect to Supabase update)

---

## 📊 Phase 11: Google Analytics

1. Create a GA4 property at [analytics.google.com](https://analytics.google.com)
2. Copy the Measurement ID (G-XXXXXXXXXX)
3. Add to `.env.local`:
```env
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

**Tracked events:**
| Event | Trigger |
|-------|---------|
| `affiliate_click` | User clicks "Check Price 🔥" |
| `quiz_complete` | User finishes skin quiz |
| `quiz_product_click` | User buys from quiz recommendations |
| `chat_message` | User sends a chat message |
| `chat_product_click` | User buys from chat |
| `wishlist_add` | User saves a product |
| `category_click` | User clicks a category |
| `article_click` | User clicks a blog article |
| `ingredient_analyze` | User uses ingredient analyzer |
| `trending_product_click` | User clicks Top 5 product |

---

## 🚀 Phase 8: Deployment on Vercel

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Link project
vercel link

# 3. Add environment variables
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel env add ANTHROPIC_API_KEY
vercel env add VITE_GA_MEASUREMENT_ID

# 4. Deploy
vercel --prod
```

Or connect GitHub repo in [vercel.com/dashboard](https://vercel.com/dashboard) for auto-deploy on push.

**`vercel.json` (add to project root):**
```json
{
  "functions": {
    "api/chat.js": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" }
      ]
    }
  ]
}
```

---

## 📈 Revenue Optimization Checklist

- [ ] All products have Amazon + Sephora affiliate links
- [ ] `ANTHROPIC_API_KEY` is Vercel-only (not in frontend)
- [ ] Google Analytics is tracking affiliate clicks
- [ ] Admin email is set for the admin panel
- [ ] Supabase schema has been applied
- [ ] Google OAuth is configured in Supabase
- [ ] Rate limiting is active on `/api/chat`
- [ ] RLS is enabled on all Supabase tables

---

## 🔒 Security Summary

| Risk | Solution |
|------|---------|
| API key exposure | Routes through `/api/chat.js` — server only |
| Prompt injection | Input sanitized + max length enforced |
| Unlimited AI usage | Rate limiting: 20 req/min per IP |
| DB unauthorized writes | RLS policies on all tables |
| CORS abuse | Origin whitelist on `/api/chat.js` |

---

## 💡 Growth Roadmap (After Launch)

1. **Email capture** → Klaviyo/Mailchimp integration
2. **Review system** → Let users rate purchases
3. **Referral program** → Users earn for sharing links
4. **Subscription box** → Monthly curated products
5. **Brand partnerships** → Direct affiliate deals (20-30% commission)
6. **Influencer dashboard** → Track influencer-driven clicks

---

*Built with React + Supabase + Anthropic Claude + Vercel*
