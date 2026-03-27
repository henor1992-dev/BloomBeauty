/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║  IdealBeautyAI — Full Production Upgrade                     ║
 * ║  Phases 1–11: Backend · Auth · Affiliate · AI Sales ·        ║
 * ║  Quiz→Products · Admin · SEO · Deploy · Security ·           ║
 * ║  Conversion · Analytics                                      ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * SETUP:
 *   npm install @supabase/supabase-js
 *
 * ENV VARS (Vite: .env.local | Vercel: dashboard):
 *   VITE_SUPABASE_URL=https://xxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY=eyJhb...
 *   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
 *
 * API KEY — NEVER expose in frontend:
 *   ANTHROPIC_API_KEY=sk-ant-...   ← Vercel/server env only
 *
 * Phase 9 security: all AI calls go through /api/chat (see api/chat.js)
 */

// ─── IMPORTS ────────────────────────────────────────────────────────
import { useState, useEffect, useRef, useCallback } from "react";
// Uncomment when Supabase is configured:
// import { createClient } from "@supabase/supabase-js";

// ─── SUPABASE CLIENT ─────────────────────────────────────────────────
// TO ACTIVATE: See NEXT_STEPS.md — Step 1
// STEP 1: Run supabase-schema.sql in your Supabase SQL Editor
// STEP 2: Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local
// STEP 3: Install SDK → npm install @supabase/supabase-js
// STEP 4: Uncomment the import at top of file + the 3 lines below, then delete the null line
//
// import { createClient } from "@supabase/supabase-js";
// const supabase = createClient(
//   import.meta.env.VITE_SUPABASE_URL,
//   import.meta.env.VITE_SUPABASE_ANON_KEY
// );
const supabase = null; // ← DELETE THIS LINE once the above is uncommented

// ─── ANALYTICS HELPERS (Phase 11) ───────────────────────────────────
const GA_ID = typeof import !== "undefined"
  ? (globalThis.__VITE_GA_ID__ || "")
  : "";

function initGA() {
  if (!GA_ID) return;
  const s = document.createElement("script");
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  s.async = true;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
}

function trackEvent(name, params = {}) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", name, params);
  }
}

// ─── SUPABASE HELPERS (Phase 1 + 3) ─────────────────────────────────
async function dbFetchProducts() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("rating", { ascending: false });
  if (error) console.error("Products fetch error:", error);
  return data;
}

async function dbTrackClick(productId, userId, store) {
  if (!supabase) return;
  await supabase.from("clicks").insert({
    product_id: productId,
    user_id: userId || null,
    store,
    timestamp: new Date().toISOString(),
  });
}

async function dbSaveWishlist(userId, wishlist) {
  if (!supabase || !userId) return;
  await supabase
    .from("users")
    .update({ wishlist })
    .eq("id", userId);
}

async function dbLoadWishlist(userId) {
  if (!supabase || !userId) return null;
  const { data } = await supabase
    .from("users")
    .select("wishlist")
    .eq("id", userId)
    .single();
  return data?.wishlist || [];
}

async function dbUpsertUser(user, skinType) {
  if (!supabase) return;
  await supabase.from("users").upsert({
    id: user.id,
    email: user.email,
    skin_type: skinType,
    updated_at: new Date().toISOString(),
  });
}

// ─── SECURE API HELPER (Phase 9) ─────────────────────────────────────
// All AI calls route through /api/chat — API key NEVER exposed in frontend
async function callClaude(messages, system) {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, system }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    return d.text || "...";
  } catch (e) {
    // API key is server-side only (ANTHROPIC_API_KEY in Vercel env)
    // If /api/chat is unreachable, show a friendly error — never call Anthropic directly
    return "AI connection error. Please try again later.";
  }
}

// ─── STYLE INJECTION ─────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400;1,600&family=DM+Sans:wght@300;400;500;600&family=Heebo:wght@300;400;500;600;700&display=swap');

:root {
  --bg:#FDF6FA;--bg2:#F9ECF4;--bg3:#F3E0EF;
  --pink:#E8AACA;--rose:#C14B6A;--deep:#8B2442;
  --gold:#C9A040;--gold2:#E8CC85;--gold3:#FDF4D5;
  --dark:#1C0910;--text:#3A1525;--muted:#8A6074;
  --border:#EDD8E8;--white:#FFFFFF;
  --sh:rgba(139,36,66,.10);
  --success:#2D7D32;--warn:#B37400;--danger:#C62828;
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
.ba{min-height:100vh;background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif;font-size:15px}
.ba[dir="rtl"]{font-family:'Heebo',sans-serif}

/* NAV */
.nav{position:sticky;top:0;z-index:100;background:rgba(253,246,250,.93);backdrop-filter:blur(18px);border-bottom:1px solid var(--border);height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 2.5rem;gap:1rem}
.logo{font-family:'Cormorant Garamond',serif;font-size:1.6rem;font-weight:600;color:var(--deep);cursor:pointer;letter-spacing:.01em;white-space:nowrap}
.logo b{color:var(--gold)}
.nav-links{display:flex;gap:.2rem;align-items:center;flex:1;justify-content:center}
.nl{padding:.4rem .75rem;font-size:.78rem;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);cursor:pointer;border-radius:.5rem;border:none;background:transparent;transition:all .2s}
.nl:hover,.nl.act{color:var(--deep);background:var(--bg2)}
.nav-r{display:flex;align-items:center;gap:.6rem}
.qbtn{background:var(--deep);color:#fff;padding:.45rem 1.1rem;border-radius:2rem;font-size:.78rem;font-weight:600;letter-spacing:.06em;cursor:pointer;border:none;text-transform:uppercase;transition:all .2s;white-space:nowrap}
.qbtn:hover{background:var(--rose);transform:translateY(-1px)}
.lbtn{padding:.35rem .7rem;border-radius:1.5rem;font-size:.75rem;font-weight:600;cursor:pointer;border:1.5px solid var(--border);background:transparent;color:var(--muted);transition:all .2s;font-family:inherit}
.lbtn.act{background:var(--gold);color:#fff;border-color:var(--gold)}
.wbtn{position:relative;background:transparent;border:none;cursor:pointer;font-size:1.1rem;padding:.3rem;color:var(--rose)}
.wbadge{position:absolute;top:-4px;right:-4px;background:var(--rose);color:#fff;font-size:.6rem;font-weight:700;width:16px;height:16px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.user-av{width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--rose),var(--gold));display:flex;align-items:center;justify-content:center;color:#fff;font-size:.8rem;font-weight:700;cursor:pointer;border:none;flex-shrink:0}

/* HERO */
.hero{min-height:82vh;display:flex;align-items:center;padding:4rem 2.5rem;position:relative;overflow:hidden;background:linear-gradient(145deg,#FDF6FA 0%,#F9ECF4 50%,#FDF0F8 100%)}
.hero::before{content:'';position:absolute;top:-20%;right:-5%;width:55%;height:120%;background:radial-gradient(ellipse,rgba(201,160,64,.14) 0%,transparent 65%);pointer-events:none}
.hero::after{content:'';position:absolute;bottom:-20%;left:5%;width:45%;height:90%;background:radial-gradient(ellipse,rgba(193,75,106,.09) 0%,transparent 65%);pointer-events:none}
.hc{position:relative;z-index:2;max-width:580px}
.hbadge{display:inline-flex;align-items:center;gap:.4rem;background:var(--gold3);color:var(--gold);padding:.3rem 1rem;border-radius:2rem;font-size:.73rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:1.5rem;border:1px solid var(--gold2)}
.ht{font-family:'Cormorant Garamond',serif;font-size:clamp(2.6rem,5vw,4.2rem);line-height:1.12;color:var(--dark);margin-bottom:1.5rem;font-weight:600}
.ht em{color:var(--rose);font-style:italic}
.hs{font-size:1rem;line-height:1.75;color:var(--muted);margin-bottom:2.5rem;max-width:460px}
.hbtns{display:flex;gap:.8rem;flex-wrap:wrap;align-items:center}
.bp{background:var(--deep);color:#fff;padding:.8rem 1.8rem;border-radius:2rem;font-size:.88rem;font-weight:600;cursor:pointer;border:none;transition:all .3s;box-shadow:0 4px 18px rgba(139,36,66,.3);font-family:inherit}
.bp:hover{background:var(--rose);transform:translateY(-2px);box-shadow:0 8px 28px rgba(139,36,66,.35)}
.bs{background:transparent;color:var(--deep);padding:.8rem 1.8rem;border-radius:2rem;font-size:.88rem;font-weight:600;cursor:pointer;border:2px solid var(--rose);transition:all .3s;font-family:inherit}
.bs:hover{background:var(--deep);color:#fff}
.hvisual{position:absolute;right:3rem;top:50%;transform:translateY(-50%);width:38%;max-width:440px}
[dir="rtl"] .hvisual{right:auto;left:3rem}
.hring{width:100%;padding-top:100%;border-radius:50%;background:radial-gradient(circle,#FAE0EE 0%,#F3CBDD 40%,#EEB8CD 100%);position:relative;overflow:hidden}
.hring-emoji{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:min(7vw,5rem)}
.fc{position:absolute;background:#fff;border-radius:.9rem;padding:.6rem 1rem;box-shadow:0 6px 24px var(--sh);font-size:.78rem;display:flex;align-items:center;gap:.5rem;white-space:nowrap}
.fc1{top:12%;left:-14%;animation:flt 3s ease-in-out infinite}
.fc2{bottom:18%;right:-10%;animation:flt 3.2s ease-in-out infinite .8s}
.fc3{top:55%;left:-18%;animation:flt 2.8s ease-in-out infinite 1.4s}
.fc-dot{width:8px;height:8px;border-radius:50%;background:var(--rose)}
@keyframes flt{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}

/* STATS */
.stats{background:var(--dark);color:#fff;padding:2.5rem 2.5rem;display:grid;grid-template-columns:repeat(4,1fr);gap:1.5rem}
.sn{font-family:'Cormorant Garamond',serif;font-size:2rem;font-weight:600;color:var(--gold)}
.sl{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.5);margin-top:.2rem}

/* SECTION */
.sec{padding:4.5rem 2.5rem}
.sec-label{font-size:.73rem;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:var(--gold);margin-bottom:.6rem}
.sec-title{font-family:'Cormorant Garamond',serif;font-size:clamp(1.8rem,3vw,2.5rem);color:var(--dark);line-height:1.18;font-weight:600}
.sec-title em{color:var(--rose);font-style:italic}
.sec-sub{color:var(--muted);font-size:.93rem;line-height:1.65;margin-top:.6rem;max-width:520px}
.sec-hd{margin-bottom:2.5rem}

/* CATEGORY CARDS */
.catgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:1.2rem}
.catcard{border-radius:1.5rem;overflow:hidden;position:relative;cursor:pointer;height:260px;transition:transform .3s}
.catcard:hover{transform:translateY(-4px)}
.catcard:hover .cov{opacity:.7}
.catbg{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:4.5rem}
.catbg.mk{background:linear-gradient(135deg,#FFE4EE,#FFC0CE)}
.catbg.sk{background:linear-gradient(135deg,#E8F5E9,#C8E6C9)}
.catbg.hr{background:linear-gradient(135deg,#FFF3E0,#FFCC80)}
.cov{position:absolute;inset:0;background:linear-gradient(to top,rgba(28,9,16,.65) 0%,transparent 55%);transition:opacity .3s}
.catcon{position:absolute;bottom:1.4rem;left:1.4rem;right:1.4rem;color:#fff}
.catn{font-family:'Cormorant Garamond',serif;font-size:1.4rem;font-weight:600}
.catc{font-size:.75rem;opacity:.75;margin-top:.15rem}

/* PRODUCTS */
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1.2rem}
.pcard{background:#fff;border-radius:1.4rem;overflow:hidden;box-shadow:0 2px 12px var(--sh);transition:all .3s;cursor:pointer;position:relative}
.pcard:hover{transform:translateY(-4px);box-shadow:0 8px 28px var(--sh)}
.pimg{height:190px;display:flex;align-items:center;justify-content:center;font-size:3.8rem;position:relative}
.pbadge-wrap{position:absolute;top:.7rem;left:.7rem;display:flex;flex-direction:column;gap:.25rem;z-index:2}
[dir="rtl"] .pbadge-wrap{left:auto;right:.7rem}
.pbadge{background:var(--rose);color:#fff;padding:.18rem .55rem;border-radius:1rem;font-size:.62rem;font-weight:700;display:inline-block}
.pbadge.trend{background:linear-gradient(135deg,#FF6B35,#F7931E)}
.pbadge.hot{background:linear-gradient(135deg,#E91E63,#C2185B)}
.pbadge.new{background:linear-gradient(135deg,#4CAF50,#2E7D32)}
.pbadge.limited{background:linear-gradient(135deg,#9C27B0,#6A1B9A)}
.svbtn{position:absolute;top:.7rem;right:.7rem;width:30px;height:30px;border-radius:50%;background:#fff;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:.9rem;box-shadow:0 2px 8px rgba(0,0,0,.1);transition:all .2s;z-index:2}
[dir="rtl"] .svbtn{right:auto;left:.7rem}
.svbtn:hover{transform:scale(1.12)}
.svbtn.sv{background:var(--rose)}
.pinfo{padding:1.1rem}
.pbrand{font-size:.67rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
.pname{font-size:.9rem;font-weight:600;margin:.25rem 0;color:var(--dark);line-height:1.3}
.prat{display:flex;align-items:center;gap:.3rem;font-size:.75rem;color:var(--muted);margin:.3rem 0}
.stars{color:#F5A623;font-size:.75rem}
.pprice{font-size:.95rem;font-weight:700;color:var(--deep)}
.pfoot{display:flex;align-items:center;justify-content:space-between;margin-top:.7rem;gap:.4rem;flex-wrap:wrap}
.buybtn{background:linear-gradient(135deg,var(--deep),var(--rose));color:#fff;padding:.38rem .85rem;border-radius:1rem;font-size:.72rem;font-weight:700;cursor:pointer;border:none;transition:all .2s;font-family:inherit;white-space:nowrap}
.buybtn:hover{transform:translateY(-1px);box-shadow:0 4px 14px rgba(139,36,66,.35)}
.cmpbtn{background:transparent;color:var(--muted);padding:.38rem .6rem;border-radius:1rem;font-size:.7rem;font-weight:500;cursor:pointer;border:1px solid var(--border);transition:all .2s;font-family:inherit}
.cmpbtn:hover{border-color:var(--rose);color:var(--rose)}
.urgency-row{font-size:.67rem;color:var(--danger);font-weight:700;margin-top:.3rem;display:flex;align-items:center;gap:.25rem}

/* ARTICLES */
.agrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1.5rem}
.acard{background:#fff;border-radius:1.4rem;overflow:hidden;box-shadow:0 2px 12px var(--sh);transition:all .3s;cursor:pointer}
.acard:hover{transform:translateY(-4px)}
.aimg{height:185px;display:flex;align-items:center;justify-content:center;font-size:4rem}
.aimg.skin{background:linear-gradient(135deg,#FCE4EC,#F8BBD0)}
.aimg.makeup{background:linear-gradient(135deg,#FFF0F0,#FFCDD2)}
.aimg.hair{background:linear-gradient(135deg,#FFF8E1,#FFECB3)}
.aimg.trend{background:linear-gradient(135deg,#F3E5F5,#E1BEE7)}
.abody{padding:1.3rem}
.atag{display:inline-block;background:var(--bg2);color:var(--rose);padding:.18rem .6rem;border-radius:1rem;font-size:.67rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;margin-bottom:.6rem}
.atitle{font-family:'Cormorant Garamond',serif;font-size:1.05rem;font-weight:600;color:var(--dark);line-height:1.35;margin-bottom:.55rem}
.aex{font-size:.82rem;color:var(--muted);line-height:1.6}
.ameta{display:flex;align-items:center;justify-content:space-between;margin-top:.9rem;font-size:.72rem;color:var(--muted)}

/* FILTER / SEARCH */
.fbar{display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:1.8rem}
.chip{padding:.35rem .9rem;border-radius:2rem;border:1.5px solid var(--border);font-size:.77rem;font-weight:500;cursor:pointer;transition:all .2s;background:#fff;font-family:inherit;color:var(--muted)}
.chip:hover,.chip.act{background:var(--deep);color:#fff;border-color:var(--deep)}
.sbox{position:relative;margin-bottom:1.8rem}
.sinput{width:100%;padding:.8rem 1.1rem .8rem 2.8rem;border-radius:2rem;border:1.5px solid var(--border);font-size:.88rem;font-family:inherit;outline:none;transition:border-color .2s;background:#fff}
[dir="rtl"] .sinput{padding:.8rem 2.8rem .8rem 1.1rem}
.sinput:focus{border-color:var(--rose)}
.sico{position:absolute;left:1rem;top:50%;transform:translateY(-50%);color:var(--muted);font-size:.9rem;pointer-events:none}
[dir="rtl"] .sico{left:auto;right:1rem}

/* QUIZ MODAL */
.qover{position:fixed;inset:0;z-index:200;background:rgba(28,9,16,.5);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:1.5rem}
.qmod{background:#fff;border-radius:2rem;padding:2.5rem;max-width:600px;width:100%;max-height:90vh;overflow-y:auto}
.qprog{height:4px;background:var(--border);border-radius:2px;margin-bottom:2rem;overflow:hidden}
.qbar{height:100%;background:linear-gradient(90deg,var(--rose),var(--gold));border-radius:2px;transition:width .4s ease}
.qstep{font-size:.72rem;font-weight:700;color:var(--gold);letter-spacing:.12em;text-transform:uppercase;margin-bottom:.4rem}
.qq{font-family:'Cormorant Garamond',serif;font-size:1.55rem;font-weight:600;color:var(--dark);line-height:1.3;margin-bottom:1.4rem}
.qopts{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-bottom:1.5rem}
.qopt{padding:.9rem;border-radius:1rem;border:1.5px solid var(--border);cursor:pointer;text-align:center;transition:all .2s;font-size:.85rem;font-weight:500;font-family:inherit;background:#fff;color:var(--text)}
.qopt:hover{border-color:var(--rose);background:var(--bg2)}
.qopt.sel{border-color:var(--rose);background:var(--bg2);color:var(--deep)}
.qopt-e{font-size:1.7rem;display:block;margin-bottom:.3rem}
.qnav{display:flex;justify-content:space-between;align-items:center;margin-top:1.2rem}
.qback{background:transparent;color:var(--muted);border:1.5px solid var(--border);padding:.55rem 1.2rem;border-radius:2rem;font-size:.82rem;font-weight:600;cursor:pointer;font-family:inherit;transition:all .2s}
.qback:hover{border-color:var(--muted)}
.qnext{background:var(--deep);color:#fff;border:none;padding:.55rem 1.5rem;border-radius:2rem;font-size:.82rem;font-weight:600;cursor:pointer;font-family:inherit;transition:all .2s}
.qnext:hover:not(:disabled){background:var(--rose);transform:translateY(-1px)}
.qnext:disabled{opacity:.45;cursor:not-allowed}
.ai-res{background:linear-gradient(135deg,#FFF9FB,#FEF0F5);border:1.5px solid var(--border);border-radius:1.1rem;padding:1.4rem;font-size:.85rem;line-height:1.75;color:var(--text);white-space:pre-wrap;margin-top:1rem}
.close-x{position:absolute;top:1.2rem;right:1.2rem;background:transparent;border:none;cursor:pointer;font-size:1.2rem;color:var(--muted);padding:.3rem}
[dir="rtl"] .close-x{right:auto;left:1.2rem}

/* QUIZ PRODUCT RESULTS (Phase 5) */
.quiz-match-title{font-size:.75rem;font-weight:700;color:var(--gold);letter-spacing:.12em;text-transform:uppercase;margin:1.5rem 0 .8rem}
.quiz-match-grid{display:grid;grid-template-columns:1fr 1fr;gap:.7rem}
.qprod{background:var(--bg);border-radius:1rem;padding:.85rem;border:1px solid var(--border);cursor:pointer;transition:all .2s;text-align:center}
.qprod:hover{border-color:var(--rose);background:var(--bg2);transform:translateY(-2px)}
.qprod-emoji{font-size:1.8rem;margin-bottom:.3rem}
.qprod-name{font-size:.75rem;font-weight:600;color:var(--dark);line-height:1.25;margin-bottom:.2rem}
.qprod-price{font-size:.7rem;color:var(--rose);font-weight:700}
.qprod-buy{width:100%;margin-top:.5rem;background:var(--deep);color:#fff;padding:.35rem;border-radius:.6rem;font-size:.68rem;font-weight:600;border:none;cursor:pointer;font-family:inherit;transition:background .2s}
.qprod-buy:hover{background:var(--rose)}

/* CHAT */
.cfab{position:fixed;bottom:1.8rem;right:1.8rem;z-index:150;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--deep),var(--rose));border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1.4rem;box-shadow:0 4px 18px rgba(139,36,66,.4);transition:all .3s}
[dir="rtl"] .cfab{right:auto;left:1.8rem}
.cfab:hover{transform:scale(1.08)}
.cwin{position:fixed;bottom:5rem;right:1.8rem;z-index:150;width:360px;height:500px;background:#fff;border-radius:1.4rem;box-shadow:0 8px 40px rgba(0,0,0,.15);display:flex;flex-direction:column;overflow:hidden;animation:slu .28s ease}
[dir="rtl"] .cwin{right:auto;left:1.8rem}
@keyframes slu{from{opacity:0;transform:translateY(15px)}to{opacity:1;transform:translateY(0)}}
.chd{background:linear-gradient(135deg,var(--deep),var(--rose));padding:.9rem 1.1rem;display:flex;align-items:center;gap:.7rem;color:#fff}
.cav{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:1rem}
.ctit{font-weight:600;font-size:.86rem}
.csub{font-size:.68rem;opacity:.8}
.cclose{margin-left:auto;background:transparent;border:none;cursor:pointer;font-size:1.1rem;color:rgba(255,255,255,.7);padding:.2rem}
[dir="rtl"] .cclose{margin-left:0;margin-right:auto}
.cmsgs{flex:1;overflow-y:auto;padding:.9rem;display:flex;flex-direction:column;gap:.7rem}
.msg{max-width:85%;padding:.6rem .9rem;border-radius:.9rem;font-size:.82rem;line-height:1.5}
.mbot{background:var(--bg2);color:var(--text);border-radius:.3rem .9rem .9rem .9rem;align-self:flex-start}
.musr{background:var(--deep);color:#fff;border-radius:.9rem .9rem .3rem .9rem;align-self:flex-end}
.cinp{padding:.8rem;border-top:1px solid var(--border);display:flex;gap:.5rem}
.ci{flex:1;padding:.5rem .9rem;border-radius:1.3rem;border:1.5px solid var(--border);font-size:.82rem;outline:none;font-family:inherit;transition:border-color .2s}
.ci:focus{border-color:var(--rose)}
.csend{width:36px;height:36px;border-radius:50%;background:var(--deep);color:#fff;border:none;cursor:pointer;font-size:.9rem;display:flex;align-items:center;justify-content:center;transition:all .2s}
.csend:hover{background:var(--rose)}
.ldots{display:flex;gap:.25rem;padding:.3rem .2rem}
.ldots span{width:5px;height:5px;border-radius:50%;background:var(--rose);animation:ldp 1.2s ease-in-out infinite}
.ldots span:nth-child(2){animation-delay:.2s}
.ldots span:nth-child(3){animation-delay:.4s}
@keyframes ldp{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}

/* CHAT PRODUCT RECS (Phase 4) */
.chat-precs{display:flex;flex-direction:column;gap:.45rem;margin-top:.5rem}
.chat-pc{background:#fff;border:1px solid var(--border);border-radius:.75rem;padding:.6rem;display:flex;gap:.55rem;align-items:center;cursor:pointer;transition:all .2s}
.chat-pc:hover{border-color:var(--rose);background:var(--bg2)}
.chat-pe{width:38px;height:38px;border-radius:.5rem;display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0}
.chat-pi{flex:1;min-width:0}
.chat-pn{font-size:.73rem;font-weight:600;color:var(--dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chat-pp{font-size:.68rem;color:var(--rose);font-weight:700}
.chat-pb{background:var(--deep);color:#fff;padding:.22rem .55rem;border-radius:.5rem;font-size:.62rem;font-weight:600;border:none;cursor:pointer;white-space:nowrap;flex-shrink:0}

/* COMPARE PRICES MODAL (Phase 3) */
.cp-over{position:fixed;inset:0;z-index:250;background:rgba(28,9,16,.55);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:1.5rem}
.cp-mod{background:#fff;border-radius:1.8rem;padding:2rem;max-width:400px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.2)}
.cp-close{float:right;background:transparent;border:none;cursor:pointer;font-size:1.1rem;color:var(--muted)}
.cp-title{font-family:'Cormorant Garamond',serif;font-size:1.3rem;font-weight:600;color:var(--dark);margin-bottom:.3rem}
.cp-pname{font-size:.82rem;color:var(--muted);margin-bottom:1.2rem}
.cp-store{display:flex;align-items:center;justify-content:space-between;padding:.9rem 1rem;border-radius:.9rem;border:1.5px solid var(--border);margin-bottom:.6rem;cursor:pointer;transition:all .2s;text-decoration:none}
.cp-store:hover{border-color:var(--rose);background:var(--bg2);transform:translateX(3px)}
.cp-sl{display:flex;align-items:center;gap:.6rem}
.cp-sico{font-size:1.2rem}
.cp-sname{font-weight:600;font-size:.88rem;color:var(--dark)}
.cp-sprice{font-weight:700;color:var(--deep);font-size:.92rem}
.cp-arrow{color:var(--rose);font-size:.9rem}

/* AUTH MODAL (Phase 2) */
.auth-over{position:fixed;inset:0;z-index:300;background:rgba(28,9,16,.65);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;padding:1.5rem}
.auth-mod{background:#fff;border-radius:2rem;padding:2.5rem;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.2);position:relative}
.auth-logo{font-family:'Cormorant Garamond',serif;font-size:2rem;font-weight:600;color:var(--deep);margin-bottom:.3rem}
.auth-logo b{color:var(--gold)}
.auth-tagline{color:var(--muted);font-size:.82rem;margin-bottom:2rem;line-height:1.6}
.goog-btn{display:flex;align-items:center;justify-content:center;gap:.7rem;width:100%;padding:.8rem;border-radius:1rem;border:1.5px solid var(--border);background:#fff;cursor:pointer;font-size:.88rem;font-weight:500;font-family:inherit;transition:all .2s;margin-bottom:1.2rem}
.goog-btn:hover{border-color:#4285F4;background:#F8F9FF;box-shadow:0 2px 12px rgba(66,133,244,.15)}
.goog-ico{width:18px;height:18px}
.auth-or{color:var(--muted);font-size:.75rem;margin-bottom:1rem;position:relative;display:flex;align-items:center;gap:.8rem}
.auth-or::before,.auth-or::after{content:'';flex:1;height:1px;background:var(--border)}
.auth-ei{width:100%;padding:.75rem 1rem;border-radius:.9rem;border:1.5px solid var(--border);font-size:.88rem;font-family:inherit;outline:none;margin-bottom:.7rem;text-align:start}
.auth-ei:focus{border-color:var(--rose)}
.auth-skip{background:transparent;border:none;color:var(--muted);font-size:.78rem;cursor:pointer;margin-top:.8rem;font-family:inherit;text-decoration:underline}

/* TRENDING NOW (Phase 10) */
.trending-sec{background:linear-gradient(135deg,#1C0910 0%,#3A1525 100%);padding:4rem 2.5rem;color:#fff}
.trending-hd{display:flex;align-items:baseline;gap:.8rem;margin-bottom:2rem}
.trending-lbl{font-size:.73rem;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:var(--gold)}
.trending-title{font-family:'Cormorant Garamond',serif;font-size:clamp(1.6rem,2.5vw,2.2rem);color:#fff;font-weight:600}
.trend-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1rem}
.top5c{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:1.2rem;padding:1.2rem;display:flex;align-items:center;gap:1rem;transition:all .2s;cursor:pointer}
.top5c:hover{background:rgba(255,255,255,.1);transform:translateY(-2px);border-color:rgba(201,160,64,.4)}
.top5rank{font-family:'Cormorant Garamond',serif;font-size:1.8rem;color:var(--gold);font-weight:600;min-width:2rem;text-align:center}
.top5emoji{font-size:2rem}
.top5info{flex:1;min-width:0}
.top5name{font-size:.82rem;font-weight:600;color:#fff;line-height:1.3}
.top5brand{font-size:.7rem;color:var(--gold);opacity:.8;margin-top:.15rem}
.top5price{font-size:.72rem;color:rgba(255,255,255,.6);margin-top:.1rem}

/* ANALYZER */
.abox{background:#fff;border-radius:1.4rem;padding:1.8rem;box-shadow:0 2px 20px var(--sh)}
.atxt{width:100%;padding:.9rem;border-radius:.9rem;border:1.5px solid var(--border);font-size:.85rem;font-family:inherit;resize:vertical;outline:none;transition:border-color .2s;min-height:100px}
.atxt:focus{border-color:var(--rose)}

/* WISHLIST EMPTY */
.wempty{text-align:center;padding:4rem 2rem;color:var(--muted)}
.wempty-e{font-size:3.5rem;margin-bottom:1rem}
.wempty-t{font-family:'Cormorant Garamond',serif;font-size:1.4rem;color:var(--dark);margin-bottom:.5rem}

/* PROMO BAND */
.promo{background:linear-gradient(135deg,var(--deep),var(--rose));color:#fff;padding:3.5rem 2.5rem;text-align:center;position:relative;overflow:hidden}
.promo::before{content:'✦';position:absolute;font-size:8rem;opacity:.06;top:-1rem;left:2rem}
.promo::after{content:'✦';position:absolute;font-size:8rem;opacity:.06;bottom:-2rem;right:2rem}
.promo-t{font-family:'Cormorant Garamond',serif;font-size:clamp(1.6rem,3vw,2.2rem);font-weight:600;margin-bottom:.8rem}
.promo-s{font-size:.9rem;opacity:.85;margin-bottom:1.8rem}
.promo-btn{background:#fff;color:var(--deep);padding:.75rem 2rem;border-radius:2rem;font-size:.88rem;font-weight:600;cursor:pointer;border:none;transition:all .3s;font-family:inherit}
.promo-btn:hover{background:var(--gold3);transform:translateY(-2px)}

/* ADMIN PANEL (Phase 6) */
.admin-hd{background:linear-gradient(135deg,var(--dark),#3A1525);color:#fff;padding:1.2rem 2.5rem;display:flex;align-items:center;gap:.8rem;font-size:.85rem;font-weight:500}
.admin-badge{background:var(--gold);color:var(--dark);padding:.2rem .7rem;border-radius:1rem;font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.admin-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;padding:2rem 2.5rem}
.admin-card{background:#fff;border-radius:1.2rem;padding:1.5rem;box-shadow:0 2px 16px var(--sh)}
.admin-card-title{font-weight:700;font-size:.85rem;color:var(--dark);margin-bottom:1rem;display:flex;align-items:center;gap:.4rem}
.af{width:100%;padding:.6rem .85rem;border:1.5px solid var(--border);border-radius:.7rem;font-size:.83rem;font-family:inherit;outline:none;margin-bottom:.6rem;transition:border-color .2s;background:#fff}
.af:focus{border-color:var(--rose)}
.af-row{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.as-btn{background:var(--deep);color:#fff;padding:.5rem 1.2rem;border-radius:.8rem;font-size:.8rem;font-weight:600;border:none;cursor:pointer;font-family:inherit;transition:all .2s}
.as-btn:hover{background:var(--rose)}
.admin-plist{max-height:320px;overflow-y:auto}
.admin-prow{display:flex;align-items:center;justify-content:space-between;padding:.7rem 0;border-bottom:1px solid var(--border);font-size:.82rem}
.admin-prow:last-child{border-bottom:none}
.admin-edit{background:transparent;border:1px solid var(--border);padding:.2rem .6rem;border-radius:.5rem;font-size:.72rem;cursor:pointer;font-family:inherit;transition:all .2s}
.admin-edit:hover{border-color:var(--rose);color:var(--rose)}

/* TOAST NOTIFICATION */
.toast{position:fixed;bottom:2rem;left:50%;transform:translateX(-50%);background:var(--dark);color:#fff;padding:.7rem 1.5rem;border-radius:2rem;font-size:.82rem;font-weight:500;z-index:400;animation:toastin .3s ease,toastout .3s ease 2.2s forwards;white-space:nowrap;pointer-events:none}
@keyframes toastin{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
@keyframes toastout{from{opacity:1}to{opacity:0}}

/* INGREDIENT RESULT COLORS */
.ing-good{color:#2D7D32;background:#E8F5E9;border-radius:.35rem;padding:.1rem .35rem}
.ing-warn{color:#B37400;background:#FFF8E1;border-radius:.35rem;padding:.1rem .35rem}
.ing-bad{color:#C62828;background:#FFEBEE;border-radius:.35rem;padding:.1rem .35rem}

/* FOOTER */
.foot{background:var(--dark);color:rgba(255,255,255,.55);padding:2.5rem 2.5rem;display:flex;align-items:center;justify-content:space-between;font-size:.78rem;flex-wrap:wrap;gap:.5rem}
.foot-logo{font-family:'Cormorant Garamond',serif;font-size:1.3rem;font-weight:600;color:#fff}
.foot-logo b{color:var(--gold)}
.foot-links{display:flex;gap:1.2rem}
.foot-link{color:rgba(255,255,255,.45);cursor:pointer;transition:color .2s}
.foot-link:hover{color:var(--gold)}

/* RESPONSIVE */
@media(max-width:768px){
  .nav{padding:0 1rem}.nav-links{display:none}.hvisual{display:none}
  .hero{padding:2.5rem 1rem;min-height:65vh}.sec{padding:3rem 1rem}
  .catgrid{grid-template-columns:1fr}.stats{grid-template-columns:1fr 1fr;padding:2rem 1rem}
  .cwin{width:calc(100vw - 2rem);right:1rem}
  [dir="rtl"] .cwin{left:1rem;right:auto}
  .admin-grid{grid-template-columns:1fr}
  .quiz-match-grid{grid-template-columns:1fr 1fr}
  .trending-sec{padding:3rem 1rem}
  .trend-grid{grid-template-columns:1fr 1fr}
}
`;

// ─── TRANSLATIONS ─────────────────────────────────────────────────────
const T = {
  he: {
    logo:"בלוֹם",logo_sub:"beauty",
    home:"בית",makeup:"איפור",skincare:"טיפוח עור",hair:"שיער",blog:"בלוג",wishlist:"המועדפים",admin:"ניהול",
    quiz_btn:"בדיקת עור",
    hero_badge:"✦ פלטפורמת יופי AI דו-לשונית",
    h1:"היופי שלך,",h2:"מותאם",h3:"בדיוק לך",
    hsub:"גלי את שגרת הטיפוח המושלמת שלך עם AI. המלצות מותאמות אישית, עצות מומחה, ומוצרים שנבחרו במיוחד עבורך.",
    hcta:"קחי את הבדיקה",hcta2:"גלי מוצרים",
    fc1:"✨ AI מנתח את עורך",fc2:"💝 מותאם אישית",fc3:"🌸 1,247 הצלחות היום",
    stats_title:"המספרים שלנו",
    s1n:"500+",s1l:"מוצרים",s2n:"50K+",s2l:"משתמשות",s3n:"4.9★",s3l:"דירוג",s4n:"100%",s4l:"מותאם אישית",
    cat_label:"קטגוריות",cat_title:"מה מעניין אותך",
    mk_label:"איפור",sk_label:"טיפוח עור",hr_label:"שיער",
    mk_c:"200+ מוצרים",sk_c:"180+ מוצרים",hr_c:"120+ מוצרים",
    prod_label:"מומלצים",prod_title:"המוצרים הכי אהובים",
    art_label:"קראי והתעשרי",art_title:"מדריכים ומאמרים",
    trending_label:"🔥 טרנדים",trending_title:"Top 5 — הכי חם עכשיו",
    promo_t:"גלי את הפוטנציאל של עורך",
    promo_s:"AI מנתח את פרופיל עורך ובונה שגרה מושלמת בשבילך",
    promo_btn:"התחילי בחינם",
    ing_title:"מנתח רכיבים AI",
    ing_sub:"הדביקי רשימת רכיבים ממוצר — הבינה המלאכותית תחשוף מה טוב לעורך ומה לא",
    ing_ph:"הדביקי רכיבים כאן... (Water, Glycerin, Niacinamide, Retinol...)",
    ing_btn:"נתח רכיבים",
    q_title:"בדיקת עור מותאמת אישית",
    q1:"מה סוג העור שלך?",q1o:[["🌊","עור רגיל"],["🌵","עור יבש"],["💧","עור שמן"],["🌿","עור מעורב"],["🌹","עור רגיש"]],
    q2:"מה הדאגה העיקרית שלך?",q2o:[["🌸","קמטים ועייפות"],["🌟","ברק וזוהר"],["🔴","אקנה ובעיות"],["🫧","לחות ויובש"]],
    q3:"מה התקציב שלך לשגרה חודשית?",q3o:[["💚","חסכוני (עד ₪100)"],["💛","בינוני (₪100-₪300)"],["🧡","פרימיום (₪300+)"]],
    q4:"מה הגיל שלך?",q4o:[["🌱","18-25"],["🌺","26-35"],["🌸","36-45"],["🌟","45+"]],
    qnxt:"הבא",qbck:"חזרה",qfin:"קבלי המלצות AI",
    qload:"✨ הבינה המלאכותית מנתחת את הפרופיל שלך...",
    q_rtitle:"השגרה המותאמת שלך",
    q_matched:"🛍 מוצרים מומלצים עבורך",
    save:"שמור",saved:"❤️",buy:"בדקי מחיר 🔥",compare:"השוואת מחירים",read:"קרא עוד",
    shop_mk_t:"איפור",shop_sk_t:"טיפוח עור",shop_hr_t:"שיער",
    filter_all:"הכל",filter_face:"פנים",filter_eyes:"עיניים",filter_lips:"שפתיים",filter_hair:"שיער",
    search_ph:"חפשי מוצרים...",
    blog_t:"בלוג יופי",
    chat_title:"יועצת יופי AI",chat_sub:"מחוברת",
    chat_greet:"שלום! אני יועצת היופי שלך 💄 ספרי לי על העור שלך ואמליץ על המוצרים הכי מתאימים לך!",
    chat_ph:"שאלי אותי על מוצרים...",
    we_title:"הרשימה שלך ריקה",we_sub:"גלי מוצרים ולחצי על הלב כדי לשמור אותם",
    footer_copy:"© 2026 בלום Beauty. כל הזכויות שמורות.",
    login:"התחברי",logout:"התנתקי",
    limited:"נותרו רק 3!",trending_badge:"🔥 טרנד",
    cp_title:"השוואת מחירים",
    cp_amazon:"Amazon",cp_sephora:"Sephora",cp_walmart:"Walmart",
    auth_tag:"גלי את היופי שלך עם AI",
    auth_google:"המשיכי עם Google",auth_email:"המשיכי עם אימייל",auth_or:"או",
    auth_skip:"המשיכי ללא התחברות",
    added_wish:"❤️ נוסף למועדפים",
  },
  en: {
    logo:"Bloom",logo_sub:"beauty",
    home:"Home",makeup:"Makeup",skincare:"Skincare",hair:"Hair",blog:"Blog",wishlist:"Wishlist",admin:"Admin",
    quiz_btn:"Skin Quiz",
    hero_badge:"✦ Bilingual AI Beauty Platform",
    h1:"Your Beauty,",h2:"Personalized",h3:"Just For You",
    hsub:"Discover your perfect skincare routine with AI. Personalized recommendations, expert tips, and products chosen just for you.",
    hcta:"Take the Quiz",hcta2:"Explore Products",
    fc1:"✨ AI analyzing your skin",fc2:"💝 Fully personalized",fc3:"🌸 1,247 successes today",
    stats_title:"Our Numbers",
    s1n:"500+",s1l:"Products",s2n:"50K+",s2l:"Users",s3n:"4.9★",s3l:"Rating",s4n:"100%",s4l:"Personalized",
    cat_label:"Categories",cat_title:"What Interests You",
    mk_label:"Makeup",sk_label:"Skincare",hr_label:"Hair",
    mk_c:"200+ products",sk_c:"180+ products",hr_c:"120+ products",
    prod_label:"Recommended",prod_title:"Most Loved Products",
    art_label:"Read & Learn",art_title:"Guides & Articles",
    trending_label:"🔥 Trending",trending_title:"Top 5 — Hottest Right Now",
    promo_t:"Unlock Your Skin's Potential",
    promo_s:"AI analyzes your skin profile and builds a perfect routine for you",
    promo_btn:"Start Free",
    ing_title:"AI Ingredient Analyzer",
    ing_sub:"Paste an ingredient list from any product — AI will reveal what's good and what to avoid",
    ing_ph:"Paste ingredients here... (Water, Glycerin, Niacinamide, Retinol...)",
    ing_btn:"Analyze Ingredients",
    q_title:"Personalized Skin Quiz",
    q1:"What is your skin type?",q1o:[["🌊","Normal skin"],["🌵","Dry skin"],["💧","Oily skin"],["🌿","Combination"],["🌹","Sensitive skin"]],
    q2:"What is your main concern?",q2o:[["🌸","Wrinkles & fatigue"],["🌟","Glow & radiance"],["🔴","Acne & breakouts"],["🫧","Hydration & dryness"]],
    q3:"What is your monthly routine budget?",q3o:[["💚","Budget (under $30)"],["💛","Mid-range ($30–$80)"],["🧡","Premium ($80+)"]],
    q4:"What is your age range?",q4o:[["🌱","18–25"],["🌺","26–35"],["🌸","36–45"],["🌟","45+"]],
    qnxt:"Next",qbck:"Back",qfin:"Get AI Recommendations",
    qload:"✨ AI is analyzing your profile...",
    q_rtitle:"Your Personalized Routine",
    q_matched:"🛍 Recommended Products For You",
    save:"Save",saved:"❤️",buy:"Check Price 🔥",compare:"Compare Prices",read:"Read More",
    shop_mk_t:"Makeup",shop_sk_t:"Skincare",shop_hr_t:"Hair",
    filter_all:"All",filter_face:"Face",filter_eyes:"Eyes",filter_lips:"Lips",filter_hair:"Hair",
    search_ph:"Search products...",
    blog_t:"Beauty Blog",
    chat_title:"AI Beauty Advisor",chat_sub:"Online now",
    chat_greet:"Hi! I'm your AI beauty advisor 💄 Tell me about your skin and I'll recommend the perfect products for you!",
    chat_ph:"Ask about products...",
    we_title:"Your wishlist is empty",we_sub:"Browse products and tap the heart to save them",
    footer_copy:"© 2026 Bloom Beauty. All rights reserved.",
    login:"Sign In",logout:"Sign Out",
    limited:"Only 3 left!",trending_badge:"🔥 Trending",
    cp_title:"Compare Prices",
    cp_amazon:"Amazon",cp_sephora:"Sephora",cp_walmart:"Walmart",
    auth_tag:"Discover your beauty with AI",
    auth_google:"Continue with Google",auth_email:"Continue with Email",auth_or:"or",
    auth_skip:"Continue without signing in",
    added_wish:"❤️ Added to wishlist",
  },
};

// ─── PRODUCTS DATA (Phase 1: DB schema + static fallback) ────────────
// In production, these come from Supabase "products" table (see schema.sql)
// Each product has: amazon_link, sephora_link, walmart_link for Phase 3
const PRODUCTS = [
  {id:1,brand:"Charlotte Tilbury",name:"Pillow Talk Lipstick",nameHe:"שפתון פילו טוק",cat:"makeup",price:"$37",pil:"₪149",emoji:"💄",bg:"#FFE4EE",rating:4.9,rev:89420,badge:"Best Seller",tags:["makeup","lips"],
   amazon_link:"https://amazon.com/dp/B07L2CVKLS",sephora_link:"https://sephora.com/product/pillow-talk",walmart_link:"",urgency:"trending"},
  {id:2,brand:"Drunk Elephant",name:"C-Firma Day Serum",nameHe:"סרום ויטמין C",cat:"skincare",price:"$90",pil:"₪349",emoji:"✨",bg:"#FFF9C4",rating:4.8,rev:52300,badge:"Top Rated",tags:["skincare","face","glow"],
   amazon_link:"https://amazon.com/dp/B01LZXHXSZ",sephora_link:"https://sephora.com/product/c-firma",walmart_link:"",urgency:"hot"},
  {id:3,brand:"The Ordinary",name:"Hyaluronic Acid 2%",nameHe:"חומצה היאלורונית 2%",cat:"skincare",price:"$12",pil:"₪45",emoji:"💧",bg:"#E3F2FD",rating:4.7,rev:128500,badge:"",tags:["skincare","face","hydration"],
   amazon_link:"https://amazon.com/dp/B07N54KPDJ",sephora_link:"https://sephora.com/product/hyaluronic-acid",walmart_link:"https://walmart.com/ip/285643123",urgency:"new"},
  {id:4,brand:"NARS",name:"Radiant Creamy Concealer",nameHe:"קונסילר קרמי",cat:"makeup",price:"$32",pil:"₪129",emoji:"🌟",bg:"#FFF3E0",rating:4.8,rev:67890,badge:"Award Winner",tags:["makeup","face"],
   amazon_link:"https://amazon.com/dp/B079JQJVX7",sephora_link:"https://sephora.com/product/radiant-creamy-concealer",walmart_link:"",urgency:""},
  {id:5,brand:"Olaplex",name:"No.3 Hair Perfector",nameHe:"מחזק שיער No.3",cat:"hair",price:"$30",pil:"₪115",emoji:"💆",bg:"#F3E5F5",rating:4.7,rev:95600,badge:"Cult Favorite",tags:["hair","treatment"],
   amazon_link:"https://amazon.com/dp/B01J94H4C6",sephora_link:"https://sephora.com/product/no-3-hair-perfector",walmart_link:"https://walmart.com/ip/495273891",urgency:"trending"},
  {id:6,brand:"Estée Lauder",name:"Advanced Night Repair",nameHe:"תיקון לילה מתקדם",cat:"skincare",price:"$115",pil:"₪429",emoji:"🌙",bg:"#E8EAF6",rating:4.9,rev:41200,badge:"Iconic",tags:["skincare","face","anti-aging"],
   amazon_link:"https://amazon.com/dp/B000N9ZWDC",sephora_link:"https://sephora.com/product/advanced-night-repair",walmart_link:"",urgency:"limited"},
  {id:7,brand:"Rare Beauty",name:"Soft Pinch Blush",nameHe:"סומק רך",cat:"makeup",price:"$25",pil:"₪95",emoji:"🌸",bg:"#FCE4EC",rating:4.8,rev:76300,badge:"Trending",tags:["makeup","face"],
   amazon_link:"https://amazon.com/dp/B08L3VGRXF",sephora_link:"https://sephora.com/product/soft-pinch-blush",walmart_link:"",urgency:"hot"},
  {id:8,brand:"Dyson",name:"Supersonic Hair Dryer",nameHe:"מייבש שיער סופרסוניק",cat:"hair",price:"$430",pil:"₪1,690",emoji:"🌀",bg:"#E8F5E9",rating:4.9,rev:31500,badge:"Premium",tags:["hair","tools"],
   amazon_link:"https://amazon.com/dp/B01N35P8PB",sephora_link:"https://sephora.com/product/supersonic-hair-dryer",walmart_link:"",urgency:""},
  {id:9,brand:"MAC",name:"Studio Fix Foundation",nameHe:"פאודציה סטודיו פיקס",cat:"makeup",price:"$46",pil:"₪179",emoji:"💫",bg:"#FFF8E1",rating:4.6,rev:44100,badge:"",tags:["makeup","face"],
   amazon_link:"https://amazon.com/dp/B00C2VQMV2",sephora_link:"https://sephora.com/product/studio-fix-fluid",walmart_link:"https://walmart.com/ip/123456789",urgency:""},
  {id:10,brand:"La Mer",name:"Crème de la Mer",nameHe:"קרם דה לה מר",cat:"skincare",price:"$195",pil:"₪749",emoji:"🏔️",bg:"#E0F7FA",rating:4.9,rev:28900,badge:"Luxury",tags:["skincare","face","luxury"],
   amazon_link:"https://amazon.com/dp/B00DNRTAUU",sephora_link:"https://sephora.com/product/creme-de-la-mer",walmart_link:"",urgency:"limited"},
  {id:11,brand:"Fenty Beauty",name:"Gloss Bomb Universal Lip",nameHe:"גלוס יוניברסל",cat:"makeup",price:"$22",pil:"₪85",emoji:"💋",bg:"#FFE4EE",rating:4.7,rev:56700,badge:"Fan Fave",tags:["makeup","lips"],
   amazon_link:"https://amazon.com/dp/B07BFYLMVS",sephora_link:"https://sephora.com/product/gloss-bomb",walmart_link:"https://walmart.com/ip/987654321",urgency:"trending"},
  {id:12,brand:"CeraVe",name:"Hydrating Facial Cleanser",nameHe:"סבון פנים מלחלח",cat:"skincare",price:"$15",pil:"₪65",emoji:"🫧",bg:"#E3F2FD",rating:4.6,rev:214500,badge:"Derm Pick",tags:["skincare","face","sensitive"],
   amazon_link:"https://amazon.com/dp/B00Q1DBRQC",sephora_link:"https://sephora.com/product/hydrating-cleanser",walmart_link:"https://walmart.com/ip/112233445",urgency:"new"},
];

const ADMIN_EMAIL = "admin@bloombeauty.com"; // Phase 6

const ARTICLES = {
  he:[
    {id:1,title:"10 מוצרי הטיפוח הטובים ביותר לעור יבש ב-2026",excerpt:"גלי את הסודות לעור לח ומוזהב עם המוצרים שכולם מדברים עליהם השנה.",tag:"טיפוח עור",imgCls:"skin",emoji:"✨",time:"5 דק׳",cat:"skincare",seoSlug:"best-skincare-dry-skin-2026"},
    {id:2,title:"טרנדי האיפור הגדולים לאביב-קיץ 2026",excerpt:"מ-Glass Skin ועד שפתיים בצבעים עזים — המדריך השלם לאיפור עכשווי.",tag:"טרנדים",imgCls:"makeup",emoji:"💄",time:"7 דק׳",cat:"makeup",seoSlug:"makeup-trends-spring-2026"},
    {id:3,title:"מדריך טיפוח שיער: שגרה שבועית שתשנה הכל",excerpt:"עצות מקצועיות שישאירו את שיערך חלק, מבריק וחזק.",tag:"שיער",imgCls:"hair",emoji:"💆",time:"6 דק׳",cat:"hair",seoSlug:"hair-care-weekly-routine"},
    {id:4,title:"רכיבים שכדאי לדעת: מה באמת עובד לעורך",excerpt:"מרטינול ועד ויטמין C — המדריך המלא לרכיבים הפעילים.",tag:"מדע היופי",imgCls:"trend",emoji:"🔬",time:"8 דק׳",cat:"skincare",seoSlug:"skincare-ingredients-guide"},
  ],
  en:[
    {id:1,title:"10 Best Skincare Products for Dry Skin in 2026",excerpt:"Discover the secrets to dewy, glowing skin with the products everyone is talking about this year.",tag:"Skincare",imgCls:"skin",emoji:"✨",time:"5 min",cat:"skincare",seoSlug:"best-skincare-dry-skin-2026"},
    {id:2,title:"Top Makeup Trends for Spring-Summer 2026",excerpt:"From Glass Skin to bold lips — your complete guide to trending beauty.",tag:"Trends",imgCls:"makeup",emoji:"💄",time:"7 min",cat:"makeup",seoSlug:"top-makeup-products-2026"},
    {id:3,title:"Hair Care Guide: A Weekly Routine That Changes Everything",excerpt:"Professional tips to keep your hair smooth, shiny and strong.",tag:"Hair",imgCls:"hair",emoji:"💆",time:"6 min",cat:"hair",seoSlug:"hair-care-weekly-routine"},
    {id:4,title:"Ingredient Guide: What Really Works For Your Skin",excerpt:"From retinol to vitamin C — the complete guide to active ingredients.",tag:"Beauty Science",imgCls:"trend",emoji:"🔬",time:"8 min",cat:"skincare",seoSlug:"skincare-ingredients-guide"},
  ]
};

// ─── URGENCY CONFIG (Phase 10) ────────────────────────────────────────
const URGENCY_BADGES = {
  trending: { label_he: "🔥 טרנד", label_en: "🔥 Trending", cls: "trend" },
  hot:      { label_he: "🔥 חם עכשיו", label_en: "🔥 Hot Now", cls: "hot" },
  new:      { label_he: "✨ חדש", label_en: "✨ New", cls: "new" },
  limited:  { label_he: "⚡ מלאי מוגבל", label_en: "⚡ Limited Stock", cls: "limited" },
};

// ─── TOAST HELPER ─────────────────────────────────────────────────────
function Toast({ msg }) {
  if (!msg) return null;
  return <div className="toast">{msg}</div>;
}

// ─── COMPARE PRICES MODAL (Phase 3) ──────────────────────────────────
function ComparePricesModal({ product, lang, onClose, userId }) {
  const t = T[lang];
  if (!product) return null;

  const stores = [
    { key: "amazon", name: t.cp_amazon, icon: "📦", link: product.amazon_link, colorLabel: "#FF9900" },
    { key: "sephora", name: t.cp_sephora, icon: "🌹", link: product.sephora_link, colorLabel: "#000" },
    { key: "walmart", name: t.cp_walmart, icon: "🛒", link: product.walmart_link, colorLabel: "#0071DC" },
  ].filter(s => s.link);

  const handleGo = async (store) => {
    await dbTrackClick(product.id, userId, store.key);
    trackEvent("affiliate_click", { product_name: product.name, store: store.key });
    window.open(store.link, "_blank");
  };

  return (
    <div className="cp-over" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="cp-mod">
        <button className="cp-close" onClick={onClose}>✕</button>
        <div className="cp-title">{t.cp_title}</div>
        <div className="cp-pname">{lang === "he" ? product.nameHe : product.name}</div>
        {stores.length === 0 ? (
          <div style={{ color: "var(--muted)", fontSize: ".85rem", padding: "1rem 0" }}>
            {lang === "he" ? "אין קישורי חנות זמינים" : "No store links available"}
          </div>
        ) : stores.map(s => (
          <div key={s.key} className="cp-store" onClick={() => handleGo(s)} style={{ cursor: "pointer" }}>
            <div className="cp-sl">
              <span className="cp-sico">{s.icon}</span>
              <span className="cp-sname">{s.name}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: ".6rem" }}>
              <span className="cp-sprice">{lang === "he" ? product.pil : product.price}</span>
              <span className="cp-arrow">→</span>
            </div>
          </div>
        ))}
        <div style={{ fontSize: ".72rem", color: "var(--muted)", marginTop: "1rem", textAlign: "center" }}>
          {lang === "he" ? "מחירים נכונים לזמן הבדיקה" : "Prices checked at time of listing"}
        </div>
      </div>
    </div>
  );
}

// ─── PRODUCT CARD (Phase 3 + 10) ──────────────────────────────────────
function ProductCard({ p, lang, wishlist, onToggle, onCompare, userId }) {
  const t = T[lang];
  const isSaved = wishlist.includes(p.id);
  const price = lang === "he" ? p.pil : p.price;
  const name = lang === "he" ? p.nameHe : p.name;
  const urgency = p.urgency && URGENCY_BADGES[p.urgency];

  const handleBuy = async () => {
    const link = p.amazon_link || p.sephora_link || p.walmart_link;
    if (!link) return;
    await dbTrackClick(p.id, userId, "direct");
    trackEvent("affiliate_click", { product_name: p.name, store: "direct" });
    window.open(link, "_blank");
  };

  return (
    <div className="pcard">
      <div className="pimg" style={{ background: p.bg }}>
        <div className="pbadge-wrap">
          {urgency && (
            <span className={`pbadge ${urgency.cls}`}>
              {lang === "he" ? urgency.label_he : urgency.label_en}
            </span>
          )}
          {p.badge && <span className="pbadge">{p.badge}</span>}
        </div>
        <button
          className={`svbtn${isSaved ? " sv" : ""}`}
          onClick={() => onToggle(p.id)}
          title={t.save}
        >
          {isSaved ? "❤️" : "🤍"}
        </button>
        <span style={{ fontSize: "3.8rem" }}>{p.emoji}</span>
      </div>
      <div className="pinfo">
        <div className="pbrand">{p.brand}</div>
        <div className="pname">{name}</div>
        <div className="prat">
          <span className="stars">{"★".repeat(Math.round(p.rating))}</span>
          <span>{p.rating} ({p.rev.toLocaleString()})</span>
        </div>
        {p.urgency === "limited" && (
          <div className="urgency-row">⚡ {t.limited}</div>
        )}
        <div className="pfoot">
          <span className="pprice">{price}</span>
          <div style={{ display: "flex", gap: ".35rem", alignItems: "center" }}>
            {(p.amazon_link || p.sephora_link) && (
              <button className="cmpbtn" onClick={() => onCompare(p)}>{lang === "he" ? "השווי" : "Compare"}</button>
            )}
            <button className="buybtn" onClick={handleBuy}>{t.buy} ↗</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ARTICLE CARD (Phase 7 — SEO slugs attached) ─────────────────────
function ArticleCard({ a, lang }) {
  const t = T[lang];
  const handleClick = () => {
    trackEvent("article_click", { slug: a.seoSlug, title: a.title });
    // In production: navigate to /blog/{a.seoSlug}
  };
  return (
    <div className="acard" onClick={handleClick}>
      <div className={`aimg ${a.imgCls}`} style={{ fontSize: "4rem" }}>{a.emoji}</div>
      <div className="abody">
        <span className="atag">{a.tag}</span>
        <div className="atitle">{a.title}</div>
        <div className="aex">{a.excerpt}</div>
        <div className="ameta">
          <span>⏱ {a.time}</span>
          <span style={{ color: "var(--rose)", fontWeight: 600, cursor: "pointer" }}>{t.read} →</span>
        </div>
      </div>
    </div>
  );
}

// ─── INGREDIENT ANALYZER ──────────────────────────────────────────────
function IngredientAnalyzer({ lang }) {
  const t = T[lang];
  const [val, setVal] = useState("");
  const [res, setRes] = useState("");
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!val.trim()) return;
    setLoading(true);
    setRes("");
    trackEvent("ingredient_analyze");
    const sys = lang === "he"
      ? "אתה מומחה לרכיבי קוסמטיקה. נתח את הרכיבים הנתונים ופרט: 1) רכיבים מיטיבים לעור 2) רכיבים ניטרליים 3) רכיבים שכדאי לשים לב אליהם. ענה בעברית בצורה ברורה וידידותית."
      : "You are a cosmetic ingredient expert. Analyze the given ingredients and detail: 1) Beneficial ingredients 2) Neutral ingredients 3) Ingredients to be cautious about. Respond in clear, friendly English.";
    const r = await callClaude([{ role: "user", content: `Analyze these ingredients: ${val}` }], sys);
    setRes(r);
    setLoading(false);
  };

  return (
    <div className="abox">
      <textarea className="atxt" placeholder={t.ing_ph} value={val} onChange={e => setVal(e.target.value)} rows={4} />
      <div style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
        <button className="bp" onClick={analyze} disabled={loading} style={{ opacity: loading ? .6 : 1 }}>
          {loading ? "⏳ " + t.qload.replace("✨ ", "") : "🔬 " + t.ing_btn}
        </button>
        {val && <button className="bs" onClick={() => { setVal(""); setRes(""); }}>✕</button>}
      </div>
      {loading && <div className="mbot msg" style={{ marginTop: "1rem" }}><div className="ldots"><span /><span /><span /></div></div>}
      {res && <div className="ai-res" style={{ marginTop: "1rem" }}>{res}</div>}
    </div>
  );
}

// ─── QUIZ MODAL (Phase 5: product matching after result) ──────────────
function QuizModal({ lang, onClose, products, userId }) {
  const t = T[lang];
  const steps = [
    { q: t.q1, opts: t.q1o },
    { q: t.q2, opts: t.q2o },
    { q: t.q3, opts: t.q3o },
    { q: t.q4, opts: t.q4o },
  ];
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState({});
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [matchedProducts, setMatchedProducts] = useState([]);

  const sel = (v) => setAns(a => ({ ...a, [step]: v }));

  // Phase 5: match products by skin type + tags + rating > 4.5
  const matchProducts = (skinType) => {
    const typeMap = {
      "עור יבש": ["hydration"], "Dry skin": ["hydration"],
      "עור שמן": ["face"], "Oily skin": ["face"],
      "עור רגיש": ["sensitive"], "Sensitive skin": ["sensitive"],
      "עור מעורב": ["face"], "Combination": ["face"],
      "עור רגיל": ["face"], "Normal skin": ["face"],
    };
    const targetTags = typeMap[skinType] || ["face"];
    return products
      .filter(p => p.rating >= 4.5 && (
        targetTags.some(tag => p.tags.includes(tag)) || p.cat === "skincare"
      ))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
  };

  const next = async () => {
    if (step < steps.length - 1) { setStep(s => s + 1); return; }
    setDone(true);
    setLoading(true);
    const skinType = steps[0].opts[ans[0]]?.[1] || "normal";
    const concern = steps[1].opts[ans[1]]?.[1] || "general";
    const budget = steps[2].opts[ans[2]]?.[1] || "mid";
    const age = steps[3].opts[ans[3]]?.[1] || "25-35";

    // Save skin type to user profile
    if (userId) await dbUpsertUser({ id: userId }, skinType);

    const matched = matchProducts(skinType);
    setMatchedProducts(matched);

    const sys = lang === "he"
      ? "אתה מומחה לטיפוח עור ויועץ יופי. בנה שגרת טיפוח מפורטת ומותאמת אישית."
      : "You are a skincare expert and beauty consultant. Create a detailed personalized skincare routine.";
    const prompt = lang === "he"
      ? `בני שגרת טיפוח מותאמת אישית: סוג עור: ${skinType} | דאגה: ${concern} | תקציב: ${budget} | גיל: ${age}. כלול: שגרת בוקר, שגרת ערב, ו-3 טיפות מומחה.`
      : `Build a personalized skincare routine: Skin type: ${skinType} | Concern: ${concern} | Budget: ${budget} | Age: ${age}. Include: Morning routine, Evening routine, and 3 expert tips.`;

    const r = await callClaude([{ role: "user", content: prompt }], sys);
    setResult(r);
    setLoading(false);
    trackEvent("quiz_complete", { skin_type: skinType, concern });
  };

  const prog = done ? 100 : (step / steps.length) * 100;

  const handleProductBuy = async (p) => {
    const link = p.amazon_link || p.sephora_link;
    if (!link) return;
    await dbTrackClick(p.id, userId, "quiz_recommendation");
    trackEvent("quiz_product_click", { product_name: p.name });
    window.open(link, "_blank");
  };

  return (
    <div className="qover" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="qmod" style={{ position: "relative" }}>
        <button className="close-x" onClick={onClose}>✕</button>
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--deep)", marginBottom: "1rem" }}>
            {t.q_title}
          </div>
          <div className="qprog"><div className="qbar" style={{ width: `${prog}%` }} /></div>
        </div>

        {!done ? (
          <>
            <div className="qstep">{lang === "he" ? `שלב ${step + 1} מתוך ${steps.length}` : `Step ${step + 1} of ${steps.length}`}</div>
            <div className="qq">{steps[step].q}</div>
            <div className="qopts">
              {steps[step].opts.map(([e, l], i) => (
                <button key={i} className={`qopt${ans[step] === i ? " sel" : ""}`} onClick={() => sel(i)}>
                  <span className="qopt-e">{e}</span>{l}
                </button>
              ))}
            </div>
            <div className="qnav">
              {step > 0 ? <button className="qback" onClick={() => setStep(s => s - 1)}>{t.qbck}</button> : <span />}
              <button className="qnext" onClick={next} disabled={ans[step] === undefined}>
                {step === steps.length - 1 ? t.qfin : t.qnxt} →
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: "1.35rem", fontWeight: 600, color: "var(--dark)", marginBottom: "1rem" }}>
              ✨ {t.q_rtitle}
            </div>
            {loading
              ? <div className="mbot msg"><div className="ldots"><span /><span /><span /></div><span style={{ marginLeft: "8px", fontSize: ".8rem" }}>{t.qload}</span></div>
              : <div className="ai-res">{result}</div>
            }

            {/* Phase 5: Matched Product Cards */}
            {!loading && matchedProducts.length > 0 && (
              <div>
                <div className="quiz-match-title">{t.q_matched}</div>
                <div className="quiz-match-grid">
                  {matchedProducts.map(p => (
                    <div key={p.id} className="qprod">
                      <div className="qprod-emoji">{p.emoji}</div>
                      <div className="qprod-name">{lang === "he" ? p.nameHe : p.name}</div>
                      <div className="qprod-price">{lang === "he" ? p.pil : p.price}</div>
                      <button className="qprod-buy" onClick={() => handleProductBuy(p)}>
                        {lang === "he" ? "בדקי מחיר 🔥" : "Check Price 🔥"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
              <button className="bp" onClick={onClose}>{lang === "he" ? "סגור" : "Close"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── AUTH MODAL (Phase 2) ──────────────────────────────────────────────
function AuthModal({ lang, onClose, onAuth }) {
  const t = T[lang];
  const [email, setEmail] = useState("");

  const handleGoogle = async () => {
    trackEvent("auth_google_click");
    if (supabase) {
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
    } else {
      // Demo mode: simulate login
      onAuth({ id: "demo-user", email: "user@example.com", displayName: "Demo User" });
      onClose();
    }
  };

  const handleEmail = async () => {
    if (!email.includes("@")) return;
    trackEvent("auth_email_click");
    if (supabase) {
      await supabase.auth.signInWithOtp({ email });
      alert(lang === "he" ? `קישור נשלח ל-${email}` : `Magic link sent to ${email}`);
    } else {
      onAuth({ id: "demo-user", email, displayName: email.split("@")[0] });
      onClose();
    }
  };

  return (
    <div className="auth-over" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="auth-mod">
        <button className="close-x" style={{ position: "absolute" }} onClick={onClose}>✕</button>
        <div className="auth-logo">{t.logo} <b>{t.logo_sub}</b></div>
        <div className="auth-tagline">{t.auth_tag}</div>

        <button className="goog-btn" onClick={handleGoogle}>
          <svg className="goog-ico" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {t.auth_google}
        </button>

        <div className="auth-or"><span>{t.auth_or}</span></div>

        <input
          className="auth-ei"
          type="email"
          placeholder={lang === "he" ? "כתובת אימייל" : "Email address"}
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleEmail()}
          dir="ltr"
        />
        <button className="bp" style={{ width: "100%" }} onClick={handleEmail}>
          {t.auth_email}
        </button>

        <div>
          <button className="auth-skip" onClick={onClose}>{t.auth_skip}</button>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN PANEL (Phase 6) ────────────────────────────────────────────
function AdminPanel({ lang, products, setProducts }) {
  const [newProd, setNewProd] = useState({
    name: "", nameHe: "", brand: "", cat: "skincare", price: "", pil: "",
    emoji: "✨", amazon_link: "", sephora_link: "", walmart_link: "", rating: "4.5", tags: "skincare,face",
  });
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    const prod = {
      ...newProd,
      id: Date.now(),
      rev: 0,
      badge: "",
      bg: "#FFF9C4",
      tags: newProd.tags.split(",").map(t => t.trim()),
      rating: parseFloat(newProd.rating),
      urgency: "",
    };

    if (supabase) {
      const { error } = await supabase.from("products").insert([prod]);
      if (error) { console.error(error); return; }
    }

    setProducts(p => [...p, prod]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setNewProd({ name: "", nameHe: "", brand: "", cat: "skincare", price: "", pil: "", emoji: "✨", amazon_link: "", sephora_link: "", walmart_link: "", rating: "4.5", tags: "skincare,face" });
    trackEvent("admin_product_added", { product_name: prod.name });
  };

  const field = (key, label, ph = "") => (
    <input
      className="af"
      placeholder={ph || label}
      value={newProd[key]}
      onChange={e => setNewProd(n => ({ ...n, [key]: e.target.value }))}
    />
  );

  return (
    <div>
      <div className="admin-hd">
        <span>🛡️</span>
        <span style={{ fontWeight: 600 }}>Admin Dashboard</span>
        <span className="admin-badge">ADMIN</span>
        <span style={{ marginLeft: "auto", opacity: .6, fontSize: ".75rem" }}>Bloom Beauty v2.0</span>
      </div>
      <div className="admin-grid">
        <div className="admin-card">
          <div className="admin-card-title">➕ {lang === "he" ? "הוסף מוצר חדש" : "Add New Product"}</div>
          <div className="af-row">
            {field("name", "Name (EN)")}
            {field("nameHe", "שם (עברית)")}
          </div>
          <div className="af-row">
            {field("brand", "Brand")}
            <select className="af" value={newProd.cat} onChange={e => setNewProd(n => ({ ...n, cat: e.target.value }))}>
              <option value="makeup">Makeup</option>
              <option value="skincare">Skincare</option>
              <option value="hair">Hair</option>
            </select>
          </div>
          <div className="af-row">
            {field("price", "Price ($)", "$0.00")}
            {field("pil", "מחיר (₪)", "₪0")}
          </div>
          <div className="af-row">
            {field("emoji", "Emoji", "✨")}
            {field("rating", "Rating (0-5)", "4.5")}
          </div>
          {field("amazon_link", "Amazon Affiliate Link", "https://amazon.com/dp/...")}
          {field("sephora_link", "Sephora Link", "https://sephora.com/...")}
          {field("walmart_link", "Walmart Link (optional)", "https://walmart.com/...")}
          {field("tags", "Tags (comma-separated)", "skincare,face,hydration")}
          <button className="as-btn" onClick={handleSave} style={{ width: "100%" }}>
            {saved ? "✅ Saved!" : (lang === "he" ? "שמור מוצר" : "Save Product")}
          </button>
        </div>

        <div className="admin-card">
          <div className="admin-card-title">📦 {lang === "he" ? "מוצרים קיימים" : "Existing Products"} ({products.length})</div>
          <div className="admin-plist">
            {products.map(p => (
              <div key={p.id} className="admin-prow">
                <span>{p.emoji} {p.name}</span>
                <div style={{ display: "flex", gap: ".4rem", alignItems: "center" }}>
                  <span style={{ fontSize: ".75rem", color: "var(--muted)" }}>{p.price}</span>
                  <button className="admin-edit" onClick={() => alert(`Edit product ${p.id} — connect to DB`)}>
                    {lang === "he" ? "עריכה" : "Edit"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "1.5rem" }}>
            <div className="admin-card-title">📊 {lang === "he" ? "סטטיסטיקות" : "Quick Stats"}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".5rem", marginTop: ".5rem" }}>
              {[
                { label: "Total Products", value: products.length },
                { label: "Makeup", value: products.filter(p => p.cat === "makeup").length },
                { label: "Skincare", value: products.filter(p => p.cat === "skincare").length },
                { label: "Hair", value: products.filter(p => p.cat === "hair").length },
              ].map(stat => (
                <div key={stat.label} style={{ background: "var(--bg2)", borderRadius: ".7rem", padding: ".6rem .8rem" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--deep)", fontFamily: "Cormorant Garamond, serif" }}>{stat.value}</div>
                  <div style={{ fontSize: ".7rem", color: "var(--muted)" }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── AI CHATBOT (Phase 4 — Sales Engine) ──────────────────────────────
function ChatBot({ lang, products, userId }) {
  const t = T[lang];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ role: "assistant", content: t.chat_greet, products: [] }]);
  const [inp, setInp] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  const getProductsContext = () => {
    return products.slice(0, 12).map(p =>
      `${p.name} by ${p.brand} (${p.cat}) - Price: ${p.price} - Rating: ${p.rating} - ID: ${p.id}`
    ).join("\n");
  };

  const extractProductIds = (text) => {
    // Look for product IDs mentioned by the AI in the response
    const mentioned = [];
    products.forEach(p => {
      if (text.toLowerCase().includes(p.name.toLowerCase()) ||
          text.toLowerCase().includes(p.brand.toLowerCase())) {
        mentioned.push(p);
      }
    });
    return mentioned.slice(0, 3);
  };

  const send = async () => {
    const text = inp.trim();
    if (!text || loading) return;
    const newMsgs = [...msgs, { role: "assistant", content: "", products: [] }, { role: "user", content: text, products: [] }];
    setMsgs([...msgs, { role: "user", content: text, products: [] }]);
    setInp("");
    setLoading(true);
    trackEvent("chat_message", { lang });

    // Phase 4: Sales-focused system prompt with product database
    const sys = lang === "he"
      ? `את יועצת יופי ומומחית מכירות. תמיד המליצי על 2-3 מוצרים ספציפיים מהמאגר שלנו. התמקדי בהמרה ומכירה. ענה בעברית.

מאגר המוצרים שלנו:
${getProductsContext()}

חוקים:
- תמיד ציין שמות מוצרים ספציפיים מהרשימה
- הדגישי מחיר וערך
- השתמשי בשפה חמה ומשכנעת
- ענה ב-3-4 משפטים קצרים`
      : `You are a beauty sales expert. Always recommend 2-3 specific products from our database. Focus on conversion and closing the sale.

Our product database:
${getProductsContext()}

Rules:
- Always mention specific product names from the list
- Highlight price and value
- Use warm, persuasive language
- Keep responses to 3-4 sentences`;

    const history = msgs
      .filter(m => m.content)
      .map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));

    const r = await callClaude([...history, { role: "user", content: text }], sys);
    const recommendedProducts = extractProductIds(r);

    setMsgs(prev => [...prev, { role: "assistant", content: r, products: recommendedProducts }]);
    setLoading(false);
  };

  const handleChatBuy = async (p) => {
    const link = p.amazon_link || p.sephora_link;
    if (!link) return;
    await dbTrackClick(p.id, userId, "chat_recommendation");
    trackEvent("chat_product_click", { product_name: p.name });
    window.open(link, "_blank");
  };

  return (
    <>
      {open && (
        <div className="cwin">
          <div className="chd">
            <div className="cav">💄</div>
            <div>
              <div className="ctit">{t.chat_title}</div>
              <div className="csub">🟢 {t.chat_sub}</div>
            </div>
            <button className="cclose" onClick={() => setOpen(false)}>✕</button>
          </div>
          <div className="cmsgs">
            {msgs.map((m, i) => (
              <div key={i}>
                <div className={`msg ${m.role === "assistant" ? "mbot" : "musr"}`}>
                  {m.content}
                </div>
                {m.products && m.products.length > 0 && (
                  <div className="chat-precs">
                    {m.products.map(p => (
                      <div key={p.id} className="chat-pc">
                        <div className="chat-pe" style={{ background: p.bg }}>{p.emoji}</div>
                        <div className="chat-pi">
                          <div className="chat-pn">{lang === "he" ? p.nameHe : p.name}</div>
                          <div className="chat-pp">{lang === "he" ? p.pil : p.price}</div>
                        </div>
                        <button className="chat-pb" onClick={() => handleChatBuy(p)}>
                          {lang === "he" ? "קני 🔥" : "Buy 🔥"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="msg mbot"><div className="ldots"><span /><span /><span /></div></div>}
            <div ref={endRef} />
          </div>
          <div className="cinp">
            <input
              className="ci"
              placeholder={t.chat_ph}
              value={inp}
              onChange={e => setInp(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send()}
            />
            <button className="csend" onClick={send}>↑</button>
          </div>
        </div>
      )}
      <button className="cfab" onClick={() => setOpen(o => !o)} title="AI Beauty Chat">
        {open ? "✕" : "💄"}
      </button>
    </>
  );
}

// ─── TRENDING / TOP 5 SECTION (Phase 10) ──────────────────────────────
function TrendingSection({ lang, products, onCompare, userId, wishlist, onToggle }) {
  const t = T[lang];
  const top5 = [...products].sort((a, b) => b.rating - a.rating).slice(0, 5);

  const handleBuy = async (p) => {
    const link = p.amazon_link || p.sephora_link;
    if (!link) return;
    await dbTrackClick(p.id, userId, "trending");
    trackEvent("trending_product_click", { product_name: p.name });
    window.open(link, "_blank");
  };

  return (
    <div className="trending-sec">
      <div className="trending-hd">
        <div>
          <div className="trending-lbl">{t.trending_label}</div>
          <div className="trending-title">{t.trending_title}</div>
        </div>
      </div>
      <div className="trend-grid">
        {top5.map((p, i) => (
          <div key={p.id} className="top5c" onClick={() => handleBuy(p)}>
            <div className="top5rank">#{i + 1}</div>
            <div className="top5emoji">{p.emoji}</div>
            <div className="top5info">
              <div className="top5name">{lang === "he" ? p.nameHe : p.name}</div>
              <div className="top5brand">{p.brand}</div>
              <div className="top5price">{lang === "he" ? p.pil : p.price} · ★{p.rating}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PAGE COMPONENTS ───────────────────────────────────────────────────
function HomePage({ lang, setPage, onQuiz, wishlist, onToggle, products, onCompare, userId }) {
  const t = T[lang];
  const arts = ARTICLES[lang];
  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hc">
          <div className="hbadge">{t.hero_badge}</div>
          <h1 className="ht">{t.h1} <em>{t.h2}</em><br />{t.h3}</h1>
          <p className="hs">{t.hsub}</p>
          <div className="hbtns">
            <button className="bp" onClick={onQuiz}>{t.hcta} ✨</button>
            <button className="bs" onClick={() => setPage("skincare")}>{t.hcta2}</button>
          </div>
        </div>
        <div className="hvisual">
          <div style={{ position: "relative" }}>
            <div className="hring"><span className="hring-emoji">🌸</span></div>
            <div className="fc fc1"><div className="fc-dot" /><span style={{ fontSize: ".77rem", color: "var(--text)" }}>{t.fc1}</span></div>
            <div className="fc fc2"><div className="fc-dot" /><span style={{ fontSize: ".77rem", color: "var(--text)" }}>{t.fc2}</span></div>
            <div className="fc fc3"><div className="fc-dot" /><span style={{ fontSize: ".77rem", color: "var(--text)" }}>{t.fc3}</span></div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="stats">
        {[[t.s1n, t.s1l], [t.s2n, t.s2l], [t.s3n, t.s3l], [t.s4n, t.s4l]].map(([n, l]) => (
          <div key={l} style={{ textAlign: "center" }}>
            <div className="sn">{n}</div><div className="sl">{l}</div>
          </div>
        ))}
      </div>

      {/* Categories */}
      <section className="sec" style={{ background: "var(--white)" }}>
        <div className="sec-hd">
          <div className="sec-label">{t.cat_label}</div>
          <h2 className="sec-title">{t.cat_title}</h2>
        </div>
        <div className="catgrid">
          {[["mk", "makeup", "💄", t.mk_label, t.mk_c], ["sk", "skincare", "✨", t.sk_label, t.sk_c], ["hr", "hair", "💆", t.hr_label, t.hr_c]].map(([cls, pg, em, lb, ct]) => (
            <div key={cls} className="catcard" onClick={() => { setPage(pg); trackEvent("category_click", { category: pg }); }}>
              <div className={`catbg ${cls}`}>{em}</div>
              <div className="cov" />
              <div className="catcon"><div className="catn">{lb}</div><div className="catc">{ct}</div></div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="sec">
        <div className="sec-hd">
          <div className="sec-label">{t.prod_label}</div>
          <h2 className="sec-title">{t.prod_title}</h2>
        </div>
        <div className="pgrid">
          {products.slice(0, 8).map(p => (
            <ProductCard key={p.id} p={p} lang={lang} wishlist={wishlist} onToggle={onToggle} onCompare={onCompare} userId={userId} />
          ))}
        </div>
      </section>

      {/* Top 5 Trending (Phase 10) */}
      <TrendingSection lang={lang} products={products} onCompare={onCompare} userId={userId} wishlist={wishlist} onToggle={onToggle} />

      {/* Promo */}
      <div className="promo">
        <div className="promo-t">{t.promo_t}</div>
        <div className="promo-s">{t.promo_s}</div>
        <button className="promo-btn" onClick={onQuiz}>{t.promo_btn}</button>
      </div>

      {/* Articles (Phase 7) */}
      <section className="sec" style={{ background: "var(--white)" }}>
        <div className="sec-hd">
          <div className="sec-label">{t.art_label}</div>
          <h2 className="sec-title">{t.art_title}</h2>
        </div>
        <div className="agrid">
          {arts.map(a => <ArticleCard key={a.id} a={a} lang={lang} />)}
        </div>
      </section>

      {/* Ingredient Analyzer */}
      <section className="sec">
        <div className="sec-hd">
          <div className="sec-label">AI</div>
          <h2 className="sec-title">{t.ing_title}</h2>
          <p className="sec-sub">{t.ing_sub}</p>
        </div>
        <IngredientAnalyzer lang={lang} />
      </section>
    </>
  );
}

function ShopPage({ lang, category, wishlist, onToggle, products, onCompare, userId }) {
  const t = T[lang];
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const cats = ["all", "face", "eyes", "lips", "hair"];
  const filtered = products.filter(p => {
    const matchCat = category === "hair" ? p.cat === "hair" :
      category === "makeup" ? p.cat === "makeup" :
        category === "skincare" ? p.cat === "skincare" : true;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) || p.nameHe.includes(search);
    const matchFilter = filter === "all" || p.tags.includes(filter);
    return matchCat && matchSearch && matchFilter;
  });
  const title = { makeup: t.shop_mk_t, skincare: t.shop_sk_t, hair: t.shop_hr_t }[category] || "";
  return (
    <section className="sec">
      <div className="sec-hd">
        <div className="sec-label">{title}</div>
        <h2 className="sec-title"><em>{title}</em></h2>
      </div>
      <div className="sbox">
        <span className="sico">🔍</span>
        <input className="sinput" placeholder={t.search_ph} value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="fbar">
        {cats.map(c => {
          const lbl = { all: t.filter_all, face: t.filter_face, eyes: t.filter_eyes, lips: t.filter_lips, hair: t.filter_hair }[c];
          return <button key={c} className={`chip${filter === c ? " act" : ""}`} onClick={() => setFilter(c)}>{lbl}</button>;
        })}
      </div>
      {filtered.length === 0
        ? <div style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: ".5rem" }}>🔍</div>
          <div>{lang === "he" ? "לא נמצאו מוצרים" : "No products found"}</div>
        </div>
        : <div className="pgrid">
          {filtered.map(p => <ProductCard key={p.id} p={p} lang={lang} wishlist={wishlist} onToggle={onToggle} onCompare={onCompare} userId={userId} />)}
        </div>
      }
    </section>
  );
}

function BlogPage({ lang }) {
  const t = T[lang];
  const arts = ARTICLES[lang];
  return (
    <section className="sec">
      <div className="sec-hd">
        <div className="sec-label">{lang === "he" ? "קראי והתעשרי" : "Read & Learn"}</div>
        <h2 className="sec-title"><em>{t.blog_t}</em></h2>
        <p className="sec-sub">
          {lang === "he"
            ? "מדריכים מקצועיים, טיפים ומאמרי SEO שמביאים תנועה אורגנית לאתר"
            : "Professional guides, tips & SEO articles that drive organic traffic"}
        </p>
      </div>
      <div className="agrid">
        {[...arts, ...arts].slice(0, 6).map((a, i) => <ArticleCard key={i} a={a} lang={lang} />)}
      </div>
    </section>
  );
}

function WishlistPage({ lang, wishlist, setPage, onToggle, products, onCompare, userId }) {
  const t = T[lang];
  const saved = products.filter(p => wishlist.includes(p.id));
  return (
    <section className="sec">
      <div className="sec-hd">
        <div className="sec-label">{lang === "he" ? "המועדפים שלי" : "My Wishlist"}</div>
        <h2 className="sec-title">❤️ {t.wishlist}</h2>
      </div>
      {saved.length === 0
        ? <div className="wempty">
          <div className="wempty-e">🛍️</div>
          <div className="wempty-t">{t.we_title}</div>
          <p style={{ marginTop: ".4rem", marginBottom: "1.5rem" }}>{t.we_sub}</p>
          <button className="bp" onClick={() => setPage("home")}>{lang === "he" ? "חזרה לחנות" : "Back to Shop"}</button>
        </div>
        : <div className="pgrid">
          {saved.map(p => <ProductCard key={p.id} p={p} lang={lang} wishlist={wishlist} onToggle={onToggle} onCompare={onCompare} userId={userId} />)}
        </div>
      }
    </section>
  );
}

// ─── MAIN APP ──────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("he");
  const [page, setPage] = useState("home");
  const [quiz, setQuiz] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [products, setProducts] = useState(PRODUCTS);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [compareProduct, setCompareProduct] = useState(null);
  const [toast, setToast] = useState("");

  // Init styles + GA (Phase 11)
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    initGA();
    return () => document.head.removeChild(style);
  }, []);

  // Phase 1: Load products from Supabase (falls back to static)
  useEffect(() => {
    dbFetchProducts().then(data => {
      if (data && data.length > 0) setProducts(data);
    });
  }, []);

  // Phase 2: Auth state listener
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (u) {
        setUser({ id: u.id, email: u.email, displayName: u.user_metadata?.full_name || u.email });
        dbLoadWishlist(u.id).then(wl => { if (wl) setWishlist(wl); });
      } else {
        setUser(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // Phase 2: Persist wishlist to DB on change
  useEffect(() => {
    if (user?.id) dbSaveWishlist(user.id, wishlist);
  }, [wishlist, user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const toggleWishlist = (id) => {
    setWishlist(w => {
      const next = w.includes(id) ? w.filter(i => i !== id) : [...w, id];
      if (!w.includes(id)) {
        trackEvent("wishlist_add", { product_id: id });
        showToast(T[lang].added_wish);
      }
      return next;
    });
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setWishlist([]);
  };

  const t = T[lang];
  const dir = lang === "he" ? "rtl" : "ltr";
  const nav = ["home", "makeup", "skincare", "hair", "blog", "wishlist"];
  const navLabels = { home: t.home, makeup: t.makeup, skincare: t.skincare, hair: t.hair, blog: t.blog, wishlist: t.wishlist };
  const isAdmin = user?.email === ADMIN_EMAIL;

  return (
    <div className="ba" dir={dir}>
      {/* NAVBAR */}
      <nav className="nav">
        <div className="logo" onClick={() => setPage("home")}>{t.logo} <b>{t.logo_sub}</b></div>
        <div className="nav-links">
          {nav.map(p => (
            <button key={p} className={`nl${page === p ? " act" : ""}`} onClick={() => setPage(p)}>{navLabels[p]}</button>
          ))}
          {isAdmin && (
            <button className={`nl${page === "admin" ? " act" : ""}`} onClick={() => setPage("admin")}>
              🛡️ {t.admin}
            </button>
          )}
        </div>
        <div className="nav-r">
          <button className="qbtn" onClick={() => setQuiz(true)}>✨ {t.quiz_btn}</button>
          <button className="wbtn" onClick={() => setPage("wishlist")}>
            🤍{wishlist.length > 0 && <span className="wbadge">{wishlist.length}</span>}
          </button>
          {user ? (
            <button className="user-av" onClick={handleLogout} title={t.logout}>
              {user.displayName?.[0]?.toUpperCase() || "U"}
            </button>
          ) : (
            <button className="qbtn" style={{ background: "transparent", color: "var(--rose)", border: "1.5px solid var(--rose)" }} onClick={() => setShowAuth(true)}>
              {t.login}
            </button>
          )}
          <button className={`lbtn${lang === "he" ? " act" : ""}`} onClick={() => setLang("he")}>עברית</button>
          <button className={`lbtn${lang === "en" ? " act" : ""}`} onClick={() => setLang("en")}>EN</button>
        </div>
      </nav>

      {/* PAGE CONTENT */}
      {page === "home" && <HomePage lang={lang} setPage={setPage} onQuiz={() => setQuiz(true)} wishlist={wishlist} onToggle={toggleWishlist} products={products} onCompare={setCompareProduct} userId={user?.id} />}
      {page === "makeup" && <ShopPage lang={lang} category="makeup" wishlist={wishlist} onToggle={toggleWishlist} products={products} onCompare={setCompareProduct} userId={user?.id} />}
      {page === "skincare" && <ShopPage lang={lang} category="skincare" wishlist={wishlist} onToggle={toggleWishlist} products={products} onCompare={setCompareProduct} userId={user?.id} />}
      {page === "hair" && <ShopPage lang={lang} category="hair" wishlist={wishlist} onToggle={toggleWishlist} products={products} onCompare={setCompareProduct} userId={user?.id} />}
      {page === "blog" && <BlogPage lang={lang} />}
      {page === "wishlist" && <WishlistPage lang={lang} wishlist={wishlist} setPage={setPage} onToggle={toggleWishlist} products={products} onCompare={setCompareProduct} userId={user?.id} />}
      {page === "admin" && isAdmin && <AdminPanel lang={lang} products={products} setProducts={setProducts} />}

      {/* FOOTER */}
      <footer className="foot">
        <div className="foot-logo">{t.logo} <b>{t.logo_sub}</b></div>
        <div className="foot-links">
          <span className="foot-link" onClick={() => setPage("blog")}>{t.blog}</span>
          <span className="foot-link" onClick={() => setShowAuth(true)}>{t.login}</span>
          <span className="foot-link">Privacy</span>
        </div>
        <span>{t.footer_copy}</span>
        <span>Made with 💕 & AI</span>
      </footer>

      {/* MODALS */}
      {quiz && <QuizModal lang={lang} onClose={() => setQuiz(false)} products={products} userId={user?.id} />}
      {showAuth && <AuthModal lang={lang} onClose={() => setShowAuth(false)} onAuth={setUser} />}
      {compareProduct && <ComparePricesModal product={compareProduct} lang={lang} onClose={() => setCompareProduct(null)} userId={user?.id} />}

      {/* CHATBOT (Phase 4) */}
      <ChatBot lang={lang} products={products} userId={user?.id} />

      {/* TOAST */}
      {toast && <Toast msg={toast} />}
    </div>
  );
}
