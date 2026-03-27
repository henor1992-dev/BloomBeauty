/**
 * /api/chat.js — Secure AI Backend (Phase 9: Security Fix)
 *
 * This Vercel serverless function proxies requests to Anthropic API.
 * The API key NEVER touches the frontend.
 *
 * SETUP:
 *   1. Add to Vercel dashboard → Settings → Environment Variables:
 *      ANTHROPIC_API_KEY = sk-ant-...
 *
 *   2. For Next.js App Router: rename to /app/api/chat/route.js
 *      and adapt using the Next.js pattern below.
 *
 *   3. For Vite + Express: use the Express version at the bottom.
 *
 * Deploy: this file goes in /api/chat.js at project root
 */

// ─── RATE LIMITING ─────────────────────────────────────────────────────
// Simple in-memory rate limiter (use Redis/Upstash in production)
const rateLimits = new Map();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 20; // max requests per window per IP

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimits.get(ip) || { count: 0, reset: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.reset) {
    rateLimits.set(ip, { count: 1, reset: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  rateLimits.set(ip, entry);
  return true;
}

// ─── ALLOWED ORIGINS ───────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  process.env.NEXT_PUBLIC_SITE_URL || "https://bloombeauty.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

// ─── VERCEL SERVERLESS FUNCTION ─────────────────────────────────────────
export default async function handler(req, res) {
  // CORS
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Rate limiting
  const ip = req.headers["x-forwarded-for"] || req.connection?.remoteAddress || "unknown";
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: "Too many requests. Please wait a moment." });
  }

  // Validate body
  const { messages, system } = req.body || {};
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  // Sanitize inputs
  const safeMessages = messages
    .filter(m => m.role && m.content && typeof m.content === "string")
    .map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content.slice(0, 4000), // prevent prompt injection via very long inputs
    }))
    .slice(-20); // keep last 20 messages only

  const safeSystem = typeof system === "string"
    ? system.slice(0, 2000)
    : "You are a helpful beauty advisor.";

  // Call Anthropic — API key is server-side only
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY not set");
    return res.status(500).json({ error: "AI service not configured" });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: safeSystem,
        messages: safeMessages,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Anthropic API error:", response.status, err);
      return res.status(502).json({ error: "AI service temporarily unavailable" });
    }

    const data = await response.json();
    const text = data.content?.[0]?.text || "";

    return res.status(200).json({ text });
  } catch (error) {
    console.error("Chat handler error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

/* ─────────────────────────────────────────────────────────────────────
 * NEXT.JS APP ROUTER VERSION (/app/api/chat/route.js)
 * ─────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";

export async function POST(request) {
  const { messages, system } = await request.json();

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system,
      messages,
    }),
  });

  const data = await response.json();
  return NextResponse.json({ text: data.content?.[0]?.text || "" });
}

*/

/* ─────────────────────────────────────────────────────────────────────
 * EXPRESS VERSION (for self-hosted / Railway / Render)
 * server.js
 * ─────────────────────────────────────────────────────────────────────

import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";

const app = express();
const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  const { messages, system } = req.body;
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system,
    messages,
  });
  res.json({ text: message.content[0].text });
});

app.listen(3001, () => console.log("API running on :3001"));

*/
